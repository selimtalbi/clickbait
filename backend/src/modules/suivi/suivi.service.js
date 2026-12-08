const prisma = require('../../lib/prisma');

// ---------- US41 : historique de mes simulations ----------

// Seules les simulations réellement reçues (email envoyé sans erreur) de l'employé connecté,
// de la plus récente à la plus ancienne.
async function mesSimulations(utilisateurId) {
  const envois = await prisma.envoi.findMany({
    where: { utilisateurId, dateEnvoi: { not: null }, erreurEnvoi: null },
    orderBy: [{ dateEnvoi: 'desc' }, { id: 'desc' }],
    take: 200,
    select: { id: true, dateEnvoi: true, clique: true, dateClic: true, campagne: { select: { nom: true } } },
  });
  return envois.map((e) => ({
    id: e.id,
    campagne: e.campagne.nom,
    dateReception: e.dateEnvoi,
    clique: e.clique,
    dateClic: e.dateClic,
  }));
}

// ---------- US42 : score de risque personnel ----------

// Formule documentée (renvoyée à l'interface pour être affichée telle quelle) :
//   risque simulations = emails piégés ÷ emails reçus
//   risque quiz        = 1 − (quiz réussis ÷ quiz passés)         (réussi = score ≥ 70 %, comme US40)
//   score = 100 × (70 × risque simulations + 30 × risque quiz) ÷ (somme des poids des composantes disponibles)
// Une composante sans donnée (aucune simulation reçue / aucun quiz passé) est ignorée et les poids
// restants sont ramenés à 100 %. Sans aucune donnée, le score est null (« S/O »).
const POIDS = { simulations: 70, quiz: 30 };
const SEUILS = { moyen: 34, eleve: 67 }; // faible < 34 ≤ moyen < 67 ≤ élevé (mêmes seuils que le tableau de bord employé)
const SEUIL_REUSSITE_QUIZ = 0.7;

const FORMULE = {
  poids: POIDS,
  seuils: SEUILS,
  description:
    'Score de 0 (aucun risque) à 100 (risque maximal). Il combine votre taux de clic sur les emails de simulation ' +
    `(poids ${POIDS.simulations} %) et votre taux d’échec aux quiz (poids ${POIDS.quiz} %, un quiz est réussi à partir de 70 %). ` +
    'Si l’une des deux mesures n’existe pas encore, seule l’autre est utilisée. ' +
    `Niveaux : faible sous ${SEUILS.moyen}, moyen de ${SEUILS.moyen} à ${SEUILS.eleve - 1}, élevé à partir de ${SEUILS.eleve}.`,
};

function niveauRisque(score) {
  if (score === null) return null;
  return score < SEUILS.moyen ? 'FAIBLE' : score < SEUILS.eleve ? 'MOYEN' : 'ELEVE';
}

function calculerRisque({ recus, cliques, passes, reussis }) {
  const composantes = [];
  if (recus > 0) composantes.push({ poids: POIDS.simulations, risque: cliques / recus });
  if (passes > 0) composantes.push({ poids: POIDS.quiz, risque: 1 - reussis / passes });
  if (composantes.length === 0) return { score: null, niveau: null };
  const somme = composantes.reduce((s, c) => s + c.poids, 0);
  const score = Math.round((composantes.reduce((s, c) => s + c.poids * c.risque, 0) / somme) * 100);
  return { score, niveau: niveauRisque(score) };
}

const pct = (a, b) => (b === 0 ? null : Math.round((a / b) * 1000) / 10);

// Recalculé à chaque appel : toujours à jour après une nouvelle simulation ou un nouveau quiz.
async function monRisque(utilisateurId) {
  const [envois, tentatives] = await Promise.all([
    prisma.envoi.findMany({
      where: { utilisateurId, dateEnvoi: { not: null }, erreurEnvoi: null },
      select: { clique: true },
    }),
    prisma.tentativeQuiz.findMany({ where: { utilisateurId }, select: { score: true, total: true } }),
  ]);
  const recus = envois.length;
  const cliques = envois.filter((e) => e.clique).length;
  const valides = tentatives.filter((t) => t.total > 0);
  const reussis = valides.filter((t) => t.score / t.total >= SEUIL_REUSSITE_QUIZ).length;

  return {
    ...calculerRisque({ recus, cliques, passes: valides.length, reussis }),
    simulations: { recus, cliques, tauxClic: pct(cliques, recus) },
    quiz: { passes: valides.length, reussis, tauxReussite: pct(reussis, valides.length) },
    formule: FORMULE,
  };
}

module.exports = { mesSimulations, monRisque, calculerRisque, niveauRisque, FORMULE };
