const router = require('express').Router();
const ctrl = require('../modules/rapports/rapports.controller');

router.get('/pdf', ctrl.pdf);

module.exports = router;
