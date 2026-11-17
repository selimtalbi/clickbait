const router = require('express').Router();
const ctrl = require('../modules/verification/verification.controller');

// US25 : route PUBLIQUE, volontairement sans `auth` ni `requireRole`.
// L'employé n'est pas connecté quand il clique depuis son email.
router.get('/:code', ctrl.clic);

module.exports = router;