const router = require('express').Router();
const ctrl = require('../modules/departments/departments.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js
router.get('/', ctrl.list);
router.post('/', ctrl.create);

module.exports = router;