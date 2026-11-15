const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// ---------- US35 : cours ----------

// Liste des cours : titre, durée estimée, description.
function listerCours() {
  return prisma.cours.findMany({
    orderBy: { id: 'asc' },
    select: { id: true, titre: true, duree: true, description: true },
  });
}

// Un cours avec ses sections ordonnées.
// On renvoie aussi si un quiz existe et la dernière tentative de l'employé connecté.
async function obtenirCours(coursId, utilisateurId) {
  const cours = await prisma.cours.findUnique({
    where: { id: coursId },
    select: {
      id: true,
      titre: true,
      duree: true,
      description: true,
      sections: { orderBy: { ordre: 'asc' }, select: { id: true, titre: true, contenu: true, ordre: true } },
      quiz: {
        select: {
          id: true,
          tentatives: {
            where: { utilisateurId },
            orderBy: { date: 'desc' },
            take: 1,
            select: { id: true },
          },
        },
      },
    },
  });
  if (!cours) throw new HttpError(404, 'Cours introuvable');

  const { quiz, ...reste } = cours;
  return {
    ...reste,
    quizDisponible: !!quiz,
    derniereTentativeId: quiz?.tentatives[0]?.id ?? null,
  };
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
  return construireResultat(tentative, coursId, quiz.questions);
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
  return construireResultat(tentative, tentative.quiz.coursId, tentative.quiz.questions);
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
    pourcentage: total ? Math.round((tentative.score / total) * 100) : 0,
    date: tentative.date,
    ratees,
  };
}
// Pour la page « Mes résultats »
const mesTentatives = (userId) =>
  prisma.tentativeQuiz.findMany({
    where: { utilisateurId: userId },
    orderBy: { date: 'desc' },
    include: { quiz: { select: { titre: true, coursId: true } } },
  });

module.exports = { listerCours, obtenirCours, obtenirQuiz, soumettreQuiz, obtenirTentative, construireResultat, mesTentatives };


async function resultatTentative(userId, id) {
  const t = await prisma.tentativeQuiz.findFirst({
    where: { id, utilisateurId: userId }, // un employé ne voit que ses résultats
    include: { quiz: { include: { questions: { orderBy: { id: 'asc' } } } } },
  });
  if (!t) return null;
  return {
    id: t.id,
    date: t.date,
    coursId: t.quiz.coursId,
    score: t.score,
    total: t.total,
    pourcentage: t.total ? Math.round((t.score / t.total) * 100) : 0,
    questions: t.quiz.questions.map((q, i) => ({
      enonce: q.enonce,
      options: q.options,
      choisie: t.reponses[i],
      bonneReponse: q.bonneReponse,
      juste: t.reponses[i] === q.bonneReponse,
    })),
  };
}

