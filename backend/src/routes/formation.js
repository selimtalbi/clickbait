const router = require('express').Router();
const ctrl = require('../modules/formation/formation.controller');

// Monté dans routes/index.js avec auth + requireRole('EMPLOYE').

// US35
router.get('/cours', ctrl.listerCours);
router.get('/cours/:id', ctrl.obtenirCours);

// US37
router.get('/cours/:id/quiz', ctrl.obtenirQuiz);
router.post('/cours/:id/quiz/tentatives', ctrl.soumettreQuiz);

// US38
router.get('/tentatives/:id', ctrl.obtenirTentative);
router.get('/tentatives', ctrl.mesTentatives);

module.exports = router;