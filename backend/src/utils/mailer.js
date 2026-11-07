const nodemailer = require('nodemailer');

// In dev, SMTP_HOST=mailpit: emails show up at http://localhost:8025
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: Number(process.env.SMTP_PORT || 1025),
  secure: false,
});

// envoyer({ from, to, subject, text })  -> used by the campaign launch (US24)
const envoyer = (message) => transporter.sendMail(message);

module.exports = { envoyer };
