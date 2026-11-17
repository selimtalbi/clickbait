const router = require('express').Router();
const ctrl = require('../modules/campagnes/campagnes.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js

router.post('/', ctrl.create); // US22
router.get('/', ctrl.list); // US23
router.get('/:id/lancement', ctrl.apercuLancement); // US24 : nombre de destinataires
router.post('/:id/lancer', ctrl.lancer); // US24
router.get('/:id/statistiques', ctrl.statistiques);
router.get('/:id/clics', ctrl.clics);

module.exports = router;
