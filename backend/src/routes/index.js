const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth'));

// US21 : modèles d'email (MANAGER uniquement). Sans token -> 401, autre rôle -> 403.
router.use('/modeles', auth, requireRole('MANAGER'), require('./modeles'));

module.exports = router;