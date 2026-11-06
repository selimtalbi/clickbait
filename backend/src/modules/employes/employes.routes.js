const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('MANAGER'));

router.get('/', nonImplemente('US16, US19, US20')); // list + ?q= search + ?departementId= filter + ?page=
router.post('/', nonImplemente('US15'));
router.patch('/:id', nonImplemente('US17'));
router.delete('/:id', nonImplemente('US18'));       // soft delete: set actif=false

module.exports = router;
