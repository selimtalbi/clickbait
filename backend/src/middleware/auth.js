const jwt = require('jsonwebtoken');
const prismaModule = require('../lib/prisma');
const prisma = prismaModule.prisma || prismaModule;

module.exports = async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Non authentifié' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Session expirée, reconnectez-vous' });
  }

  try {
    // L'admin n'a pas d'entreprise (entrepriseId null) : jamais bloqué
    if (payload.entrepriseId) {
      const entreprise = await prisma.entreprise.findUnique({
        where: { id: payload.entrepriseId },
        select: { statut: true },
      });
      if (entreprise?.statut === 'SUSPENDUE') {
        return res.status(403).json({ message: 'Compte entreprise suspendu' });
      }
    }
    req.user = payload;
    next();
  } catch (err) {
    console.error('AUTH ERROR:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};