import nodemailer from 'nodemailer';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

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
 * Reusable notification service:
 * 1. Persists an in-app Notification document in MongoDB.
 * 2. Sends an email notification when SMTP is configured.
 */
export const notifyUser = async ({
  userId,
  email,
  name,
  type = 'GENERAL',
  title,
  message,
  orderId = null,
}) => {
  if (!userId || !title || !message) return null;

  const notification = await Notification.create({
    user: userId,
    type,
    title,
    message,
    orderId,
  });

  if (isEmailConfigured()) {
    try {
      let recipientEmail = email;
      let recipientName = name;
      if (!recipientEmail) {
        const userDoc = await User.findById(userId).select('email name').lean();
        recipientEmail = userDoc?.email;
        recipientName = userDoc?.name;
      }

      if (recipientEmail) {
        const transporter = createTransporter();
        const from = process.env.SMTP_FROM || `"TRYON Studio" <${process.env.SMTP_USER}>`;
        await transporter.sendMail({
          from,
          to: recipientEmail,
          subject: title,
          text: `Hi ${recipientName || 'Customer'},\n\n${message}\n\n— TRYON Studio`,
          html: `
            <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #171717;">
              <h2 style="margin-bottom: 10px;">${title}</h2>
              <p style="font-size: 14px; line-height: 1.6; color: #525252;">
                Hi ${recipientName || 'Customer'},<br/><br/>
                ${message}
              </p>
              <p style="margin-top: 24px; font-size: 12px; color: #737373;">TRYON Studio</p>
            </div>
          `,
        });
      }
    } catch (err) {
      console.warn('[Notification] Email dispatch failed:', err.message);
    }
  }

  return notification;
};
