const router = require('express').Router();
const ctrl = require('../modules/campagnes/campagnes.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js

router.post('/', ctrl.create); // US22
router.get('/', ctrl.list); // US23
router.get('/evolution', ctrl.evolution); // US34 route before /:id
router.post('/:id/terminer', ctrl.terminer); // US34 manual close
router.get('/:id', ctrl.get); // US26 : pré-remplit le formulaire de modification
router.patch('/:id', ctrl.update); // US26 : modifier une campagne non lancée
router.delete('/:id', ctrl.remove); // US27 : suppression confirmée d'une campagne
router.post('/:id/programmer', ctrl.programmer); // US28 : programmer un envoi
router.delete('/:id/programmer', ctrl.annulerProgrammation); // US28 : annuler une programmation
router.get('/:id/lancement', ctrl.apercuLancement); // US24 : nombre de destinataires
router.post('/:id/lancer', ctrl.lancer); // US24
router.get('/:id/statistiques', ctrl.statistiques);
router.get('/:id/clics', ctrl.clics);
router.get('/:id/departements', ctrl.departementsVulnerables); // US33

module.exports = router;