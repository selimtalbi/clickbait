// backend/src/modules/dashboard/dashboard.service.js
// US44 : tableau de bord manager. Réutilise indicateursEntreprise (US45, avec complétion US43)
// et evolution (US34) pour que les valeurs soient identiques à celles des pages de détail.
const { indicateursEntreprise } = require('../rapports/rapports.service');
const campagnesService = require('../campagnes/campagnes.service');

const MAX_POINTS_EVOLUTION = 12; // même plafond que la page US34

async function tableauDeBord(entrepriseId) {
  const [k, evolution] = await Promise.all([
    indicateursEntreprise(entrepriseId),
    campagnesService.evolution(entrepriseId),
  ]);

  return {
    employes: k.employesActifs,
    campagnes: k.nombreCampagnes,
    campagnesParStatut: k.campagnesParStatut,
    envoyes: k.envoyes,
    pieges: k.pieges,
    tauxClic: k.tauxClic,
    tauxCompletion: k.tauxCompletion,
    completionParCours: k.completionParCours,
    evolution: evolution.slice(-MAX_POINTS_EVOLUTION),
    nombreCampagnesTerminees: evolution.length,
  };
}

module.exports = { tableauDeBord };
