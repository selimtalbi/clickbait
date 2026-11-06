const router = require('express').Router();
const nonImplemente = require('../../utils/nonImplemente');

// PUBLIC routes (the employee opens them from the email, no login).
// Never collect credentials here (US25).
router.get('/t/:lienUnique', nonImplemente('US25'));     // record the click, redirect to the awareness page
router.get('/o/:lienUnique.png', nonImplemente('US32')); // tracking pixel (open rate), V2

module.exports = router;
