const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.get('/manager', auth, requireRole('MANAGER'), nonImplemente('US44'));
router.get('/admin', auth, requireRole('ADMIN'), nonImplemente('US46'));

module.exports = router;
