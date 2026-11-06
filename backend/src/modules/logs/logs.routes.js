const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('ADMIN'));

router.get('/', nonImplemente('US49, US50')); // ?debut= &fin= &q= &page=
router.get('/connexions', nonImplemente('US51'));

module.exports = router;
