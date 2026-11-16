const prisma = require('../../lib/prisma'); // ADAPT: however companies.service.js imports prisma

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

module.exports = { statistiques, clics };