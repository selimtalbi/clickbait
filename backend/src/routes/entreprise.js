const router = require('express').Router();
const ctrl = require('../modules/companies/companies.controller');
const auth = require('../middleware/auth');
const role = require('../middleware/role');

router.post('/', auth, role('ADMIN'), ctrl.create);

module.exports = router;