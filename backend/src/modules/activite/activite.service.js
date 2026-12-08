const prisma = require('../../lib/prisma');

async function supervision() {
  const [entreprises, dernieres, enCoursParEntreprise, campagnes] = await Promise.all([
    prisma.entreprise.findMany({
      select: { id: true, nom: true, statut: true },
      orderBy: { nom: 'asc' },
    }),
    // Dernière activité d'une entreprise = dernier log de l'un de ses utilisateurs
    prisma.$queryRaw`
      SELECT u."entrepriseId" AS "entrepriseId", MAX(l."date") AS "derniere"
      FROM logs l
      JOIN utilisateurs u ON u.id = l."utilisateurId"
      WHERE u."entrepriseId" IS NOT NULL
      GROUP BY u."entrepriseId"`,
    prisma.campagne.groupBy({
      by: ['entrepriseId'],
      where: { statut: 'EN_COURS' },
      _count: { _all: true },
    }),
    prisma.campagne.findMany({
      where: { statut: 'EN_COURS' },
      orderBy: [{ dateLancement: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        nom: true,
        statut: true,
        dateLancement: true,
        entrepriseId: true,
        entreprise: { select: { nom: true } },
      },
    }),
  ]);

  const derniere = new Map(dernieres.map((l) => [l.entrepriseId, l.derniere]));
  const enCours = new Map(enCoursParEntreprise.map((c) => [c.entrepriseId, c._count._all]));

  return {
    entreprises: entreprises.map((e) => ({
      id: e.id,
      nom: e.nom,
      statut: e.statut,
      derniereActivite: derniere.get(e.id) ?? null,
      campagnesEnCours: enCours.get(e.id) ?? 0,
    })),
    campagnesEnCours: campagnes.map((c) => ({
      id: c.id,
      nom: c.nom,
      statut: c.statut,
      dateLancement: c.dateLancement,
      entrepriseId: c.entrepriseId,
      entrepriseNom: c.entreprise.nom,
    })),
  };
}

module.exports = { supervision };
