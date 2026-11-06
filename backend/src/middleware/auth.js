const jwt = require('jsonwebtoken');

// Checks the "Authorization: Bearer <token>" header and sets req.user = { id, role, entrepriseId }
module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Non authentifié' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Session expirée, reconnectez-vous' });
  }
};
