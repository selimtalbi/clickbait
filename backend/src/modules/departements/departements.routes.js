const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('MANAGER'));

router.get('/', nonImplemente('US11'));
router.post('/', nonImplemente('US11'));
router.patch('/:id', nonImplemente('US12'));
router.delete('/:id', nonImplemente('US13'));
router.post('/:id/employes', nonImplemente('US14')); // assign employees to a department

module.exports = router;
