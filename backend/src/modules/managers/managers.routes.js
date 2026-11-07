const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('MANAGER'));

router.post('/', nonImplemente('US09'));
router.delete('/:id', nonImplemente('US10'));

module.exports = router;
