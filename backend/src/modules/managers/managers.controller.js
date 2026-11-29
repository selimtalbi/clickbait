const service = require('./managers.service');
const HttpError = require('../../utils/httpError');
const { journaliser } = require('../../utils/journal');

function entrepriseIdOf(req) {
  const id = req.user?.entrepriseId;
  if (!id) throw new HttpError(403, 'Aucune entreprise associée à ce compte.');
  return id;
}
const handle = (fn, status = 200) => async (req, res) => {
  try {
    res.status(status).json(await fn(req));
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.list = handle((req) => service.listManagers(entrepriseIdOf(req)));

exports.create = handle(async (req) => {
  const r = await service.createManager(entrepriseIdOf(req), req.body);
  await journaliser(req.user.id, `Création du manager ${r.manager.email}`);
  return r;
}, 201);

exports.remove = handle(async (req) => {
  const r = await service.deleteManager(entrepriseIdOf(req), req.user.id, Number(req.params.id));
  await journaliser(req.user.id, `Suppression du manager ${r.email}`);
  return { message: 'Manager supprimé.' };
});