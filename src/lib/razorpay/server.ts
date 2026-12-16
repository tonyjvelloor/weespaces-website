import crypto from 'crypto';

const DEFAULT_SHEETS_WEBHOOK =
  'https://script.google.com/macros/s/AKfycbw_5a5IhlPBZvP3e4vCOoaBmLGpDXnKBx7QWogRmwn3rd_dsBlLTlwziFXPkzay9vpD/exec';

const DEFAULT_LEAD_RECIPIENTS = [
  'sankesh@weespaces.co.in',
  'Shudhi@weespaces.co.in',
  'BDM@weespaces.co.in',
  'weespacescoworkingads@gmail.com',
];

const ALWAYS_COPY_RECIPIENTS = ['weespacescoworkingads@gmail.com'];

export function getLeadNotificationRecipients(): string[] {
  const raw = process.env.LEAD_NOTIFICATION_EMAIL;
  const base =
    !raw || !raw.trim()
      ? DEFAULT_LEAD_RECIPIENTS
      : raw
          .split(/[\s,;]+/)
          .map((e) => e.trim())
          .filter((e) => e.includes('@'));

  const list = base.length > 0 ? [...base] : [...DEFAULT_LEAD_RECIPIENTS];
  const seen = new Set(list.map((e) => e.toLowerCase()));
  for (const extra of ALWAYS_COPY_RECIPIENTS) {
    if (!seen.has(extra.toLowerCase())) {
      list.push(extra);
      seen.add(extra.toLowerCase());
    }
  }
  return list;
}

export function getResendFromHeader(displayName: string): string {
  const email = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
  return `${displayName} <${email}>`;
}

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

  // 1. Google Sheets CRM Webhook (bounded timeout so slow Apps Script never stalls checkout)
  const sheetsWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL || DEFAULT_SHEETS_WEBHOOK;
  if (sheetsWebhook) {
    tasks.push(
      fetch(sheetsWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4500),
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

  // 2. Resend Notification Email (supports multiple comma-separated recipients)
  const resendApiKey = process.env.RESEND_API_KEY;
  const notificationRecipients = getLeadNotificationRecipients();
  if (resendApiKey && notificationRecipients.length > 0 && emailSubject && emailHtml) {
    tasks.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: getResendFromHeader('WeeSpaces Virtual Office'),
          to: notificationRecipients,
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

  // 4. Optional WhatsApp Business API Automation Webhook (WATI / Interakt / Gallabox / n8n)
  const waWebhookUrl = process.env.WHATSAPP_AUTOMATION_WEBHOOK_URL;
  if (waWebhookUrl) {
    tasks.push(
      fetch(waWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4000),
        body: JSON.stringify({
          ...lead,
          timestamp: new Date().toISOString(),
        }),
      }).catch((err) => console.error('[WhatsApp Automation] Webhook push failed:', err))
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
        reply_to: getLeadNotificationRecipients(),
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
                isBookingHold
                  ? '₹1,999 Priority Price-Lock Token (100% adjusted into your plan · non-refundable on buyer cancellation)'
                  : 'annual subscription payment'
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
              <h3 style="margin-bottom: 8px;">Next Step: 2-Working-Day Draft Agreement</h3>
              <p style="margin-top: 0;">Please submit your official name, registered company name (or Not Registered), designation, address proof, core services, and payment screenshot on the confirmation page. Our Documentation Department will provide your draft agreement for approval within <strong>2 working days</strong> after receiving your details.</p>
              <p>For Documentation &amp; Agreement support, call or WhatsApp our Documentation Department directly at <a href="tel:+919946446333">+91 99464 46333</a> / <a href="https://wa.me/919946446333">WhatsApp +91 99464 46333</a>.</p>
              <p>Warm regards,<br/><strong>WeeSpaces Documentation &amp; Onboarding Team</strong></p>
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

export async function createRazorpayPaymentLink(params: {
  amountInPaise: number;
  description: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  referenceId?: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; shortUrl: string } | null> {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || params.amountInPaise < 100) return null;

  try {
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const cleanPhone = (params.customerPhone || '').replace(/\D/g, '').slice(-10);

    const payload: Record<string, any> = {
      amount: params.amountInPaise,
      currency: 'INR',
      accept_partial: false,
      description: params.description.slice(0, 200),
      reference_id: (params.referenceId || `ws_${Date.now()}`).slice(0, 40),
      customer: {
        name: params.customerName || 'WeeSpaces Customer',
        ...(cleanPhone.length === 10 ? { contact: `+91${cleanPhone}` } : {}),
        ...(params.customerEmail ? { email: params.customerEmail } : {}),
      },
      notify: {
        sms: false,
        email: false,
      },
      reminder_enable: true,
      notes: params.notes || {},
      callback_url: 'https://www.weespaces.in/landing/thank-you?paid=true',
      callback_method: 'get',
    };

    const res = await fetch('https://api.razorpay.com/v1/payment_links', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.error('[Razorpay Payment Link] API error:', await res.text());
      return null;
    }

    const data = await res.json();
    if (!data?.id || !data?.short_url) return null;

    return {
      id: data.id,
      shortUrl: data.short_url,
    };
  } catch (err) {
    console.error('[Razorpay Payment Link] Error:', err);
    return null;
  }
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
