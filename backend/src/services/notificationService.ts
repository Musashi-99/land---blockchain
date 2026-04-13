import { prisma } from '../db/client';

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'noreply@landregistry.in';

const isProduction = process.env.NODE_ENV === 'production';

export async function sendSMS(to: string, message: string): Promise<boolean> {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
    console.log(`[DEV] SMS to ${to}: ${message}`);
    return true;
  }

  try {
    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64')}`
        },
        body: new URLSearchParams({
          To: to,
          From: TWILIO_PHONE_NUMBER,
          Body: message
        })
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Twilio SMS failed:', error);
      return false;
    }

    console.log(`✅ SMS sent to ${to}`);
    return true;
  } catch (error) {
    console.error('Twilio SMS error:', error);
    return false;
  }
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  if (!SENDGRID_API_KEY) {
    console.log(`[DEV] Email to ${to}: ${subject}`);
    return true;
  }

  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SENDGRID_API_KEY}`
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: SENDGRID_FROM_EMAIL },
        subject,
        content: [
          { type: 'text/html', value: html },
          { type: 'text/plain', value: html.replace(/<[^>]*>/g, '') }
        ]
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('SendGrid email failed:', error);
      return false;
    }

    console.log(`✅ Email sent to ${to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export async function notifyTransferInitiated(transfer: any): Promise<void> {
  const message = `Transfer initiated for ${transfer.surveyNumber}. Sale price: ₹${Number(transfer.salePrice).toLocaleString()}. Please sign to accept.`;
  
  await sendSMS(transfer.toUser?.walletAddress || '', message);
  
  await sendEmail(
    transfer.toUser?.email || '',
    'Land Transfer Request',
    `<h2>Land Transfer Request</h2>
     <p>Dear Buyer,</p>
     <p>A land transfer has been initiated for property <strong>${transfer.surveyNumber}</strong>.</p>
     <p><strong>Sale Price:</strong> ₹${Number(transfer.salePrice).toLocaleString()}</p>
     <p>Please login to your account and sign to accept the transfer.</p>
     <p>This transfer will expire in 72 hours.</p>
     <hr>
     <p><small>Land Registry System</small></p>`
  );
}

export async function notifyTransferSigned(transfer: any, signedBy: string): Promise<void> {
  const otherParty = signedBy === 'seller' ? transfer.toUser : transfer.fromUser;
  
  await sendSMS(
    otherParty?.walletAddress || '',
    `Transfer signed by ${signedBy}. Please sign to complete.`
  );
  
  await sendEmail(
    otherParty?.email || '',
    'Transfer Signed',
    `<h2>Transfer Update</h2>
     <p>The ${signedBy} has signed the transfer for ${transfer.surveyNumber}.</p>
     <p>Please login and sign to complete the transfer.</p>`
  );
}

export async function notifyTransferApproved(transfer: any): Promise<void> {
  const message = `Transfer approved for ${transfer.surveyNumber}! You are the new owner.`;
  
  await sendSMS(transfer.toUser?.walletAddress || '', message);
  await sendSMS(transfer.fromUser?.walletAddress || '', 'Transfer completed. You have transferred ownership.');
  
  await sendEmail(transfer.toUser?.email || '', 'Transfer Completed', `
    <h2>Transfer Completed!</h2>
    <p>You are now the owner of ${transfer.surveyNumber}.</p>
    <p>The ownership has been recorded on the blockchain.</p>
  `);
}