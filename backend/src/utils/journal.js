const prisma = require('../lib/prisma');

// Writes one line in the audit log (US49). Never breaks the request if logging fails.
async function journaliser(utilisateurId, action) {
  try {
    await prisma.log.create({ data: { utilisateurId: utilisateurId ?? null, action } });
  } catch (e) {
    console.error('Journal: écriture impossible', e.message);
  }
}
module.exports = { journaliser };
