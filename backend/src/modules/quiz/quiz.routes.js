const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('EMPLOYE'));

router.get('/:id', nonImplemente('US37'));
router.post('/:id/tentatives', nonImplemente('US37, US38'));
router.get('/:id/tentatives', nonImplemente('US39'));

module.exports = router;
