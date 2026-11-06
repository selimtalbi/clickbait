const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('EMPLOYE'));

router.get('/', nonImplemente('US35'));
router.get('/:id', nonImplemente('US35'));

module.exports = router;
