const prisma = require('../../lib/prisma');

// Employés actifs de l'entreprise du manager, avec leur département actuel.
// (US16 ajoutera pagination et recherche sur cette même route.)
async function listEmployees(entrepriseId) {
  const rows = await prisma.utilisateur.findMany({
    where: { entrepriseId, role: 'EMPLOYE', actif: true },
    orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
    take: 500,
    select: { id: true, prenom: true, nom: true, email: true, departementId: true, departement: { select: { nom: true } } },
  });
  return rows.map(({ departement, ...e }) => ({ ...e, departementNom: departement?.nom ?? null }));
}

module.exports = { listEmployees };