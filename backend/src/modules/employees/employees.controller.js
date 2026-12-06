const service = require('./employees.service');
const HttpError = require('../../utils/httpError');
const { journaliser } = require('../../utils/journal');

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

exports.list = handle((req) => {
  const page = Number(req.query.page ?? '1');
  if (!Number.isInteger(page) || page < 1) throw new HttpError(400, 'Le numéro de page est invalide.');

  const brut = req.query.departementId;
  const departementId = brut === undefined || brut === '' ? undefined : brut === 'none' ? 'none' : Number(brut);
  if (departementId !== undefined && departementId !== 'none' && !Number.isInteger(departementId)) {
    throw new HttpError(400, 'Le département est invalide.');
  }
  const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : '';
  return service.listEmployees(entrepriseIdOf(req), { page, q, departementId });
});

exports.all = handle((req) => service.listAllEmployees(entrepriseIdOf(req)));
exports.create = handle((req) => service.createEmployee(entrepriseIdOf(req), req.body), 201, 'EMPLOYE_CREE');
exports.create = handle((req) => service.createEmployee(entrepriseIdOf(req), req.body), 201);

exports.update = handle(async (req) => { // US17
  const e = await service.updateEmployee(entrepriseIdOf(req), Number(req.params.id), req.body);
  await journaliser(req.user.id, `Modification de l'employé ${e.email}`);
  return e;
});

exports.remove = handle(async (req) => { // US18
  const e = await service.deleteEmployee(entrepriseIdOf(req), Number(req.params.id));
  await journaliser(req.user.id, `Suppression de l'employé ${e.email}`);
  return { message: 'Employé supprimé.' };
});
