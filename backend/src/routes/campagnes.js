const router = require('express').Router();
const ctrl = require('../modules/campagnes/campagnes.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js
router.post('/', ctrl.create); // US22

module.exports = router;