import nodemailer from 'nodemailer';
import { config } from '../config';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  previewUrl?: string;
}

export async function sendEmail(payload: EmailPayload): Promise<{ sent: boolean; devPreviewUrl?: string }> {
  if (config.smtp.host && config.smtp.user && config.smtp.pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        auth: { user: config.smtp.user, pass: config.smtp.pass },
      });
      await transporter.sendMail({
        from: config.smtp.from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      });
      return { sent: true };
    } catch {
      console.error('[Email] SMTP dispatch failed.');
    }
  }

  if (config.isProd) {
    console.warn('[Email] Delivery unavailable; message not sent.');
    return { sent: false };
  }

  console.log(`[Email Preview] To: ${payload.to} | Subject: ${payload.subject}`);
  if (payload.previewUrl) {
    console.log(`[Email Preview] Link: ${payload.previewUrl}`);
  }
  return {
    sent: false,
    devPreviewUrl: config.isProd ? undefined : payload.previewUrl,
  };
}
