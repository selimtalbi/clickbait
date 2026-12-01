const prisma = require('../../lib/prisma');

const TAILLE = 20;

exports.lister = async (page) => {
  const p = Math.max(1, parseInt(page, 10) || 1);
  const [total, logs] = await Promise.all([
    prisma.log.count(),
    prisma.log.findMany({
      orderBy: { date: 'desc' },
      skip: (p - 1) * TAILLE,
      take: TAILLE,
      include: { utilisateur: { select: { email: true, role: true } } },
    }),
  ]);
  return {
    data: logs.map((l) => ({
      id: l.id,
      date: l.date,
      action: l.action,
      email: l.utilisateur?.email ?? null,
      role: l.utilisateur?.role ?? null,
    })),
    page: p,
    totalPages: Math.max(1, Math.ceil(total / TAILLE)),
    total,
  };
};