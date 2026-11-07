const router = require('express').Router();
const jwt = require('../utils/jwt');
const prisma = require('../lib/prisma');
const bcrypt = require('bcryptjs');

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }
    const user = await prisma.utilisateur.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.motDePasse))){
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.generate_token({
      id: user.id, email: user.email, role: user.role, entrepriseId: user.entrepriseId,
    });
    res.json({ role: user.role, token: token });
  } catch (error) {
    console.error('LOGIN ERROR:', error);
    res.status(500).json({ message: 'server error' });
  }
});

module.exports = router;