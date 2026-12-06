const router = require('express').Router();
const ctrl = require('../modules/departments/departments.controller');

// auth + rôle MANAGER sont appliqués dans routes/index.js
router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.patch('/:id/employes', ctrl.assign); // US14
router.patch('/:id', ctrl.update);          // US12
router.delete('/:id', ctrl.remove);         // US13


module.exports = router;