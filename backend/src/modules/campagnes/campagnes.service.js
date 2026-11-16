const crypto = require('crypto');
const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// US22 : crée une campagne en BROUILLON + une ligne d'envoi par employé ciblé.
// Rien n'est envoyé ici (c'est US24). Le statut vaut BROUILLON par défaut (schema.prisma).
async function createCampaign(entrepriseId, { nom, modeleEmailId, departementIds } = {}) {
  // 1. Nom : obligatoire, 100 caractères maximum
  const name = (typeof nom === 'string' ? nom : '').trim().replace(/\s+/g, ' ');
  if (!name) throw new HttpError(400, 'Le nom de la campagne est obligatoire.');
  if (name.length > 100) throw new HttpError(400, 'Le nom est trop long (100 caractères maximum).');

  // 2. Modèle d'email : il doit exister
  const modeleId = Number(modeleEmailId);
  if (!Number.isInteger(modeleId) || modeleId <= 0) throw new HttpError(400, "Choisissez un modèle d'email.");
  const modele = await prisma.modeleEmail.findUnique({ where: { id: modeleId }, select: { id: true } });
  if (!modele) throw new HttpError(400, "Ce modèle d'email n'existe pas.");

  // 3. Départements : au moins un, et tous de MON entreprise
  const demandes = Array.isArray(departementIds) ? departementIds.map(Number) : [];
  if (demandes.length === 0) throw new HttpError(400, 'Choisissez au moins un département.');
  if (demandes.some((id) => !Number.isInteger(id) || id <= 0)) throw new HttpError(400, 'Départements invalides.');
  const ids = [...new Set(demandes)];
  const trouves = await prisma.departement.findMany({
    where: { id: { in: ids }, entrepriseId }, // critère 4 : jamais un département d'une autre entreprise
    select: { id: true },
  });
  if (trouves.length !== ids.length) {
    throw new HttpError(400, 'Un des départements choisis est introuvable dans votre entreprise.');
  }

  // 4. Employés ciblés : mêmes règles que le compteur de la page Départements
  const employes = await prisma.utilisateur.findMany({
    where: { entrepriseId, role: 'EMPLOYE', actif: true, departementId: { in: ids } },
    select: { id: true },
  });
  if (employes.length === 0) throw new HttpError(400, 'Aucun employé actif dans les départements choisis.');

  // 5. Tout ou rien : la campagne ET ses envois sont créés dans une seule opération
  const campagne = await prisma.campagne.create({
    data: {
      entrepriseId,
      modeleEmailId: modeleId,
      nom: name,
      envois: {
        create: employes.map((e) => ({
          utilisateurId: e.id,
          lienUnique: crypto.randomBytes(16).toString('hex'), // jeton aléatoire, impossible à deviner
        })),
      },
    },
    select: { id: true, nom: true, statut: true, modeleEmailId: true },
  });

  return { ...campagne, nombreCibles: employes.length };
}

module.exports = { createCampaign };