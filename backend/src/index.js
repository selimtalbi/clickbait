const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.post('/api/auth/login', (req, res) => res.json({ status: 'ok' }));

app.listen(3000, () => console.log('Backend running on port 3000'));