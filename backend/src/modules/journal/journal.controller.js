const service = require('./journal.service');
const HttpError = require('../../utils/httpError');

exports.list = async (req, res) => {
  try {
    const { page, q, dateDebut, dateFin, type, utilisateur } = req.query;
    res.json(await service.lister({ page, q, dateDebut, dateFin, type, utilisateur }));
  } catch (error) {
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
    console.error('LOGS ERROR:', error);
    res.status(500).json({ message: 'server error' });
  }
};