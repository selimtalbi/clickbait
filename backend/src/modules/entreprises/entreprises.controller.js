const service = require('./entreprises.service');
const { journaliser } = require('../../utils/journal');

exports.lister = async (req, res) => {
  res.json(await service.lister(req.query.page));
};

exports.creer = async (req, res) => {
  const resultat = await service.creer(req.body);
  await journaliser(req.user.id, `création entreprise "${resultat.entreprise.nom}"`);
  res.status(201).json(resultat);
};

exports.modifier = async (req, res) => {
  const entreprise = await service.modifier(Number(req.params.id), req.body);
  await journaliser(req.user.id, `modification entreprise "${entreprise.nom}"`);
  res.json(entreprise);
};
