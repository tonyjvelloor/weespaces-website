import { NextResponse } from 'next/server';
import {
  createRazorpayPaymentLink,
  dispatchLeadAndOrderAlerts,
  verifyRazorpayWebhookSignature,
} from '@/lib/razorpay/server';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature') || '';
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.warn('[Razorpay Webhook] RAZORPAY_WEBHOOK_SECRET not configured.');
      return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 500 });
    }

    if (!signature || !verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
      console.warn('[Razorpay Webhook] Invalid webhook signature.');
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event.event;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const payment = event.payload?.payment?.entity;
      const notes = payment?.notes || {};
      const amountInr = payment?.amount ? Math.round(payment.amount / 100) : 0;
      const gstin = notes.gstin && notes.gstin !== 'N/A' ? notes.gstin : '';
      const paymentOption = notes.payment_option || 'full';

      await dispatchLeadAndOrderAlerts(
        {
          name: notes.customer_name || payment?.email || 'Razorpay Webhook Buyer',
          companyName: notes.company_name || '',
          gstin,
          phone: notes.phone || payment?.contact || '',
          email: notes.email || payment?.email || '',
          source: `RAZORPAY WEBHOOK (${eventType})`,
          requirement: `PAID: Virtual Office — ${notes.purpose || 'GST / MCA'}`,
          location: notes.city || 'Kerala',
          budget: `PAID ₹${amountInr.toLocaleString('en-IN')} (${paymentOption === 'booking_hold' ? 'Booking Hold' : 'Full Plan'})`,
          timeline: 'Captured via Webhook',
          orderId: payment?.order_id || '',
          paymentId: payment?.id || '',
          status: 'PAID_WEBHOOK',
          paymentOption,
        },
        `🔔 Razorpay Webhook Confirmed: ${notes.customer_name || payment?.contact} (₹${amountInr.toLocaleString('en-IN')})`,
        `
          <h2>Razorpay Webhook Event: ${eventType}</h2>
          <p><strong>Payment ID:</strong> ${payment?.id}</p>
          <p><strong>Order ID:</strong> ${payment?.order_id}</p>
          <p><strong>Amount:</strong> ₹${amountInr.toLocaleString('en-IN')} (${paymentOption})</p>
          <p><strong>Customer:</strong> ${notes.customer_name || 'N/A'} (${notes.phone || payment?.contact || 'N/A'})</p>
          ${gstin ? `<p><strong>GSTIN:</strong> ${gstin}</p>` : ''}
          <p><strong>City:</strong> ${notes.city || 'N/A'}</p>
          <p><strong>Purpose:</strong> ${notes.purpose || 'N/A'}</p>
        `
      );
    } else if (eventType === 'payment.failed') {
      const payment = event.payload?.payment?.entity;
      const notes = payment?.notes || {};
      const amountPaise = Number(payment?.amount || 0);
      const amountInr = amountPaise ? Math.round(amountPaise / 100) : 0;
      const customerName = notes.customer_name || payment?.email || 'Prospective Buyer';
      const customerPhone = notes.phone || payment?.contact || '';
      const customerEmail = notes.email || payment?.email || '';
      const cityName = notes.city || 'Kerala';
      const failReason = payment?.error_description || payment?.error_reason || 'Bank / UPI decline';

      // Create a 1-click retry Payment Link so sales/email can immediately recover the sale
      const retryLink = amountPaise
        ? await createRazorpayPaymentLink({
            amountInPaise: amountPaise,
            description: `WeeSpaces ${cityName} Virtual Office (${notes.purpose || 'GST Registration'})`,
            customerName,
            customerPhone,
            customerEmail,
            referenceId: `retry_${payment?.order_id || Date.now()}`,
            notes: {
              city: cityName,
              purpose: notes.purpose || 'GST Registration',
              recovered_from_payment: payment?.id || '',
            },
          })
        : null;

      await dispatchLeadAndOrderAlerts(
        {
          name: customerName,
          companyName: notes.company_name || '',
          phone: customerPhone,
          email: customerEmail,
          source: 'RAZORPAY PAYMENT FAILED — RECOVERY NEEDED',
          requirement: `FAILED PAY: ${cityName} VO (${failReason})`,
          location: cityName,
          budget: `Attempted ₹${amountInr.toLocaleString('en-IN')}`,
          timeline: retryLink ? `Retry Link: ${retryLink.shortUrl}` : 'Call to Recover Payment',
          orderId: payment?.order_id || '',
          paymentId: payment?.id || '',
          status: 'PAYMENT_FAILED',
        },
        `🚨 Payment Failed (Recovery Needed): ${customerName} (${cityName} - ₹${amountInr.toLocaleString('en-IN')})`,
        `
          <h2>Payment Failed — Immediate Follow-Up Recommended</h2>
          <p><strong>Customer:</strong> ${customerName}</p>
          <p><strong>Phone:</strong> ${customerPhone || 'N/A'}</p>
          <p><strong>Email:</strong> ${customerEmail || 'N/A'}</p>
          <p><strong>Hub:</strong> ${cityName} | <strong>Purpose:</strong> ${notes.purpose || 'N/A'}</p>
          <p><strong>Failure Reason:</strong> ${failReason}</p>
          ${
            retryLink
              ? `<p><strong>1-Click Recovery Link:</strong> <a href="${retryLink.shortUrl}">${retryLink.shortUrl}</a></p>`
              : ''
          }
        `
      );

      // Automatically send a helpful retry email if Resend is configured and buyer email is present
      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey && customerEmail && retryLink?.shortUrl) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'WeeSpaces Support <hello@weespaces.in>',
            to: customerEmail,
            subject: `Complete Your WeeSpaces ${cityName} Virtual Office Booking`,
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
                <h2 style="color: #0a192f;">Need a quick retry link for your ${cityName} Virtual Office?</h2>
                <p>Hi ${customerName},</p>
                <p>It looks like your recent ₹${amountInr.toLocaleString('en-IN')} payment attempt could not go through (${failReason}).</p>
                <p>You can complete your booking securely in one tap using this official Razorpay link:</p>
                <p style="margin: 24px 0;">
                  <a href="${retryLink.shortUrl}" style="background: #f29c1f; color: #0a192f; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">
                    Complete Payment (₹${amountInr.toLocaleString('en-IN')})
                  </a>
                </p>
                <p>Need help or sample NOC drafts first? Reply here or WhatsApp us at <a href="https://wa.me/919207189111">+91 92071 89111</a>.</p>
              </div>
            `,
          }),
        }).catch((err) => console.error('[Razorpay Recovery Email] Failed:', err));
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error('[Razorpay Webhook] Error:', err);
    return NextResponse.json({ error: 'Webhook handler error.' }, { status: 500 });
  }
}
