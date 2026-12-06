const router = require('express').Router();
const ctrl = require('../modules/managers/managers.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js
router.get('/', ctrl.list);
router.post('/', ctrl.create);       // US09
router.delete('/:id', ctrl.remove);  // US10

module.exports = router;