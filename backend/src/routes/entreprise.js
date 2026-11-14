const router = require('express').Router();
const ctrl = require('../modules/companies/companies.controller');
const auth = require('../middleware/auth');
const role = require('../middleware/role');

router.post('/', auth, role('ADMIN'), ctrl.create);
router.get('/', auth, role('ADMIN'), ctrl.list);

module.exports = router;