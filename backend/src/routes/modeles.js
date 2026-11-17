const router = require('express').Router();
const prisma = require('../lib/prisma');

// US21 : liste des modèles d'email prédéfinis (lecture seule).
// Les modèles sont communs à toutes les entreprises (la table n'a pas d'entrepriseId),
// donc pas de filtre par entreprise ici.
router.get('/', async (req, res) => {
  try {
    const modeles = await prisma.modeleEmail.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, nom: true, objet: true, expediteur: true, corps: true },
    });
    res.json(modeles);
  } catch (e) {
    console.error('MODELES ERROR:', e);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

module.exports = router;
