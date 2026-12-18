const nodemailer = require('nodemailer');
const config = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: config.smtp.user
        ? { user: config.smtp.user, pass: config.smtp.pass }
        : undefined,
    });
  }
  return transporter;
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (!config.smtp.host) {
    if (config.nodeEnv === 'production') {
      throw new Error('SMTP is not configured');
    }
    console.warn(`[mail] SMTP not configured. Reset password link for ${to}: ${resetUrl}`);
    return { delivered: false };
  }

  const expires = config.resetPasswordExpiresMinutes;
  await getTransporter().sendMail({
    from: config.smtp.from,
    to,
    subject: 'Reset Kata Sandi Reza Catering',
    text: `Halo ${name}, buka tautan berikut untuk mengatur ulang kata sandi Anda (berlaku ${expires} menit): ${resetUrl}`,
    html:
      `<p>Halo ${name},</p>` +
      `<p>Klik tautan berikut untuk mengatur ulang kata sandi Anda (berlaku ${expires} menit):</p>` +
      `<p><a href="${resetUrl}">${resetUrl}</a></p>` +
      `<p>Abaikan email ini jika Anda tidak meminta reset kata sandi.</p>`,
  });
  return { delivered: true };
}

module.exports = {
  sendPasswordResetEmail,
};
