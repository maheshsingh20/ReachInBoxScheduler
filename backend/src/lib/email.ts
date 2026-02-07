import nodemailer from 'nodemailer';
import { config } from '../config';

export const createTransporter = () => {
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: false,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
};

export interface SendEmailParams {
  from: string;
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async (params: SendEmailParams) => {
  const transporter = createTransporter();
  
  const info = await transporter.sendMail({
    from: params.from,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });
  
  console.log('📧 Email sent:', info.messageId);
  console.log('🔗 Preview URL:', nodemailer.getTestMessageUrl(info));
  
  return info;
};
