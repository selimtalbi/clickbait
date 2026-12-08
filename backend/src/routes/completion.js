const router = require('express').Router();
const ctrl = require('../modules/completion/completion.controller');

// Monté dans routes/index.js avec auth + requireRole('MANAGER').
router.get('/', ctrl.resume); // US43 : ?departementId= optionnel
router.get('/cours/:id/non-termines', ctrl.nonTermines); // US43 : employés n'ayant pas terminé

module.exports = router;
