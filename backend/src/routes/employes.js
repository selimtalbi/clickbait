const router = require('express').Router();
const ctrl = require('../modules/employees/employees.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js
router.get('/', ctrl.list);

module.exports = router;