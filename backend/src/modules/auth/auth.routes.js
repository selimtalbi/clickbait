const router = require('express').Router();
const auth = require('../../middleware/auth');
const c = require('./auth.controller');

router.post('/login', c.login);                           // US01
router.post('/logout', auth, c.logout);                   // US01
router.patch('/mot-de-passe', auth, c.changerMotDePasse); // US02

module.exports = router;
