require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { demarrerPlanificateur } = require('./modules/campagnes/planificateur');

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.use('/api', require('./routes'));
app.use(require('./middleware/erreurs'));
app.listen(3000, () => {
  console.log('Backend running on port 3000');
  demarrerPlanificateur();
});
