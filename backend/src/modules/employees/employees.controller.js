const service = require('./employees.service');

exports.list = async (req, res) => {
  try {
    const entrepriseId = req.user?.entrepriseId;
    if (!entrepriseId) return res.status(403).json({ message: 'Aucune entreprise associée à ce compte.' });
    res.json(await service.listEmployees(entrepriseId));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};