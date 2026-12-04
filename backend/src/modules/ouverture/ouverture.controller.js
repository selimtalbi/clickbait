const prisma = require('../../lib/prisma');

// GIF transparent 1×1. Cette route ne révèle jamais la validité du jeton.
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

exports.pixel = async (req, res) => {
  try {
    await prisma.envoi.updateMany({
      where: {
        lienUnique: req.params.code,
        ouvert: false,
        dateEnvoi: { not: null },
      },
      data: { ouvert: true },
    });
  } catch (err) {
    // Un client mail ne doit jamais voir une image cassée, même si la base est indisponible.
    console.error('Pixel d’ouverture:', err);
  }

  res
    .status(200)
    .set('Content-Type', 'image/gif')
    .set('Cache-Control', 'no-store, no-cache, must-revalidate')
    .send(GIF);
};
