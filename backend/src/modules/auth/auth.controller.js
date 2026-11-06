const service = require('./auth.service');
const { journaliser } = require('../../utils/journal');

exports.login = async (req, res) => {
  res.json(await service.login(req.body.email, req.body.motDePasse));
};

// Tokens are stateless: the frontend deletes its token. We only record it in the audit log.
exports.logout = async (req, res) => {
  await journaliser(req.user.id, 'déconnexion');
  res.json({ message: 'Déconnecté' });
};

exports.changerMotDePasse = async (req, res) => {
  await service.changerMotDePasse(req.user.id, req.body);
  res.json({ message: 'Mot de passe modifié' });
};
