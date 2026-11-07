const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');
const c = require('./entreprises.controller');

router.use(auth, requireRole('ADMIN'));

router.get('/', c.lister);                         // US05
router.post('/', c.creer);                         // US04
router.patch('/:id', c.modifier);                  // US06
router.post('/:id/desactiver', nonImplemente('US07'));
router.post('/:id/reactiver', nonImplemente('US07'));
router.delete('/:id', nonImplemente('US08'));

module.exports = router;
