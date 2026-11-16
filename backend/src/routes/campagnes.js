const router = require('express').Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const ctrl = require('../modules/campagnes/campagnes.controller');

router.use(auth, role('MANAGER')); // ADAPT: match how entreprise.js uses them
router.get('/:id/statistiques', ctrl.statistiques);
router.get('/:id/clics', ctrl.clics);

module.exports = router;