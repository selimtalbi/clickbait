const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

// Nombre d'employés = rôle EMPLOYE et compte actif (même règle que US05)
const select = {
  id: true,
  nom: true,
  _count: { select: { utilisateurs: { where: { role: 'EMPLOYE', actif: true } } } },
};
const format = ({ _count, ...dep }) => ({ ...dep, nombreEmployes: _count.utilisateurs });

async function listDepartments(entrepriseId) {
  const rows = await prisma.departement.findMany({ where: { entrepriseId }, orderBy: { nom: 'asc' }, select });
  return rows.map(format);
}

async function createDepartment(entrepriseId, nom) {
  const name = (typeof nom === 'string' ? nom : '').trim().replace(/\s+/g, ' ');
  if (!name) throw new HttpError(400, 'Le nom du département est obligatoire.');
  if (name.length > 100) throw new HttpError(400, 'Le nom est trop long (100 caractères maximum).');

  // Unique dans l'entreprise, sans tenir compte des majuscules ("RH" = "rh")
  const existing = await prisma.departement.findFirst({
    where: { entrepriseId, nom: { equals: name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) throw new HttpError(409, 'Ce département existe déjà dans votre entreprise.');

  try {
    return format(await prisma.departement.create({ data: { entrepriseId, nom: name }, select }));
  } catch (err) {
    if (err.code === 'P2002') throw new HttpError(409, 'Ce département existe déjà dans votre entreprise.');
    throw err;
  }
}

module.exports = { listDepartments, createDepartment };