const crypto = require('crypto');
const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// US22 : crée une campagne en BROUILLON + une ligne d'envoi par employé ciblé.
// Rien n'est envoyé ici (c'est US24). Le statut vaut BROUILLON par défaut (schema.prisma).
async function createCampaign(entrepriseId, { nom, modeleEmailId, departementIds } = {}) {
  // 1. Nom : obligatoire, 100 caractères maximum
  const name = (typeof nom === 'string' ? nom : '').trim().replace(/\s+/g, ' ');
  if (!name) throw new HttpError(400, 'Le nom de la campagne est obligatoire.');
  if (name.length > 100) throw new HttpError(400, 'Le nom est trop long (100 caractères maximum).');

  // 2. Modèle d'email : il doit exister
  const modeleId = Number(modeleEmailId);
  if (!Number.isInteger(modeleId) || modeleId <= 0) throw new HttpError(400, "Choisissez un modèle d'email.");
  const modele = await prisma.modeleEmail.findUnique({ where: { id: modeleId }, select: { id: true } });
  if (!modele) throw new HttpError(400, "Ce modèle d'email n'existe pas.");

  // 3. Départements : au moins un, et tous de MON entreprise
  const demandes = Array.isArray(departementIds) ? departementIds.map(Number) : [];
  if (demandes.length === 0) throw new HttpError(400, 'Choisissez au moins un département.');
  if (demandes.some((id) => !Number.isInteger(id) || id <= 0)) throw new HttpError(400, 'Départements invalides.');
  const ids = [...new Set(demandes)];
  const trouves = await prisma.departement.findMany({
    where: { id: { in: ids }, entrepriseId }, // critère 4 : jamais un département d'une autre entreprise
    select: { id: true },
  });
  if (trouves.length !== ids.length) {
    throw new HttpError(400, 'Un des départements choisis est introuvable dans votre entreprise.');
  }

  // 4. Employés ciblés : mêmes règles que le compteur de la page Départements
  const employes = await prisma.utilisateur.findMany({
    where: { entrepriseId, role: 'EMPLOYE', actif: true, departementId: { in: ids } },
    select: { id: true },
  });
  if (employes.length === 0) throw new HttpError(400, 'Aucun employé actif dans les départements choisis.');

  // 5. Tout ou rien : la campagne ET ses envois sont créés dans une seule opération
  const campagne = await prisma.campagne.create({
    data: {
      entrepriseId,
      modeleEmailId: modeleId,
      nom: name,
      envois: {
        create: employes.map((e) => ({
          utilisateurId: e.id,
          lienUnique: crypto.randomBytes(16).toString('hex'), // jeton aléatoire, impossible à deviner
        })),
      },
    },
    select: { id: true, nom: true, statut: true, modeleEmailId: true },
  });

  return { ...campagne, nombreCibles: employes.length };
}

// US23 : un manager ne voit que les campagnes de son entreprise.
// L'id auto-incrémenté suit l'ordre de création, ce qui garde aussi la liste
// cohérente pour les anciennes données créées avant l'ajout de creeLe.
async function listCampaigns(entrepriseId) {
  return prisma.campagne.findMany({
    where: { entrepriseId },
    orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      nom: true,
      statut: true,
      creeLe: true,
      dateLancement: true,
      modeleEmail: { select: { nom: true } },
      _count: { select: { envois: true } },
    },
  }).then((campagnes) => campagnes.map((campagne) => ({
    id: campagne.id,
    nom: campagne.nom,
    statut: campagne.statut,
    creeLe: campagne.creeLe,
    dateLancement: campagne.dateLancement,
    modeleNom: campagne.modeleEmail.nom,
    nombreCibles: campagne._count.envois,
  })));
}

function erreur(status, message) {
  const e = new Error(message);
  e.status = status; // ADAPT: use whatever your middleware/erreurs.js reads
  return e;
}

// Tenant isolation: a manager only sees campaigns of their own company. 404, not 403.
async function campagneDeLEntreprise(id, entrepriseId) {
  const campagne = await prisma.campagne.findFirst({
    where: { id, entrepriseId },
    select: { id: true, nom: true, statut: true },
  });
  if (!campagne) throw erreur(404, 'Campagne introuvable');
  return campagne;
}

// One definition shared by US29, US30 and US31, so they can never disagree.
const envoyesWhere = (campagneId) => ({ campagneId, dateEnvoi: { not: null }, erreurEnvoi: null });
const piegesWhere = (campagneId) => ({ ...envoyesWhere(campagneId), clique: true });

// US29 + US30
async function statistiques(campagneId, entrepriseId) {
  const campagne = await campagneDeLEntreprise(campagneId, entrepriseId);

  const [envoyes, echecs, pieges] = await Promise.all([
    prisma.envoi.count({ where: envoyesWhere(campagneId) }),
    prisma.envoi.count({ where: { campagneId, erreurEnvoi: { not: null } } }),
    prisma.envoi.count({ where: piegesWhere(campagneId) }),
  ]);

  const tauxClic = envoyes === 0 ? null : Math.round((pieges / envoyes) * 1000) / 10;
  return { campagne, envoyes, echecs, pieges, tauxClic };
}

// US31
async function clics(campagneId, entrepriseId, tri, ordre) {
  await campagneDeLEntreprise(campagneId, entrepriseId);

  const envois = await prisma.envoi.findMany({
    where: piegesWhere(campagneId),
    select: {
      dateClic: true,
      utilisateur: {
        select: { id: true, nom: true, prenom: true, departement: { select: { nom: true } } },
      },
    },
  });

  const lignes = envois.map((e) => ({
    utilisateurId: e.utilisateur.id,
    nom: `${e.utilisateur.prenom} ${e.utilisateur.nom}`,
    departement: e.utilisateur.departement?.nom ?? null,
    dateClic: (e.dateClic ?? new Date(0)).toISOString(),
  }));

  const sens = ordre === 'asc' ? 1 : -1;
  lignes.sort((a, b) => {
    if (tri === 'departement') {
      if (a.departement === null && b.departement !== null) return 1; // no department: always last
      if (b.departement === null && a.departement !== null) return -1;
      const cmp = (a.departement ?? '').localeCompare(b.departement ?? '', 'fr');
      return cmp !== 0 ? cmp * sens : a.dateClic.localeCompare(b.dateClic);
    }
    return a.dateClic.localeCompare(b.dateClic) * sens;
  });

  return lignes;
}

module.exports = { createCampaign, listCampaigns, statistiques, clics };
