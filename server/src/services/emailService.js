import nodemailer from 'nodemailer';

const isEmailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

/**
 * Send password reset link email.
 * Never logs or exposes the reset token.
 */
export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isEmailConfigured()) {
    console.warn('[Email] SMTP credentials not configured in .env; password reset email skipped.');
    return { sent: false, skipped: true };
  }

  const transporter = createTransporter();
  const from = process.env.SMTP_FROM || `"TRYON Studio" <${process.env.SMTP_USER}>`;

  await transporter.sendMail({
    from,
    to,
    subject: 'Reset Your TRYON Password',
    text: `Hi ${name},\n\nWe received a request to reset your TRYON account password.\nOpen the link below within 15 minutes to set a new password:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #171717;">
        <h2 style="margin-bottom: 12px;">Reset Your Password</h2>
        <p style="font-size: 14px; line-height: 1.6; color: #525252;">
          Hi ${name}, we received a request to reset your TRYON account password.
          This link will expire in <strong>15 minutes</strong>.
        </p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #171717; color: #ffffff; padding: 12px 24px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 12px; color: #737373;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    `,
  });

  return { sent: true };
};
