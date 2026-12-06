const router = require('express').Router();
const ctrl = require('../modules/stats/stats.controller');

router.get('/', ctrl.globales);

module.exports = router;