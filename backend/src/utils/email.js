const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT, 10),
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }
  return transporter;
};

const sendVerificationEmail = async (email, name, token) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verificar-email/${token}`;

  const mailOptions = {
    from: `"FatecWeek" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'FatecWeek - Confirme seu e-mail',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1a237e; padding: 20px; text-align: center;">
          <h1 style="color: #fff; margin: 0;">FatecWeek</h1>
        </div>
        <div style="padding: 30px; background: #f5f5f5;">
          <h2>Olá, ${name}!</h2>
          <p>Obrigado por se cadastrar na FatecWeek. Para ativar sua conta, clique no botão abaixo:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background: #1a237e; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-size: 16px;">
              Confirmar E-mail
            </a>
          </div>
          <p style="color: #666; font-size: 12px;">
            Este link expira em 24 horas. Se você não solicitou este cadastro, ignore este e-mail.
          </p>
        </div>
      </div>
    `
  };

  await getTransporter().sendMail(mailOptions);
};

module.exports = { sendVerificationEmail };
