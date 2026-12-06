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

exports.list = handle(async (req) =>
  service.listCampaigns(entrepriseIdOf(req)),
);


exports.evolution = handle((req) => service.evolution(entrepriseIdOf(req)));

exports.terminer = handle(async (req) => {
  const campagne = await service.terminerCampagne(entrepriseIdOf(req), idDe(req));
  await journaliser(req.user.id, 'CAMPAGNE_TERMINEE');
  return campagne;
});

// ---- US24 ----
function idDe(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identifiant de campagne invalide.');
  return id;
}

// ---- US26 ----
exports.get = handle((req) => service.getCampaign(entrepriseIdOf(req), idDe(req)));

exports.update = handle(async (req) => {
  const campagne = await service.updateCampaign(entrepriseIdOf(req), idDe(req), req.body ?? {});
  await journaliser(req.user.id, 'CAMPAGNE_MODIFIEE');
  return campagne;
});

// US27 : l'entreprise et l'identifiant viennent du jeton et de l'URL, jamais du corps.
exports.remove = handle(async (req) => {
  const resultat = await service.deleteCampaign(entrepriseIdOf(req), idDe(req));
  await journaliser(req.user.id, 'CAMPAGNE_SUPPRIMEE');
  return resultat;
});

// US28 : la date vient du corps, mais l'entreprise vient toujours du jeton.
exports.programmer = handle(async (req) => {
  const campagne = await service.programmerCampagne(entrepriseIdOf(req), idDe(req), req.body ?? {});
  await journaliser(req.user.id, 'CAMPAGNE_PROGRAMMEE');
  return campagne;
});

exports.annulerProgrammation = handle(async (req) => {
  const campagne = await service.annulerProgrammation(entrepriseIdOf(req), idDe(req));
  await journaliser(req.user.id, 'CAMPAGNE_PROGRAMMATION_ANNULEE');
  return campagne;
});

exports.apercuLancement = handle((req) => service.apercuLancement(idDe(req), entrepriseIdOf(req)));

exports.lancer = handle(async (req) => {
  const resultat = await service.lancerCampagne(idDe(req), entrepriseIdOf(req));
  await journaliser(req.user.id, 'CAMPAGNE_LANCEE');
  return resultat;
});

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

// US33 : classement des départements par taux de clic
async function departementsVulnerables(req, res, next) {
  try {
    res.json(await service.departementsVulnerables(parseId(req), req.user.entrepriseId));
  } catch (e) { next(e); }
}

exports.statistiques = statistiques;
exports.clics = clics;
exports.departementsVulnerables = departementsVulnerables;