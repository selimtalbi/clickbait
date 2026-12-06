const prisma = require('../../lib/prisma');

// Même définition que US29/US30/US31 : un email « envoyé » = date d'envoi et aucune erreur.
const ENVOYES = { dateEnvoi: { not: null }, erreurEnvoi: null };

async function globales() {
  const [entreprisesActives, entreprisesTotal, employes, campagnes, envoyes, pieges] = await Promise.all([
    prisma.entreprise.count({ where: { statut: 'ACTIVE' } }),
    prisma.entreprise.count(),
    prisma.utilisateur.count({ where: { role: 'EMPLOYE', actif: true } }),
    prisma.campagne.count(),
    prisma.envoi.count({ where: ENVOYES }),
    prisma.envoi.count({ where: { ...ENVOYES, clique: true } }),
  ]);

  // Taux de clic = clics ÷ emails envoyés (en %, 1 décimale), comme US30 ; null s'il n'y a aucun envoi
  const tauxClicMoyen = envoyes === 0 ? null : Math.round((pieges / envoyes) * 1000) / 10;

  return { entreprisesActives, entreprisesTotal, employes, campagnes, envoyes, pieges, tauxClicMoyen };
}

module.exports = { globales };