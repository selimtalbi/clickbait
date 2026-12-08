const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// Fonctionne que lib/prisma.js exporte `module.exports = prisma` ou `{ prisma }`
const prismaModule = require('../../lib/prisma');
const prisma = prismaModule.prisma || prismaModule;
const PAGE_SIZE = 10;

class ValidationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

async function createCompany({ nom, secteur, emailManager, prenomManager, nomManager }) {
  // 1. Nettoyer et valider
  const nomEntreprise = (nom || '').trim();
  const secteurNet = (secteur || '').trim();
  const email = (emailManager || '').trim().toLowerCase();

  if (!nomEntreprise) {
    throw new ValidationError(400, "Le nom de l'entreprise est obligatoire.");
  }
  if (nomEntreprise.length > 150) {
    throw new ValidationError(400, 'Le nom est trop long (150 caractères maximum).');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new ValidationError(400, "L'email du premier manager est invalide.");
  }

  // 2. Mot de passe temporaire et son empreinte (jamais stocké en clair)
  const motDePasseTemporaire = crypto.randomBytes(9).toString('base64url');
  const motDePasse = await bcrypt.hash(motDePasseTemporaire, 10);

  // 3. Entreprise + manager créés ensemble : tout ou rien
  try {
    const entreprise = await prisma.entreprise.create({
      data: {
        nom: nomEntreprise,
        secteur: secteurNet || null,
        utilisateurs: {
          create: {
            prenom: (prenomManager || '').trim() || 'Manager',
            nom: (nomManager || '').trim() || nomEntreprise,
            email,
            motDePasse,
            role: 'MANAGER',
            mdpTemporaire: true,
          },
        },
      },
      select: { id: true, nom: true, secteur: true, statut: true, dateCreation: true },
    });

    // 4. Le mot de passe lisible n'est renvoyé qu'ici, une seule fois
    return { entreprise, emailManager: email, motDePasseTemporaire };
  } catch (err) {
    // P2002 = violation d'unicité (nom d'entreprise ou email)
    if (err.code === 'P2002') {
      const cible = Array.isArray(err.meta?.target)
        ? err.meta.target
        : [String(err.meta?.target ?? '')];
      if (cible.some((c) => c.includes('email'))) {
        throw new ValidationError(409, 'Cet email est déjà utilisé.');
      }
      throw new ValidationError(409, "Ce nom d'entreprise existe déjà.");
    }
    throw err;
  }
}

async function listCompanies({ page }) {
  const skip = (page - 1) * PAGE_SIZE;

  const [total, companies] = await prisma.$transaction([
    prisma.entreprise.count(),
    prisma.entreprise.findMany({
      orderBy: [{ dateCreation: 'desc' }, { id: 'desc' }],
      skip,
      take: PAGE_SIZE,
      select: {
        id: true,
        nom: true,
        secteur: true,
        statut: true,
        dateCreation: true,
        _count: {
          select: { utilisateurs: { where: { role: 'EMPLOYE', actif: true } } },
        },
      },
    }),
  ]);

  return {
    data: companies.map(({ _count, ...company }) => ({
      ...company,
      nombreEmployes: _count.utilisateurs,
    })),
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    total,
  };
}

const SELECT_ENTREPRISE = { id: true, nom: true, secteur: true, statut: true, dateCreation: true };

async function getCompany(id) {
  const entreprise = await prisma.entreprise.findUnique({ where: { id }, select: SELECT_ENTREPRISE });
  if (!entreprise) throw new ValidationError(404, 'Entreprise introuvable.');
  return entreprise;
}

async function updateCompany(id, { nom, secteur }) {
  const nomNet = (nom || '').trim();
  const secteurNet = (secteur || '').trim();

  if (!nomNet) throw new ValidationError(400, "Le nom de l'entreprise est obligatoire.");
  if (nomNet.length > 150) throw new ValidationError(400, 'Le nom est trop long (150 caractères maximum).');

  try {
    return await prisma.entreprise.update({
      where: { id },
      data: { nom: nomNet, secteur: secteurNet || null },
      select: SELECT_ENTREPRISE,
    });
  } catch (err) {
    if (err.code === 'P2002') throw new ValidationError(409, "Ce nom d'entreprise existe déjà.");
    if (err.code === 'P2025') throw new ValidationError(404, 'Entreprise introuvable.');
    throw err;
  }
}

async function setCompanyStatus(id, statut) {
  if (!['ACTIVE', 'SUSPENDUE'].includes(statut)) {
    throw new ValidationError(400, 'Statut invalide.');
  }
  try {
    return await prisma.entreprise.update({ where: { id }, data: { statut }, select: SELECT_ENTREPRISE });
  } catch (err) {
    if (err.code === 'P2025') throw new ValidationError(404, 'Entreprise introuvable.');
    throw err;
  }
}

async function deleteCompany(id, confirmationNom) {
  // 1. Retrieve the company
  const entreprise = await prisma.entreprise.findUnique({
    where: { id },
    select: { id: true, nom: true },
  });

  if (!entreprise) {
    throw new ValidationError(404, 'Entreprise introuvable.');
  }

  // 2. Require explicit confirmation using the exact company name
  if (
    typeof confirmationNom !== 'string' ||
    confirmationNom.trim() !== entreprise.nom
  ) {
    throw new ValidationError(
      400,
      "Le nom saisi ne correspond pas au nom de l'entreprise."
    );
  }

  // 3. Permanently delete the company
  try {
    await prisma.entreprise.delete({
      where: { id },
    });

    return entreprise;
  } catch (err) {
    if (err.code === 'P2025') {
      throw new ValidationError(404, 'Entreprise introuvable.');
    }

    throw err;
  }
}
module.exports = {
  createCompany,
  listCompanies,
  getCompany,
  updateCompany,
  setCompanyStatus,
  deleteCompany,
  ValidationError
};