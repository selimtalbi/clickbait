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

// US14 : affecte plusieurs employés à un département.
// Un employé n'a qu'UNE colonne departementId : l'écraser = le retirer de l'ancien (critères 2 et 4).
async function assignEmployees(entrepriseId, departementId, employeIds) {
  if (!Number.isInteger(departementId)) throw new HttpError(400, 'Département invalide.');
  const ids = [...new Set(Array.isArray(employeIds) ? employeIds : [])];
  if (ids.length === 0 || !ids.every(Number.isInteger)) throw new HttpError(400, 'Sélectionnez au moins un employé.');
  if (ids.length > 500) throw new HttpError(400, 'Trop d\'employés sélectionnés (500 maximum).');

  const dep = await prisma.departement.findFirst({ where: { id: departementId, entrepriseId }, select: { id: true } });
  if (!dep) throw new HttpError(404, 'Département introuvable.');

  await prisma.$transaction(async (tx) => {
    // Tous les employés doivent appartenir à l'entreprise du manager, sinon on n'en touche aucun
    const found = await tx.utilisateur.count({ where: { id: { in: ids }, entrepriseId, role: 'EMPLOYE', actif: true } });
    if (found !== ids.length) throw new HttpError(404, 'Un ou plusieurs employés sont introuvables.');
    await tx.utilisateur.updateMany({ where: { id: { in: ids }, entrepriseId }, data: { departementId } });
  });

  // Critère 3 : on renvoie TOUS les compteurs à jour (nouveau ET anciens départements)
  return { affectes: ids.length, departements: await listDepartments(entrepriseId) };
}

async function updateDepartment(entrepriseId, id, nom) {
  if (!Number.isInteger(id)) throw new HttpError(400, 'Département invalide.');
  const name = (typeof nom === 'string' ? nom : '').trim().replace(/\s+/g, ' ');
  if (!name) throw new HttpError(400, 'Le nom du département est obligatoire.');
  if (name.length > 100) throw new HttpError(400, 'Le nom est trop long (100 caractères maximum).');

  const dep = await prisma.departement.findFirst({ where: { id, entrepriseId }, select: { id: true } });
  if (!dep) throw new HttpError(404, 'Département introuvable.');

  const doublon = await prisma.departement.findFirst({
    where: { entrepriseId, id: { not: id }, nom: { equals: name, mode: 'insensitive' } },
    select: { id: true },
  });
  if (doublon) throw new HttpError(409, 'Ce département existe déjà dans votre entreprise.');

  try {
    return format(await prisma.departement.update({ where: { id }, data: { nom: name }, select }));
  } catch (err) {
    if (err.code === 'P2002') throw new HttpError(409, 'Ce département existe déjà dans votre entreprise.');
    throw err;
  }
}

// US13 : supprime un département, refusé si des employés y sont affectés
async function deleteDepartment(entrepriseId, id) {
  if (!Number.isInteger(id)) throw new HttpError(400, 'Département invalide.');
  const dep = await prisma.departement.findFirst({ where: { id, entrepriseId }, select: { id: true, nom: true } });
  if (!dep) throw new HttpError(404, 'Département introuvable.');

  // Même règle que le compteur affiché : employés actifs uniquement
  const nb = await prisma.utilisateur.count({ where: { departementId: id, entrepriseId, role: 'EMPLOYE', actif: true } });
  if (nb > 0) {
    throw new HttpError(409, `Impossible de supprimer « ${dep.nom} » : ${nb} employé${nb > 1 ? 's' : ''} y ${nb > 1 ? 'sont affectés' : 'est affecté'}. Réaffectez-les d'abord.`);
  }

  await prisma.departement.delete({ where: { id } });
  return { id: dep.id, nom: dep.nom };
}

module.exports = { listDepartments, createDepartment, assignEmployees, updateDepartment, deleteDepartment };