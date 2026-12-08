const router = require('express').Router();
const ctrl = require('../modules/companies/companies.controller');
const auth = require('../middleware/auth');
const role = require('../middleware/role');

router.post('/', auth, role('ADMIN'), ctrl.create);
router.get('/', auth, role('ADMIN'), ctrl.list);
router.get('/:id', auth, role('ADMIN'), ctrl.get);
router.put('/:id', auth, role('ADMIN'), ctrl.update);
router.patch('/:id/statut', auth, role('ADMIN'), ctrl.changeStatus);
router.delete('/:id', auth, role('ADMIN'), ctrl.delete);
module.exports = router;