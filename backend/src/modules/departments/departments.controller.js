const service = require('./departments.service');
const HttpError = require('../../utils/httpError');
const { journaliser } = require('../../utils/journal');

// L'entreprise vient TOUJOURS du jeton, jamais du corps de la requête.
function entrepriseIdOf(req) {
  const id = req.user?.entrepriseId;
  if (!id) throw new HttpError(403, 'Aucune entreprise associée à ce compte.');
  return id;
}

const handle = (fn, status = 200, action) => async (req, res) => {
  try {
    const result = await fn(req);
    if (action) await journaliser(req.user.id, action);
    res.status(status).json(result);
  } catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.list = handle((req) => service.listDepartments(entrepriseIdOf(req)));
exports.create = handle((req) => service.createDepartment(entrepriseIdOf(req), req.body?.nom), 201, 'DEPARTEMENT_CREE');
exports.assign = handle((req) =>
  service.assignEmployees(entrepriseIdOf(req), Number(req.params.id), req.body?.employeIds), 200, 'DEPARTEMENT_AFFECTATION');
  service.assignEmployees(entrepriseIdOf(req), Number(req.params.id), req.body?.employeIds));

exports.update = handle(async (req) => {
  const dep = await service.updateDepartment(entrepriseIdOf(req), Number(req.params.id), req.body?.nom); // US12
  await journaliser(req.user.id, `Modification du département « ${dep.nom} »`);
  return dep;
});
exports.remove = handle(async (req) => { // US13
  const dep = await service.deleteDepartment(entrepriseIdOf(req), Number(req.params.id));
  await journaliser(req.user.id, `Suppression du département « ${dep.nom} »`);
  return { message: 'Département supprimé.' };
});
