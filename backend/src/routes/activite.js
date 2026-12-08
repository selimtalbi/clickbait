const router = require('express').Router();
const ctrl = require('../modules/activite/activite.controller');

router.get('/', ctrl.supervision);

module.exports = router;
