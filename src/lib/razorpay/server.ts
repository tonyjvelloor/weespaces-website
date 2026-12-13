import crypto from 'crypto';

const DEFAULT_SHEETS_WEBHOOK =
  'https://script.google.com/macros/s/AKfycbw_5a5IhlPBZvP3e4vCOoaBmLGpDXnKBx7QWogRmwn3rd_dsBlLTlwziFXPkzay9vpD/exec';

export interface LeadDispatchPayload {
  name: string;
  companyName?: string;
  phone: string;
  email?: string;
  source: string;
  requirement: string;
  location: string;
  budget?: string;
  timeline?: string;
  orderId?: string;
  paymentId?: string;
  status?: string;
  gstin?: string;
  paymentOption?: string;
  attribution?: Record<string, any>;
}

export async function dispatchLeadAndOrderAlerts(
  lead: LeadDispatchPayload,
  emailSubject?: string,
  emailHtml?: string
) {
  const tasks: Promise<any>[] = [];

  // 1. Google Sheets CRM Webhook
  const sheetsWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL || DEFAULT_SHEETS_WEBHOOK;
  if (sheetsWebhook) {
    tasks.push(
      fetch(sheetsWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lead.name,
          companyName: lead.gstin ? `${lead.companyName || 'Individual'} (GSTIN: ${lead.gstin})` : lead.companyName || '',
          phone: lead.phone,
          email: lead.email || '',
          source: lead.source,
          requirement: lead.requirement,
          teamSize: lead.orderId ? `Order: ${lead.orderId}` : '',
          location: lead.location,
          budget: lead.budget || '',
          timeline: lead.timeline || lead.status || '',
          paymentId: lead.paymentId || '',
          orderId: lead.orderId || '',
          timestamp: new Date().toISOString(),
        }),
      }).catch((err) => console.error('[Razorpay Lead Sync] Google Sheets push failed:', err))
    );
  }

  // 2. Resend Notification Email
  const resendApiKey = process.env.RESEND_API_KEY;
  const notificationEmail = process.env.LEAD_NOTIFICATION_EMAIL;
  if (resendApiKey && notificationEmail && emailSubject && emailHtml) {
    tasks.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'WeeSpaces Virtual Office <onboarding@resend.dev>',
          to: notificationEmail,
          subject: emailSubject,
          html: emailHtml,
        }),
      }).catch((err) => console.error('[Razorpay Lead Sync] Resend email failed:', err))
    );
  }

  // 3. Growth OS CRM Forwarding
  const coworkingOsUrl = process.env.COWORKING_OS_URL;
  const coworkingOsKey = process.env.COWORKING_OS_API_KEY;
  if (coworkingOsUrl && coworkingOsKey) {
    tasks.push(
      fetch(`${coworkingOsUrl}/api/leads/inbound`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${coworkingOsKey}`,
        },
        body: JSON.stringify({
          ...lead,
          timestamp: new Date().toISOString(),
        }),
      }).catch((err) => console.error('[Razorpay Lead Sync] Growth OS push failed:', err))
    );
  }

  await Promise.allSettled(tasks);
}

export async function sendCustomerPaymentReceipt(params: {
  email?: string;
  name: string;
  companyName?: string;
  gstin?: string;
  cityName: string;
  purpose: string;
  amountInr: number;
  balanceRemainingInr?: number;
  paymentOption?: string;
  orderId: string;
  paymentId: string;
}) {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey || !params.email) return;

  const isBookingHold = params.paymentOption === 'booking_hold';

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'WeeSpaces Onboarding <hello@weespaces.in>',
        to: params.email,
        subject: `${isBookingHold ? 'Priority Address Reserved' : 'Payment Confirmed'}: WeeSpaces ${params.cityName} Virtual Office (${params.orderId})`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
            <div style="background: #0a192f; color: #ffffff; padding: 24px; border-radius: 12px 12px 0 0;">
              <h2 style="margin: 0; color: #f29c1f;">Welcome to WeeSpaces!</h2>
              <p style="margin: 8px 0 0; opacity: 0.85;">${
                isBookingHold
                  ? `Your Priority Address Hold in ${params.cityName} is reserved.`
                  : `Your Virtual Office booking in ${params.cityName} is confirmed.`
              }</p>
            </div>
            <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
              <p>Hi <strong>${params.name}</strong>,</p>
              <p>We have received your ${
                isBookingHold ? 'refundable Priority Address Hold deposit' : 'annual subscription payment'
              } for your <strong>${params.cityName} Virtual Office</strong> (${params.purpose}).</p>
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
                <p style="margin: 4px 0;"><strong>Payment ID:</strong> ${params.paymentId}</p>
                <p style="margin: 4px 0;"><strong>Order ID:</strong> ${params.orderId}</p>
                <p style="margin: 4px 0;"><strong>Company:</strong> ${params.companyName || 'Individual / New Entity'}</p>
                ${params.gstin ? `<p style="margin: 4px 0;"><strong>GSTIN (for ITC Invoice):</strong> ${params.gstin}</p>` : ''}
                <p style="margin: 4px 0;"><strong>Amount Paid:</strong> ₹${params.amountInr.toLocaleString('en-IN')}</p>
                ${
                  isBookingHold && params.balanceRemainingInr
                    ? `<p style="margin: 4px 0;"><strong>Balance Upon Final KYC Approval:</strong> ₹${params.balanceRemainingInr.toLocaleString('en-IN')}</p>`
                    : ''
                }
              </div>
              <h3 style="margin-bottom: 8px;">Next Step: 48-Hour Document Issuance</h3>
              <p style="margin-top: 0;">Our compliance onboarding team will reach out shortly via WhatsApp/Call (+91 92071 89111) to collect your KYC documents (PAN, Aadhaar, COI if incorporated) and issue your Notarized Rent Agreement, Property NOC &amp; Commercial Electricity Bill within 48 hours.</p>
              <p>Need faster assistance? Message our priority desk directly at <a href="https://wa.me/919207189111">+91 92071 89111</a>.</p>
              <p>Warm regards,<br/><strong>WeeSpaces Compliance &amp; Onboarding Team</strong></p>
            </div>
          </div>
        `,
      }),
    });
  } catch (err) {
    console.error('[Razorpay Customer Receipt] Email send failed:', err);
  }
}

export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const generated = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const genBuf = Buffer.from(generated, 'utf8');
  const sigBuf = Buffer.from(signature, 'utf8');
  if (genBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(genBuf, sigBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret: string
): boolean {
  const generated = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const genBuf = Buffer.from(generated, 'utf8');
  const sigBuf = Buffer.from(signature, 'utf8');
  if (genBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(genBuf, sigBuf);
}
