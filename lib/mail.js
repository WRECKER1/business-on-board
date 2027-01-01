import nodemailer from 'nodemailer';
const { SMTP_HOST, SMTP_PORT = '587', SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
const transport = SMTP_HOST
  ? nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined })
  : null;
export const mailEnabled = Boolean(transport);

/** Returns true only if the mail server accepted the message. Never throws. */
export async function sendMail({ to, subject, text, replyTo }) {
  if (!transport || !to) return false;
  try {
    await transport.sendMail({ from: MAIL_FROM || SMTP_USER, to, subject, text, replyTo });
    return true;
  } catch (e) { console.error(`Email "${subject}" failed: ${e.message}`); return false; }
}
export const mailto = (to, subject, body) => `mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
