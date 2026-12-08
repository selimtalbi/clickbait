const service = require('./suivi.service');

// L'identité vient uniquement du jeton : un employé ne peut lire que ses propres données.
exports.simulations = async (req, res) => {
  res.json(await service.mesSimulations(req.user.id));
};

exports.risque = async (req, res) => {
  res.json(await service.monRisque(req.user.id));
};
