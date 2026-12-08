const router = require('express').Router();
const jwt = require('../utils/jwt');
const prisma = require('../lib/prisma');
const bcrypt = require('bcryptjs');
const authMiddleware = require('../middleware/auth');
const { journaliser } = require('../utils/journal');
const profil = require('../modules/profil/profil.service');
const requireRole = require('../middleware/role');

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }
    const user = await prisma.utilisateur.findUnique({ where: { email } });
    if (!user || !user.actif || !(await bcrypt.compare(password, user.motDePasse))) {
      await journaliser(user?.id ?? null, 'CONNEXION_ECHEC');
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    if (user.entrepriseId) {
      const entreprise = await prisma.entreprise.findUnique({
        where: { id: user.entrepriseId },
        select: { statut: true },
      });
      if (entreprise?.statut === 'SUSPENDUE') {
        await journaliser(user.id, 'CONNEXION_ECHEC');
        return res.status(403).json({ message: 'Compte entreprise suspendu' });
      }
    }
    const token = jwt.generate_token({
      id: user.id, email: user.email, role: user.role, entrepriseId: user.entrepriseId,
    });
    await journaliser(user.id, 'CONNEXION');
    res.json({ role: user.role, token: token });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    res.status(500).json({ message: 'server error' });
  }
});
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    res.json(await profil.obtenirProfil(req.user.id)); // inclut le département (US03)
  } catch (err) { next(err); }
});
// US03 : modifier nom, prénom et email (employé ou manager ; l'admin n'a pas de page profil).
router.put('/profil', authMiddleware, requireRole('EMPLOYE', 'MANAGER'), async (req, res, next) => {
  try {
    const maj = await profil.modifierProfil(req.user.id, req.body);
    await journaliser(req.user.id, 'PROFIL_MODIFIE');
    res.json(maj);
  } catch (err) { next(err); }
});
router.put('/mot-de-passe', authMiddleware, async (req, res) => {
  try {
    const { ancienMotDePasse, nouveauMotDePasse, confirmation } = req.body;

    if (
      typeof ancienMotDePasse !== 'string' ||
      typeof nouveauMotDePasse !== 'string' ||
      typeof confirmation !== 'string'
    ) {
      return res.status(400).json({ message: 'Champs requis manquants' });
    }
    if (nouveauMotDePasse.length < 8 || !/[A-Z]/.test(nouveauMotDePasse) || !/\d/.test(nouveauMotDePasse)) {
      return res.status(400).json({
        message: 'Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre',
      });
    }
    if (nouveauMotDePasse !== confirmation) {
      return res.status(400).json({ message: 'La confirmation est différente' });
    }

    const user = await prisma.utilisateur.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });

    if (!(await bcrypt.compare(ancienMotDePasse, user.motDePasse))) {
      return res.status(400).json({ message: 'Ancien mot de passe incorrect' });
    }
    if (await bcrypt.compare(nouveauMotDePasse, user.motDePasse)) {
      return res.status(400).json({ message: "Le nouveau mot de passe doit être différent de l'ancien" });
    }

    await prisma.utilisateur.update({
      where: { id: user.id },
      data: {
        motDePasse: await bcrypt.hash(nouveauMotDePasse, 12),
        mdpTemporaire: false, // the password is no longer a temporary one
      },
    });

    res.json({ message: 'Mot de passe modifié avec succès' });
  } catch (error) {
    console.error('CHANGE PASSWORD ERROR:', error.message); // never log req.body
    res.status(500).json({ message: 'Erreur serveur' });
  }
});
module.exports = router;