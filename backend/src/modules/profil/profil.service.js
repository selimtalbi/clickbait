const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// US03 : seuls prénom, nom et email sont modifiables. Le rôle, le département et le mot de passe
// ne passent JAMAIS par ici (le body est lu champ par champ, rien n'est étalé dans la requête Prisma).
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SELECT_PROFIL = {
  id: true, prenom: true, nom: true, email: true, role: true, mdpTemporaire: true,
  departement: { select: { nom: true } },
};

const versProfil = ({ departement, ...u }) => ({ ...u, departement: departement?.nom ?? null });

async function obtenirProfil(utilisateurId) {
  const user = await prisma.utilisateur.findUnique({ where: { id: utilisateurId }, select: SELECT_PROFIL });
  if (!user) throw new HttpError(404, 'Utilisateur introuvable');
  return versProfil(user);
}

function valider(body) {
  const lire = (v) => (typeof v === 'string' ? v.trim() : '');
  const prenom = lire(body?.prenom);
  const nom = lire(body?.nom);
  const email = lire(body?.email);
  if (!prenom) throw new HttpError(400, 'Le prénom est obligatoire');
  if (!nom) throw new HttpError(400, 'Le nom est obligatoire');
  if (prenom.length > 100 || nom.length > 100) throw new HttpError(400, 'Le nom et le prénom ne doivent pas dépasser 100 caractères');
  if (!email) throw new HttpError(400, "L'adresse e-mail est obligatoire");
  if (email.length > 254 || !EMAIL_REGEX.test(email)) throw new HttpError(400, "L'adresse e-mail n'est pas valide");
  return { prenom, nom, email };
}

async function modifierProfil(utilisateurId, body) {
  const donnees = valider(body);

  // Unicité insensible à la casse : « A@x.com » et « a@x.com » sont la même adresse.
  const pris = await prisma.utilisateur.findFirst({
    where: { email: { equals: donnees.email, mode: 'insensitive' }, NOT: { id: utilisateurId } },
    select: { id: true },
  });
  if (pris) throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée');

  try {
    const user = await prisma.utilisateur.update({ where: { id: utilisateurId }, data: donnees, select: SELECT_PROFIL });
    return versProfil(user);
  } catch (e) {
    if (e.code === 'P2002') throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée'); // course entre deux requêtes
    if (e.code === 'P2025') throw new HttpError(404, 'Utilisateur introuvable');
    throw e;
  }
}

module.exports = { obtenirProfil, modifierProfil, EMAIL_REGEX };
