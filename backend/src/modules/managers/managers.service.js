const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');
const { hashMdp, genererMdpTemporaire } = require('../../utils/motDePasse');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const select = { id: true, prenom: true, nom: true, email: true };
const clean = (v) => (typeof v === 'string' ? v : '').trim().replace(/\s+/g, ' ');

async function listManagers(entrepriseId) {
  return prisma.utilisateur.findMany({
    where: { entrepriseId, role: 'MANAGER', actif: true },
    orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
    select,
  });
}

// US09
async function createManager(entrepriseId, body = {}) {
  const prenom = clean(body.prenom);
  const nom = clean(body.nom);
  const email = clean(body.email).toLowerCase();

  if (!prenom) throw new HttpError(400, 'Le prénom est obligatoire.');
  if (!nom) throw new HttpError(400, 'Le nom est obligatoire.');
  if (prenom.length > 100 || nom.length > 100) throw new HttpError(400, 'Le prénom et le nom sont limités à 100 caractères.');
  if (!EMAIL_REGEX.test(email) || email.length > 255) throw new HttpError(400, "L'adresse e-mail est invalide.");

  // Critère 2 : email unique sur toute la plateforme
  const existant = await prisma.utilisateur.findFirst({
    where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true },
  });
  if (existant) throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée.');

  // Critère 3 : mot de passe temporaire, haché en base, renvoyé UNE seule fois
  const motDePasseTemporaire = genererMdpTemporaire();
  try {
    // Critère 4 : entrepriseId vient du jeton -> il n'a accès qu'à son entreprise
    const manager = await prisma.utilisateur.create({
      data: {
        prenom, nom, email, role: 'MANAGER', entrepriseId,
        motDePasse: await hashMdp(motDePasseTemporaire), mdpTemporaire: true,
      },
      select,
    });
    return { manager, motDePasseTemporaire };
  } catch (err) {
    if (err.code === 'P2002') throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée.');
    throw err;
  }
}

// US10 (suppression logique : actif = false)
async function deleteManager(entrepriseId, currentUserId, id) {
  if (!Number.isInteger(id)) throw new HttpError(400, "L'identifiant est invalide.");
  // Critère 1 : on ne peut pas se supprimer soi-même
  if (id === currentUserId) throw new HttpError(400, 'Vous ne pouvez pas supprimer votre propre compte.');

  const cible = await prisma.utilisateur.findFirst({
    where: { id, entrepriseId, role: 'MANAGER', actif: true }, select: { id: true, email: true },
  });
  if (!cible) throw new HttpError(404, 'Manager introuvable.');

  // Critère 1 : ni le dernier manager de l'entreprise
  const restants = await prisma.utilisateur.count({ where: { entrepriseId, role: 'MANAGER', actif: true } });
  if (restants <= 1) throw new HttpError(400, 'Impossible de supprimer le dernier manager de l\'entreprise.');

  await prisma.utilisateur.update({ where: { id }, data: { actif: false } });
  return cible;
}

module.exports = { listManagers, createManager, deleteManager };