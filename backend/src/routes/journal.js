const router = require('express').Router();
const ctrl = require('../modules/journal/journal.controller');

router.get('/', ctrl.list);

module.exports = router;