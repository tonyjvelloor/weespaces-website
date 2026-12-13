import { NextResponse } from 'next/server';
import { dispatchLeadAndOrderAlerts, verifyRazorpayWebhookSignature } from '@/lib/razorpay/server';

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
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error('[Razorpay Webhook] Error:', err);
    return NextResponse.json({ error: 'Webhook handler error.' }, { status: 500 });
  }
}
