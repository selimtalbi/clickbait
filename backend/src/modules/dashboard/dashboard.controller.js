// backend/src/modules/dashboard/dashboard.controller.js
const HttpError = require('../../utils/httpError');
const service = require('./dashboard.service');

// L'entreprise vient TOUJOURS du jeton, jamais de la requête.
exports.get = async (req, res) => {
  try {
    const entrepriseId = req.user?.entrepriseId;
    if (!entrepriseId) throw new HttpError(403, 'Aucune entreprise associée à ce compte.');
    res.json(await service.tableauDeBord(entrepriseId));
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    console.error('Tableau de bord : calcul impossible', err);
    res.status(500).json({ message: 'Impossible de charger le tableau de bord.' });
  }
};
