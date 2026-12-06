const service = require('./stats.service');

exports.globales = async (req, res) => {
  try {
    res.json(await service.globales());
  } catch (error) {
    console.error('STATS ERROR:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};