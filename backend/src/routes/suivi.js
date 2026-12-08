const router = require('express').Router();
const ctrl = require('../modules/suivi/suivi.controller');

// Monté dans routes/index.js avec auth + requireRole('EMPLOYE').
router.get('/simulations', ctrl.simulations); // US41
router.get('/risque', ctrl.risque); // US42

module.exports = router;
