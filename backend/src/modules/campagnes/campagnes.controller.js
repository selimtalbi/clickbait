const service = require('./campagnes.service');

function parseId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    const e = new Error('Identifiant de campagne invalide');
    e.status = 400;
    throw e;
  }
  return id;
}

async function statistiques(req, res, next) {
  try {
    res.json(await service.statistiques(parseId(req), req.user.entrepriseId)); // ADAPT: where auth.js stores the user
  } catch (e) { next(e); }
}

async function clics(req, res, next) {
  try {
    // Whitelist: never trust query values
    const tri = req.query.tri === 'departement' ? 'departement' : 'date';
    const ordre = req.query.ordre === 'asc' ? 'asc' : 'desc';
    res.json(await service.clics(parseId(req), req.user.entrepriseId, tri, ordre));
  } catch (e) { next(e); }
}

module.exports = { statistiques, clics };