const service = require('./companies.service');
const { journaliser } = require('../../utils/journal');

exports.create = async (req, res) => {
  try {
    const resultat = await service.createCompany({
      nom: req.body?.nom,
      secteur: req.body?.secteur,
      emailManager: req.body?.emailManager,
      prenomManager: req.body?.prenomManager,
      nomManager: req.body?.nomManager,
    });
    await journaliser(req.user.id, 'ENTREPRISE_CREEE');
    return res.status(201).json(resultat);
  } catch (err) {
    if (err instanceof service.ValidationError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.list = async (req, res) => {
  try {
    const page = Number(req.query.page ?? '1');
    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ message: 'Le numéro de page est invalide.' });
    }

    const result = await service.listCompanies({ page });
    return res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};