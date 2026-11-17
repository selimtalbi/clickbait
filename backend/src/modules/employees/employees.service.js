const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

const PAGE_SIZE = 10;
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const select = {
  id: true, prenom: true, nom: true, email: true, departementId: true,
  departement: { select: { nom: true } },
};
const format = ({ departement, ...e }) => ({ ...e, departementNom: departement?.nom ?? null });
const clean = (v) => (typeof v === 'string' ? v : '').trim().replace(/\s+/g, ' ');

// US16 : employés ACTIFS de l'entreprise du manager, paginés par 10, avec recherche et filtre
async function listEmployees(entrepriseId, { page = 1, q = '', departementId } = {}) {
  const where = { entrepriseId, role: 'EMPLOYE', actif: true };
  // chaque mot doit se retrouver dans le prénom, le nom ou l'email ("karim man" trouve Karim Mansour)
  const mots = clean(q).split(' ').filter(Boolean);
  if (mots.length) {
    where.AND = mots.map((m) => ({
      OR: ['prenom', 'nom', 'email'].map((champ) => ({ [champ]: { contains: m, mode: 'insensitive' } })),
    }));
  }
  if (departementId === 'none') where.departementId = null;
  else if (Number.isInteger(departementId)) where.departementId = departementId;

  const [total, rows] = await prisma.$transaction([
    prisma.utilisateur.count({ where }),
    prisma.utilisateur.findMany({
      where, select,
      orderBy: [{ nom: 'asc' }, { prenom: 'asc' }, { id: 'asc' }], // id départage les homonymes : pages stables
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    }),
  ]);
  return { data: rows.map(format), page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)), total };
}

// Liste complète, sans pagination : utilisée par la page d'affectation (US14)
async function listAllEmployees(entrepriseId) {
  const rows = await prisma.utilisateur.findMany({
    where: { entrepriseId, role: 'EMPLOYE', actif: true },
    orderBy: [{ nom: 'asc' }, { prenom: 'asc' }], take: 500, select,
  });
  return rows.map(format);
}

// US15 : ajoute un employé rattaché à l'entreprise du manager
async function createEmployee(entrepriseId, body = {}) {
  const prenom = clean(body.prenom);
  const nom = clean(body.nom);
  const email = clean(body.email).toLowerCase();
  const departementId = body.departementId == null || body.departementId === '' ? null : Number(body.departementId);

  if (!prenom) throw new HttpError(400, 'Le prénom est obligatoire.');
  if (!nom) throw new HttpError(400, 'Le nom est obligatoire.');
  if (prenom.length > 100 || nom.length > 100) throw new HttpError(400, 'Le prénom et le nom sont limités à 100 caractères.');
  if (!EMAIL_REGEX.test(email) || email.length > 255) throw new HttpError(400, "L'adresse e-mail est invalide.");

  if (departementId !== null) {
    const dep = Number.isInteger(departementId)
      ? await prisma.departement.findFirst({ where: { id: departementId, entrepriseId }, select: { id: true } })
      : null;
    if (!dep) throw new HttpError(404, 'Département introuvable.');
  }

  // Critère 1 : e-mail unique sur toute la plateforme (c'est l'identifiant de connexion)
  const existant = await prisma.utilisateur.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true } });
  if (existant) throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée.');

  // Critère 2 : mot de passe temporaire aléatoire, stocké haché, renvoyé UNE seule fois
  const motDePasseTemporaire = crypto.randomBytes(9).toString('base64url');
  const motDePasse = await bcrypt.hash(motDePasseTemporaire, 10);

  try {
    // Critère 4 : entrepriseId vient du jeton du manager, jamais de la requête
    const employe = await prisma.utilisateur.create({
      data: { prenom, nom, email, motDePasse, role: 'EMPLOYE', mdpTemporaire: true, entrepriseId, departementId },
      select,
    });
    return { employe: format(employe), motDePasseTemporaire };
  } catch (err) {
    if (err.code === 'P2002') throw new HttpError(409, 'Cette adresse e-mail est déjà utilisée.');
    throw err;
  }
}

module.exports = { listEmployees, listAllEmployees, createEmployee };