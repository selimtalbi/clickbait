const service = require('./companies.service');

exports.create = async (req, res) => {
  try {
    const resultat = await service.createCompany({
      nom: req.body?.nom,
      secteur: req.body?.secteur,
      emailManager: req.body?.emailManager,
      prenomManager: req.body?.prenomManager,
      nomManager: req.body?.nomManager,
    });
    return res.status(201).json(resultat);
  } catch (err) {
    if (err instanceof service.ValidationError) {
      return res.status(err.status).json({ message: err.message });
    }
    console.error(err);
    return res.status(500).json({ message: 'Erreur serveur.' });
  }
};