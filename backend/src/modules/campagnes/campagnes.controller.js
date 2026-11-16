const service = require('./campagnes.service');
const HttpError = require('../../utils/httpError');
const { journaliser } = require('../../utils/journal');

// L'entreprise vient TOUJOURS du jeton, jamais du corps de la requête.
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

exports.create = handle(async (req) => {
  const campagne = await service.createCampaign(entrepriseIdOf(req), req.body ?? {});
  await journaliser(req.user.id, 'CAMPAGNE_CREEE');
  return campagne;
}, 201);