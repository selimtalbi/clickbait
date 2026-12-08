const router = require('express').Router();
const auth = require('../middleware/auth');
const requireRole = require('../middleware/role');

router.get('/health', (req, res) => res.json({ status: 'ok' }));
router.use('/auth', require('./auth'));
router.use('/entreprises', require('./entreprise'));
router.use('/modeles', auth, requireRole('MANAGER'), require('./modeles'));
router.use('/formation', auth, requireRole('EMPLOYE'), require('./formation'));
router.use('/departements', auth, requireRole('MANAGER'), require('./departements'));
router.use('/campagnes', auth, requireRole('MANAGER'), require('./campagnes'));
router.use('/verification', require('./verification')); // US25 : route publique
router.use('/ouverture', require('./ouverture')); // US32 : publique, le client mail charge le pixel sans connexion
router.use('/employes', auth, requireRole('MANAGER'), require('./employes'));
router.use('/rapports', auth, requireRole('MANAGER'), require('./rapports'));
router.use('/admin/logs', auth, requireRole('ADMIN'), require('./journal'));
router.use('/admin/stats', auth, requireRole('ADMIN'), require('./stats'));
router.use('/admin/activite', auth, requireRole('ADMIN'), require('./activite'));
router.use('/managers', auth, requireRole('MANAGER'), require('./managers'));
router.use('/dashboard', auth, requireRole('MANAGER'), require('./dashboard.routes'));
router.use('/suivi', auth, requireRole('EMPLOYE'), require('./suivi')); // US41, US42
router.use('/completion', auth, requireRole('MANAGER'), require('./completion')); // US43


module.exports = router;
