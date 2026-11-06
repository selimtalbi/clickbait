const app = require('./app');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET manquant: ajoutez-le dans le fichier .env (voir .env.example)');
  process.exit(1);
}

app.listen(3000, () => console.log('Backend running on port 3000'));
