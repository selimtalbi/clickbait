const service = require('./activite.service');

exports.supervision = async (req, res) => {
  try {
    res.json(await service.supervision());
  } catch (error) {
    console.error('ACTIVITE ERROR:', error);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};
