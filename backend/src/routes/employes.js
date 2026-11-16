const router = require('express').Router();
const ctrl = require('../modules/employees/employees.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js
router.get('/tous', ctrl.all);   // liste complète (page d'affectation, US14)
router.get('/', ctrl.list);       // US16 : paginée par 10, ?page= &q= &departementId=
router.post('/', ctrl.create);    // US15

module.exports = router;