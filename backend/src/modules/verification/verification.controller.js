const service = require('./verification.service');
const HttpError = require('../../utils/httpError');

const handle = (fn, status = 200) => async (req, res) => {
  try {
    res.status(status).json(await fn(req));
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// Route PUBLIQUE : l'employé clique depuis son email, sans être connecté (US25).
exports.clic = handle((req) => service.enregistrerClic(req.params.code));