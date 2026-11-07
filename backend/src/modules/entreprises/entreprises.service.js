const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');
const { hashMdp, genererMdpTemporaire } = require('../../utils/motDePasse');

const PAR_PAGE = 10;
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// US05: paginated list (10 per page) with the number of employees
async function lister(pageDemandee) {
  const page = Math.max(parseInt(pageDemandee, 10) || 1, 1);
  const [total, lignes] = await Promise.all([
    prisma.entreprise.count(),
    prisma.entreprise.findMany({
      orderBy: { dateCreation: 'desc' },
      skip: (page - 1) * PAR_PAGE,
      take: PAR_PAGE,
      select: {
        id: true, nom: true, secteur: true, statut: true, dateCreation: true,
        _count: { select: { utilisateurs: { where: { role: 'EMPLOYE', actif: true } } } },
      },
    }),
  ]);
  const items = lignes.map(({ _count, ...e }) => ({ ...e, nbEmployes: _count.utilisateurs }));
  return { page, parPage: PAR_PAGE, total, items };
}

// US04: creates the company AND its first manager, returns the temporary password once
async function creer({ nom, secteur, emailManager, nomManager, prenomManager }) {
  if (!nom || !nom.trim()) throw new HttpError(400, "Le nom de l'entreprise est obligatoire");
  if (!emailManager || !EMAIL_OK.test(emailManager)) throw new HttpError(400, 'Email du manager invalide');

  const email = emailManager.trim().toLowerCase();
  if (await prisma.entreprise.findUnique({ where: { nom: nom.trim() } })) {
    throw new HttpError(409, "Ce nom d'entreprise existe déjà");
  }
  if (await prisma.utilisateur.findUnique({ where: { email } })) {
    throw new HttpError(409, 'Cet email est déjà utilisé');
  }

  const motDePasseTemporaire = genererMdpTemporaire();
  const entreprise = await prisma.entreprise.create({
    data: {
      nom: nom.trim(),
      secteur: secteur || null,
      utilisateurs: {
        create: {
          email,
          nom: nomManager || nom.trim(),
          prenom: prenomManager || 'Manager',
          role: 'MANAGER',
          motDePasse: await hashMdp(motDePasseTemporaire),
          mdpTemporaire: true,
        },
      },
    },
    select: { id: true, nom: true, secteur: true, statut: true, dateCreation: true },
  });

  return { entreprise, manager: { email, motDePasseTemporaire } };
}

// US06: edit name and sector
async function modifier(id, { nom, secteur }) {
  if (!nom || !nom.trim()) throw new HttpError(400, "Le nom de l'entreprise est obligatoire");
  const autre = await prisma.entreprise.findUnique({ where: { nom: nom.trim() } });
  if (autre && autre.id !== id) throw new HttpError(409, "Ce nom d'entreprise existe déjà");

  return prisma.entreprise.update({
    where: { id },
    data: { nom: nom.trim(), secteur: secteur || null },
    select: { id: true, nom: true, secteur: true, statut: true, dateCreation: true },
  });
}

module.exports = { lister, creer, modifier };
