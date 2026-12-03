const prisma = require('../../lib/prisma');
const { journaliser } = require('../../utils/journal');
const { lancerCampagneProgrammee } = require('./campagnes.service');

// Relit la base à chaque tick : un redémarrage ne perd donc aucune programmation.
async function lancerCampagnesEchues(maintenant = new Date()) {
  const campagnes = await prisma.campagne.findMany({
    where: {
      statut: 'PROGRAMMEE',
      dateProgrammation: { lte: maintenant },
      entreprise: { statut: 'ACTIVE' }, // US07 : une entreprise suspendue ne lance rien
    },
    select: { id: true },
  });

  const resultats = [];
  for (const campagne of campagnes) {
    const resultat = await lancerCampagneProgrammee(campagne.id, maintenant);
    if (resultat) {
      await journaliser(null, 'CAMPAGNE_LANCEE_AUTO'); // Log.utilisateurId est nullable
      resultats.push(resultat);
    }
  }
  return resultats;
}

function demarrerPlanificateur(intervalleMs = 15_000) {
  let enCours = false;
  const tick = async () => {
    if (enCours) return;
    enCours = true;
    try {
      await lancerCampagnesEchues();
    } catch (err) {
      console.error('Planificateur de campagnes:', err);
    } finally {
      enCours = false;
    }
  };
  void tick(); // catch-up après un redémarrage
  return setInterval(() => void tick(), intervalleMs);
}

module.exports = { lancerCampagnesEchues, demarrerPlanificateur };
