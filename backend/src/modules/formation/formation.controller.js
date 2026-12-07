const service = require('./formation.service');
const HttpError = require('../../utils/httpError');

// Les erreurs (HttpError, Prisma) sont gérées par middleware/erreurs.js
// (Express 5 transmet automatiquement les erreurs des fonctions async).
const idParam = (valeur) => {
  const id = Number(valeur);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identifiant invalide');
  return id;
};

exports.listerCours = async (req, res) => {
  res.json(await service.listerCours(req.user.id));
};

exports.obtenirCours = async (req, res) => {
  res.json(await service.obtenirCours(idParam(req.params.id), req.user.id));
};

// US36
exports.marquerSection = async (req, res) => {
  res.json(
    await service.marquerSection(idParam(req.params.id), idParam(req.params.sectionId), req.user.id, req.body?.terminee),
  );
};

exports.obtenirQuiz = async (req, res) => {
  res.json(await service.obtenirQuiz(idParam(req.params.id)));
};

exports.soumettreQuiz = async (req, res) => {
  const resultat = await service.soumettreQuiz(idParam(req.params.id), req.user.id, req.body?.reponses);
  res.status(201).json(resultat);
};

exports.obtenirTentative = async (req, res) => {
  res.json(await service.obtenirTentative(idParam(req.params.id), req.user.id));
};

exports.mesTentatives = async (req, res) => {
  res.json(await service.mesTentatives(req.user.id));
};

// US40
exports.statistiquesQuiz = async (req, res) => {
  res.json(await service.statistiquesQuiz(req.user.id));
};
