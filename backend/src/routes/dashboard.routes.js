// backend/src/routes/dashboard.routes.js
const router = require('express').Router();
const ctrl = require('../modules/dashboard/dashboard.controller');

router.get('/', ctrl.get);

module.exports = router;

// Dans backend/src/routes/index.js, monter comme les autres routes manager, par exemple :
//   router.use('/dashboard', auth, requireRole('MANAGER'), require('./dashboard.routes'));
// (copier exactement les imports/middlewares utilisés pour /rapports ou /campagnes)
