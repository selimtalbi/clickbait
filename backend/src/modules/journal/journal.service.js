const prisma = require('../../lib/prisma');
const HttpError = require('../../utils/httpError');

const TAILLE = 20;
const CONNEXIONS = ['CONNEXION', 'CONNEXION_ECHEC'];

// 'YYYY-MM-DD' => début ou fin de journée (UTC) ; null si invalide
function parseDate(valeur, finDeJournee) {
  if (typeof valeur !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return null;
  const d = new Date(valeur + (finDeJournee ? 'T23:59:59.999Z' : 'T00:00:00.000Z'));
  return Number.isNaN(d.getTime()) ? null : d;
}

const texte = (v) => (typeof v === 'string' ? v.trim() : '');

exports.lister = async ({ page, q, dateDebut, dateFin, type, utilisateur } = {}) => {
  const p = Math.max(1, parseInt(page, 10) || 1);
  const et = [];

  // US50 : plage de dates (début et/ou fin)
  const debut = dateDebut ? parseDate(dateDebut, false) : null;
  const fin = dateFin ? parseDate(dateFin, true) : null;
  if ((dateDebut && !debut) || (dateFin && !fin)) throw new HttpError(400, 'Date invalide.');
  if (debut && fin && debut > fin) throw new HttpError(400, 'La date de début doit précéder la date de fin.');
  if (debut || fin) et.push({ date: { ...(debut && { gte: debut }), ...(fin && { lte: fin }) } });

  // US50 : mot-clé insensible à la casse sur l'action ou l'email.
  // « campagne lancée » est aussi compris comme CAMPAGNE_LANCEE (sans accents, espaces => _).
  const mot = texte(q);
  if (mot) {
    const code = mot.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_');
    const ou = [
      { action: { contains: mot, mode: 'insensitive' } },
      { utilisateur: { is: { email: { contains: mot, mode: 'insensitive' } } } },
    ];
    if (code !== mot) ou.push({ action: { contains: code, mode: 'insensitive' } });
    et.push({ OR: ou });
  }

  // US51 : vue « connexions » + filtre par utilisateur
  if (type === 'connexions') et.push({ action: { in: CONNEXIONS } });
  const mail = texte(utilisateur);
  if (mail) et.push({ utilisateur: { is: { email: { contains: mail, mode: 'insensitive' } } } });

  const where = et.length ? { AND: et } : {};

  const [total, logs] = await Promise.all([
    prisma.log.count({ where }),
    prisma.log.findMany({
      where,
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