const express = require('express');
const cors = require('cors');
const prisma = require('./lib/prisma');
const erreurs = require('./middleware/erreurs');

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/health/db', async (req, res) => {
  res.json({ status: 'ok', utilisateurs: await prisma.utilisateur.count() });
});

// Authenticated API
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/entreprises', require('./modules/entreprises/entreprises.routes'));
app.use('/api/managers', require('./modules/managers/managers.routes'));
app.use('/api/departements', require('./modules/departements/departements.routes'));
app.use('/api/employes', require('./modules/employes/employes.routes'));
app.use('/api/modeles', require('./modules/modeles/modeles.routes'));
app.use('/api/campagnes', require('./modules/campagnes/campagnes.routes'));
app.use('/api/cours', require('./modules/cours/cours.routes'));
app.use('/api/quiz', require('./modules/quiz/quiz.routes'));
app.use('/api/logs', require('./modules/logs/logs.routes'));
app.use('/api/stats', require('./modules/stats/stats.routes'));

// Public tracking links (no login): /t/:lienUnique and /o/:lienUnique.png
app.use('/', require('./modules/suivi/suivi.routes'));

app.use(erreurs);

module.exports = app;
