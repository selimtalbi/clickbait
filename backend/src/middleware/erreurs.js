const HttpError = require('../utils/httpError');

// Last middleware: every error thrown in a route ends here.
module.exports = (err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON invalide' });
  if (err.code === 'P2002') return res.status(409).json({ message: 'Cette valeur existe déjà' }); // Prisma: unique violation
  if (err.code === 'P2025') return res.status(404).json({ message: 'Introuvable' });             // Prisma: row not found
  console.error(err);
  res.status(500).json({ message: 'Erreur serveur' });
};
