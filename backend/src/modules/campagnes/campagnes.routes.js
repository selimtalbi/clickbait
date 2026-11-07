const router = require('express').Router();
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/role');
const nonImplemente = require('../../utils/nonImplemente');

// TODO: replace each nonImplemente(...) by a controller function (copy the pattern of modules/auth).
router.use(auth, requireRole('MANAGER'));

router.get('/', nonImplemente('US23'));
router.post('/', nonImplemente('US22'));               // creates the campaign + one Envoi per targeted employee
router.patch('/:id', nonImplemente('US26'));
router.delete('/:id', nonImplemente('US27'));
router.post('/:id/lancer', nonImplemente('US24'));     // sends the emails (utils/mailer.js)
router.post('/:id/programmer', nonImplemente('US28'));
router.get('/:id/resultats', nonImplemente('US29, US30, US31, US32, US33'));

module.exports = router;
