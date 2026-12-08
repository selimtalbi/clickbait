const prisma = require('../../lib/prisma');

const envoyesWhere = (campagneId) => ({ campagneId, dateEnvoi: { not: null }, erreurEnvoi: null });

function calculerTauxClic(envoyes, pieges) {
  return envoyes === 0 ? null : Math.round((pieges / envoyes) * 1000) / 10;
}

// Shared company indicators. Keep this function as the source for the future US44 dashboard.
async function indicateursEntreprise(entrepriseId) {
  const [employesActifs, nombreCampagnes, statuts, envois, tentatives] = await Promise.all([
    prisma.utilisateur.count({ where: { entrepriseId, role: 'EMPLOYE', actif: true } }),
    prisma.campagne.count({ where: { entrepriseId } }),
    prisma.campagne.groupBy({ by: ['statut'], where: { entrepriseId }, _count: { _all: true } }),
    prisma.envoi.findMany({
      where: { campagne: { entrepriseId } },
      select: { dateEnvoi: true, erreurEnvoi: true, clique: true, utilisateurId: true },
    }),
    prisma.tentativeQuiz.findMany({
      where: { utilisateur: { entrepriseId } },
      select: { score: true, total: true },
    }),
  ]);

  const envoyes = envois.filter((e) => e.dateEnvoi !== null && e.erreurEnvoi === null).length;
  const pieges = new Set(envois.filter((e) => e.dateEnvoi !== null && e.erreurEnvoi === null && e.clique).map((e) => e.utilisateurId)).size;
  const tentativesValides = tentatives.filter((t) => t.total > 0);
  const quizzesReussis = tentativesValides.filter((t) => t.score / t.total >= 0.7).length;
  const campagnesParStatut = Object.fromEntries(statuts.map((s) => [s.statut, s._count._all]));

  return {
    employesActifs,
    nombreCampagnes,
    campagnesParStatut,
    envoyes,
    pieges,
    tauxClic: calculerTauxClic(envoyes, pieges),
    tentativesQuiz: tentativesValides.length,
    quizReussis: quizzesReussis,
    tauxReussiteQuiz: tentativesValides.length === 0 ? null : Math.round((quizzesReussis / tentativesValides.length) * 1000) / 10,
  };
}

async function donneesRapport(entrepriseId) {
  const [entreprise, indicateurs, campagnes] = await Promise.all([
    prisma.entreprise.findUnique({ where: { id: entrepriseId }, select: { nom: true } }),
    indicateursEntreprise(entrepriseId),
    prisma.campagne.findMany({
      where: { entrepriseId },
      orderBy: [{ creeLe: 'desc' }, { id: 'desc' }],
      take: 201,
      select: {
        id: true, nom: true, statut: true, dateLancement: true,
        modeleEmail: { select: { nom: true } },
        envois: { select: { dateEnvoi: true, erreurEnvoi: true, clique: true, ouvert: true, utilisateurId: true } },
      },
    }),
  ]);
  if (!entreprise) throw new Error('Entreprise du manager introuvable');

  const tronque = campagnes.length > 200;
  return {
    entreprise,
    indicateurs,
    campagnes: campagnes.slice(0, 200).map((c) => {
      const valides = c.envois.filter((e) => e.dateEnvoi !== null && e.erreurEnvoi === null);
      const envoyes = valides.length;
      const pieges = new Set(valides.filter((e) => e.clique).map((e) => e.utilisateurId)).size;
      const ouverts = valides.filter((e) => e.ouvert || e.clique).length;
      return { id: c.id, nom: c.nom, statut: c.statut, dateLancement: c.dateLancement, modele: c.modeleEmail.nom,
        cibles: c.envois.length, envoyes, pieges, tauxClic: calculerTauxClic(envoyes, pieges),
        ouverts, tauxOuverture: envoyes === 0 ? null : Math.round((ouverts / envoyes) * 1000) / 10 };
    }),
    tronque,
  };
}

module.exports = { donneesRapport, indicateursEntreprise, calculerTauxClic };
