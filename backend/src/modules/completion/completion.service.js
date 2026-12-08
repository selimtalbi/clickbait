const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// US43 : suivi managérial de la complétion des formations.
// Règle (la même que le taux de complétion global du tableau de bord) : un employé a terminé un cours
// quand TOUTES les sections du cours sont marquées terminées (US36). Taux = employés ayant terminé ÷
// employés de l'entreprise (ou du département filtré), par cours. Les employés inactifs sont exclus.

// ──────────────────────────────────────────────────────────────────────────────────────────────
// Seule fonction qui lit la table de progression (US36). Si votre US36 utilise un autre modèle
// Prisma, adaptez uniquement cette fonction : elle doit renvoyer [{ utilisateurId, sectionId }].
async function chargerProgressions(employeIds) {
  if (employeIds.length === 0) return [];
  return prisma.progressionSection.findMany({
    where: { utilisateurId: { in: employeIds } },
    select: { utilisateurId: true, sectionId: true },
  });
}
// ──────────────────────────────────────────────────────────────────────────────────────────────

const arrondi1 = (n) => Math.round(n * 10) / 10;

async function validerDepartement(entrepriseId, departementId) {
  if (departementId === null) return null;
  const dep = await prisma.departement.findFirst({ where: { id: departementId, entrepriseId }, select: { id: true, nom: true } });
  if (!dep) throw new HttpError(404, 'Département introuvable'); // 404 aussi pour un département d'une autre entreprise
  return dep;
}

async function charger(entrepriseId, departementId) {
  const [departement, employes, cours] = await Promise.all([
    validerDepartement(entrepriseId, departementId),
    prisma.utilisateur.findMany({
      where: { entrepriseId, role: 'EMPLOYE', actif: true, ...(departementId === null ? {} : { departementId }) },
      orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
      select: { id: true, nom: true, prenom: true, email: true, departement: { select: { nom: true } } },
    }),
    prisma.cours.findMany({ orderBy: { id: 'asc' }, select: { id: true, titre: true, sections: { select: { id: true } } } }),
  ]);
  const progressions = await chargerProgressions(employes.map((e) => e.id));
  const faites = new Map();
  for (const p of progressions) {
    if (!faites.has(p.utilisateurId)) faites.set(p.utilisateurId, new Set());
    faites.get(p.utilisateurId).add(p.sectionId);
  }
  return {
    departement,
    employes,
    // un cours sans section ne peut pas être terminé : il n'entre pas dans le calcul
    cours: cours.filter((c) => c.sections.length > 0).map((c) => ({ id: c.id, titre: c.titre, sectionIds: c.sections.map((s) => s.id) })),
    faites,
  };
}

const sectionsFaites = (faites, employeId, cours) => cours.sectionIds.filter((id) => faites.get(employeId)?.has(id)).length;
const aTermine = (faites, employeId, cours) => sectionsFaites(faites, employeId, cours) === cours.sectionIds.length;

// Fonction pure : testable sans base de données.
function resumer({ employes, cours, faites }) {
  const lignes = cours.map((c) => {
    const termines = employes.filter((e) => aTermine(faites, e.id, c)).length;
    return {
      id: c.id,
      titre: c.titre,
      nombreSections: c.sectionIds.length,
      totalEmployes: employes.length,
      termines,
      taux: employes.length === 0 ? null : arrondi1((termines / employes.length) * 100),
    };
  });
  const termines = lignes.reduce((s, l) => s + l.termines, 0);
  const possibles = employes.length * cours.length;
  return { cours: lignes, global: { termines, possibles, taux: possibles === 0 ? null : arrondi1((termines / possibles) * 100) } };
}

async function resume(entrepriseId, departementId = null) {
  const data = await charger(entrepriseId, departementId);
  return { departement: data.departement, totalEmployes: data.employes.length, ...resumer(data) };
}

// Liste des employés qui n'ont pas terminé un cours donné (critère 3).
async function nonTermines(entrepriseId, coursId, departementId = null) {
  const data = await charger(entrepriseId, departementId);
  const cours = data.cours.find((c) => c.id === coursId);
  if (!cours) throw new HttpError(404, 'Cours introuvable');
  const employes = data.employes
    .filter((e) => !aTermine(data.faites, e.id, cours))
    .map((e) => ({
      id: e.id, nom: e.nom, prenom: e.prenom, email: e.email,
      departement: e.departement?.nom ?? null,
      sectionsFaites: sectionsFaites(data.faites, e.id, cours),
      sectionsTotal: cours.sectionIds.length,
    }));
  return { cours: { id: cours.id, titre: cours.titre }, departement: data.departement, employes };
}

module.exports = { resume, nonTermines, resumer };
