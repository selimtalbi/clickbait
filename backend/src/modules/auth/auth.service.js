const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');
const { hashMdp, comparerMdp } = require('../../utils/motDePasse');
const { journaliser } = require('../../utils/journal');

// Used when the email doesn't exist, so the response time doesn't reveal it
const FAUX_HASH = bcrypt.hashSync('mot-de-passe-factice', 10);

async function login(email, motDePasse) {
  const erreur = new HttpError(401, 'Identifiants incorrects'); // same message whatever the wrong field (US01)
  if (typeof email !== 'string' || typeof motDePasse !== 'string') throw erreur;

  const emailNet = email.trim().toLowerCase();
  const user = await prisma.utilisateur.findUnique({
    where: { email: emailNet },
    include: { entreprise: true },
  });

  const ok = await comparerMdp(motDePasse, user ? user.motDePasse : FAUX_HASH);
  if (!user || !ok || !user.actif) {
    await journaliser(user ? user.id : null, `connexion échouée (${emailNet.slice(0, 100)})`);
    throw erreur;
  }
  if (user.entreprise && user.entreprise.statut === 'SUSPENDUE') {
    throw new HttpError(403, 'Compte entreprise suspendu'); // US07
  }

  const token = jwt.sign(
    { id: user.id, role: user.role, entrepriseId: user.entrepriseId },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
  await journaliser(user.id, 'connexion');

  return {
    token,
    utilisateur: {
      id: user.id, nom: user.nom, prenom: user.prenom, email: user.email,
      role: user.role, mdpTemporaire: user.mdpTemporaire,
    },
  };
}

async function changerMotDePasse(userId, { ancien, nouveau, confirmation }) {
  if (!ancien || !nouveau || !confirmation) throw new HttpError(400, 'Tous les champs sont obligatoires');

  const user = await prisma.utilisateur.findUnique({ where: { id: userId } });
  if (!user || !(await comparerMdp(ancien, user.motDePasse))) {
    throw new HttpError(400, 'Ancien mot de passe incorrect');
  }
  if (nouveau.length < 8) throw new HttpError(400, 'Le mot de passe doit contenir au moins 8 caractères');
  if (!/[A-Z]/.test(nouveau)) throw new HttpError(400, 'Le mot de passe doit contenir au moins une majuscule');
  if (!/\d/.test(nouveau)) throw new HttpError(400, 'Le mot de passe doit contenir au moins un chiffre');
  if (nouveau !== confirmation) throw new HttpError(400, 'Les mots de passe ne correspondent pas');

  await prisma.utilisateur.update({
    where: { id: userId },
    data: { motDePasse: await hashMdp(nouveau), mdpTemporaire: false },
  });
  await journaliser(userId, 'modification mot de passe');
}

module.exports = { login, changerMotDePasse };
