const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');
const { journaliser } = require('../../utils/journal');

// US25 : le lien vient d'un email, donc PUBLIC (pas de req.user). On ne retrouve
// l'employé QUE par le jeton aléatoire lienUnique — jamais par un id devinable.
async function enregistrerClic(code) {
  const envoi = await prisma.envoi.findUnique({
    where: { lienUnique: code },
    select: {
      id: true,
      clique: true,
      utilisateurId: true,
      campagne: { select: { modeleEmail: { select: { nom: true, objet: true, expediteur: true } } } },
    },
  });
  if (!envoi) throw new HttpError(404, 'Lien invalide ou expiré.');

  // Critère 2 : un seul comptage par employé (utile pour US30). On n'écrase pas une date déjà posée.
  if (!envoi.clique) {
    // Un clic implique que le message a été ouvert : les deux indicateurs restent cohérents.
    await prisma.envoi.update({ where: { id: envoi.id }, data: { clique: true, ouvert: true, dateClic: new Date() } });
    await journaliser(envoi.utilisateurId, 'LIEN_CLIQUE');
  }

  const m = envoi.campagne.modeleEmail;
  // Critère 4 : rien qui identifie l'employé n'est renvoyé, seulement l'email qu'il a reçu.
  return { modeleNom: m.nom, objet: m.objet, expediteur: m.expediteur };
}

module.exports = { enregistrerClic };
