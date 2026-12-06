const router = require('express').Router();
const ctrl = require('../modules/ouverture/ouverture.controller');

// US32 : route PUBLIQUE volontairement, car le client mail charge le pixel sans connexion.
router.get('/.gif', ctrl.pixel); // même réponse neutre pour un code vide
router.get('/:code.gif', ctrl.pixel);

module.exports = router;
