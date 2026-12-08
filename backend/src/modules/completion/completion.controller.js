const HttpError = require('../../utils/httpError');
const service = require('./completion.service');

// L'entreprise vient uniquement du jeton, jamais d'un paramètre.
const entrepriseDe = (req) => {
  if (!req.user?.entrepriseId) throw new HttpError(403, 'Aucune entreprise associée à ce compte.');
  return req.user.entrepriseId;
};
const entier = (valeur, message) => {
  const n = Number(valeur);
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(400, message);
  return n;
};
const departementOptionnel = (req) => (req.query.departementId === undefined || req.query.departementId === '' ? null : entier(req.query.departementId, 'Département invalide'));

exports.resume = async (req, res) => {
  res.json(await service.resume(entrepriseDe(req), departementOptionnel(req)));
};

exports.nonTermines = async (req, res) => {
  res.json(await service.nonTermines(entrepriseDe(req), entier(req.params.id, 'Cours invalide'), departementOptionnel(req)));
};
