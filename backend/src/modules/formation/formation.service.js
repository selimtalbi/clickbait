const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// US40 : un quiz est réussi à partir de 70 %. Même seuil que le rapport PDF (rapports.service.js).
const SEUIL_REUSSITE = 0.7;

const ratio = (score, total) => (total ? score / total : 0);
const pourcent = (score, total) => (total ? Math.round((score / total) * 100) : 0);

// ---------- US36 : progression ----------

function calculerProgression(total, terminees) {
  return { terminees, total, pourcentage: total ? Math.round((terminees / total) * 100) : 0 };
}

// ---------- US35 : cours (+ US36 : progression par cours) ----------

async function listerCours(utilisateurId) {
  const cours = await prisma.cours.findMany({
    orderBy: { id: 'asc' },
    select: {
      id: true,
      titre: true,
      duree: true,
      description: true,
      sections: {
        select: { id: true, progressions: { where: { utilisateurId }, select: { sectionId: true } } },
      },
    },
  });
  return cours.map(({ sections, ...c }) => ({
    ...c,
    progression: calculerProgression(sections.length, sections.filter((s) => s.progressions.length > 0).length),
  }));
}

// Un cours avec ses sections ordonnées, l'état « terminée » de chaque section pour l'employé connecté,
// et (US39) son meilleur et son dernier score au quiz.
async function obtenirCours(coursId, utilisateurId) {
  const cours = await prisma.cours.findUnique({
    where: { id: coursId },
    select: {
      id: true,
      titre: true,
      duree: true,
      description: true,
      sections: {
        orderBy: { ordre: 'asc' },
        select: {
          id: true,
          titre: true,
          contenu: true,
          ordre: true,
          progressions: { where: { utilisateurId }, select: { sectionId: true } },
        },
      },
      quiz: { select: { id: true } },
    },
  });
  if (!cours) throw new HttpError(404, 'Cours introuvable');

  const { quiz, sections, ...reste } = cours;
  const sectionsAvecEtat = sections.map(({ progressions, ...s }) => ({ ...s, terminee: progressions.length > 0 }));
  const resume = quiz ? await resumeTentatives(utilisateurId, quiz.id) : null;

  return {
    ...reste,
    sections: sectionsAvecEtat,
    progression: calculerProgression(sections.length, sectionsAvecEtat.filter((s) => s.terminee).length),
    quizDisponible: !!quiz,
    derniereTentativeId: resume?.derniere?.id ?? null,
    meilleure: resume?.meilleure ?? null,
    derniere: resume?.derniere ?? null,
  };
}

// US36 : marquer / démarquer une section comme terminée. Idempotent.
async function marquerSection(coursId, sectionId, utilisateurId, terminee) {
  if (typeof terminee !== 'boolean') throw new HttpError(400, 'Le champ « terminee » doit être vrai ou faux');
  const section = await prisma.section.findFirst({ where: { id: sectionId, coursId }, select: { id: true } });
  if (!section) throw new HttpError(404, 'Section introuvable');

  if (terminee) {
    await prisma.progressionSection.upsert({
      where: { utilisateurId_sectionId: { utilisateurId, sectionId } },
      create: { utilisateurId, sectionId },
      update: {},
    });
  } else {
    await prisma.progressionSection.deleteMany({ where: { utilisateurId, sectionId } });
  }

  const [total, nbTerminees] = await Promise.all([
    prisma.section.count({ where: { coursId } }),
    prisma.progressionSection.count({ where: { utilisateurId, section: { coursId } } }),
  ]);
  return { sectionId, terminee, progression: calculerProgression(total, nbTerminees) };
}

// ---------- US37 : quiz ----------

// Questions SANS la bonne réponse (jamais envoyée au client avant la soumission).
async function obtenirQuiz(coursId) {
  const quiz = await prisma.quiz.findUnique({
    where: { coursId },
    select: {
      id: true,
      titre: true,
      questions: { orderBy: { id: 'asc' }, select: { id: true, enonce: true, options: true } },
    },
  });
  if (!quiz) throw new HttpError(404, 'Aucun quiz pour ce cours');
  return quiz;
}

// reponses attendu : [{ questionId, choix }]  (choix = index de l'option choisie)
async function soumettreQuiz(coursId, utilisateurId, reponses) {
  const quiz = await prisma.quiz.findUnique({
    where: { coursId },
    select: { id: true, questions: { orderBy: { id: 'asc' } } },
  });
  if (!quiz) throw new HttpError(404, 'Aucun quiz pour ce cours');
  if (!Array.isArray(reponses)) throw new HttpError(400, 'Réponses invalides');

  // Une réponse par question, rien d'inconnu, rien en double.
  const parQuestion = new Map();
  for (const r of reponses) {
    if (!Number.isInteger(r?.questionId) || !Number.isInteger(r?.choix)) {
      throw new HttpError(400, 'Réponses invalides');
    }
    if (parQuestion.has(r.questionId)) throw new HttpError(400, 'Question répondue deux fois');
    parQuestion.set(r.questionId, r.choix);
  }
  for (const q of quiz.questions) {
    if (!parQuestion.has(q.id)) throw new HttpError(400, 'Veuillez répondre à toutes les questions');
  }
  if (parQuestion.size !== quiz.questions.length) throw new HttpError(400, 'Question inconnue');

  // Correction côté serveur.
  const choix = quiz.questions.map((q) => parQuestion.get(q.id));
  choix.forEach((c, i) => {
    if (c < 0 || c >= quiz.questions[i].options.length) throw new HttpError(400, 'Choix invalide');
  });
  const score = quiz.questions.filter((q, i) => q.bonneReponse === choix[i]).length;

  const tentative = await prisma.tentativeQuiz.create({
    data: { utilisateurId, quizId: quiz.id, score, total: quiz.questions.length, reponses: choix },
  });
  return {
    ...construireResultat(tentative, coursId, quiz.questions),
    ...(await resumeTentatives(utilisateurId, quiz.id)),
  };
}

// ---------- US38 : résultat ----------

async function obtenirTentative(tentativeId, utilisateurId) {
  const tentative = await prisma.tentativeQuiz.findUnique({
    where: { id: tentativeId },
    include: {
      quiz: { select: { coursId: true, questions: { orderBy: { id: 'asc' } } } },
    },
  });
  if (!tentative) throw new HttpError(404, 'Résultat introuvable');
  // Un employé ne lit que ses propres résultats.
  if (tentative.utilisateurId !== utilisateurId) throw new HttpError(403, 'Accès interdit');
  return {
    ...construireResultat(tentative, tentative.quiz.coursId, tentative.quiz.questions),
    ...(await resumeTentatives(utilisateurId, tentative.quizId)),
  };
}

function construireResultat(tentative, coursId, questions) {
  const total = tentative.total || questions.length;
  const ratees = [];
  questions.forEach((q, i) => {
    const choix = tentative.reponses[i];
    if (choix !== q.bonneReponse) {
      ratees.push({
        questionId: q.id,
        enonce: q.enonce,
        options: q.options,
        choix: choix ?? null,
        bonneReponse: q.bonneReponse,
      });
    }
  });
  return {
    id: tentative.id,
    coursId,
    score: tentative.score,
    total,
    pourcentage: pourcent(tentative.score, total),
    date: tentative.date,
    ratees,
  };
}

// ---------- US39 : meilleur score, dernier score, historique ----------

// Toutes les tentatives de l'employé pour un quiz, de la plus récente à la plus ancienne.
// « Meilleure » = plus haut pourcentage ; à égalité, la plus récente.
async function resumeTentatives(utilisateurId, quizId) {
  const toutes = await prisma.tentativeQuiz.findMany({
    where: { utilisateurId, quizId, total: { gt: 0 } }, // ignore les anciennes lignes sans total
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
    select: { id: true, score: true, total: true, date: true },
  });
  const historique = toutes.map((t) => ({ ...t, pourcentage: pourcent(t.score, t.total) }));
  let meilleure = null;
  for (const t of historique) {
    if (!meilleure || ratio(t.score, t.total) > ratio(meilleure.score, meilleure.total)) meilleure = t;
  }
  return { meilleure, derniere: historique[0] ?? null, historique };
}

// Pour la page « Mes résultats »
const mesTentatives = (userId) =>
  prisma.tentativeQuiz.findMany({
    where: { utilisateurId: userId },
    orderBy: { date: 'desc' },
    include: { quiz: { select: { titre: true, coursId: true } } },
  });

// ---------- US40 : taux de réussite ----------
// Même règle que le rapport PDF : tentatives valides (total > 0), réussie si score/total >= 70 %.
async function statistiquesQuiz(utilisateurId) {
  const tentatives = await prisma.tentativeQuiz.findMany({
    where: { utilisateurId, total: { gt: 0 } },
    select: { score: true, total: true },
  });
  const reussies = tentatives.filter((t) => t.score / t.total >= SEUIL_REUSSITE).length;
  return {
    tentatives: tentatives.length,
    reussies,
    tauxReussite: tentatives.length === 0 ? null : Math.round((reussies / tentatives.length) * 1000) / 10,
  };
}

module.exports = {
  listerCours,
  obtenirCours,
  marquerSection,
  obtenirQuiz,
  soumettreQuiz,
  obtenirTentative,
  construireResultat,
  resumeTentatives,
  mesTentatives,
  statistiquesQuiz,
};
