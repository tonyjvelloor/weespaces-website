import { NextResponse } from 'next/server';
import { calculateCheckoutQuote } from '@/lib/razorpay/config';
import {
  dispatchLeadAndOrderAlerts,
  sendCustomerPaymentReceipt,
  verifyRazorpayPaymentSignature,
} from '@/lib/razorpay/server';
import { sendMetaCapiEvent } from '@/lib/meta/capi';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const orderId = String(body.razorpay_order_id || '').trim();
    const paymentId = String(body.razorpay_payment_id || '').trim();
    const signature = String(body.razorpay_signature || '').trim();

    if (!orderId || !paymentId || !signature) {
      return NextResponse.json({ error: 'Missing Razorpay verification fields.' }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      console.error('[Razorpay Verify] RAZORPAY_KEY_SECRET missing.');
      return NextResponse.json({ error: 'Gateway configuration missing.' }, { status: 500 });
    }

    const isValid = verifyRazorpayPaymentSignature(orderId, paymentId, signature, keySecret);
    if (!isValid) {
      console.warn(`[Razorpay Verify] Invalid signature for order ${orderId}`);
      return NextResponse.json({ verified: false, error: 'Invalid payment signature.' }, { status: 400 });
    }

    const name = String(body.name || 'Virtual Office Buyer').trim();
    const companyName = String(body.companyName || '').trim();
    const gstin = String(body.gstin || '').trim().toUpperCase();
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const cityInput = String(body.city || 'kochi').trim();
    const purpose = String(body.purpose || 'GST Registration').trim();
    const paymentOptionInput = String(body.paymentOption || 'full').trim();
    const planTermInput = String(body.planTerm || '1yr').trim();
    const promoCodeInput = String(body.promoCode || '').trim();
    const addonsInput = Array.isArray(body.addons) ? body.addons : [];
    const metaEventId = String(body.metaEventId || `purchase_${paymentId}`).trim();
    const metaBrowserIds = typeof body.metaBrowserIds === 'object' && body.metaBrowserIds ? body.metaBrowserIds : {};
    const attribution = typeof body.attribution === 'object' && body.attribution ? body.attribution : {};

    const quote = calculateCheckoutQuote(cityInput, paymentOptionInput, planTermInput, promoCodeInput, addonsInput);
    const { plan, planTerm, promoCode, addonsSummary, termBaseInr, effectiveHubLabel, paymentOption, payableInr, balanceRemainingInr } = quote;

    // Notify CRM, Google Sheets, Admin & Customer
    await Promise.allSettled([
      dispatchLeadAndOrderAlerts(
        {
          name,
          companyName,
          gstin,
          phone,
          email,
          source: `RAZORPAY PAID (${paymentOption === 'booking_hold' ? 'HOLD DEPOSIT' : promoCode || planTerm.toUpperCase()}) — ${effectiveHubLabel}`,
          requirement: `PAID: Virtual Office (${planTerm}${addonsSummary ? ` + ${addonsSummary}` : ''}) — ${purpose}`,
          location: effectiveHubLabel,
          budget:
            paymentOption === 'booking_hold'
              ? `PAID ₹${payableInr.toLocaleString('en-IN')} Hold (Balance ₹${balanceRemainingInr.toLocaleString('en-IN')})`
              : `PAID ₹${payableInr.toLocaleString('en-IN')} (Base ₹${termBaseInr.toLocaleString('en-IN')} + 18% GST)`,
          timeline: 'Immediate — Issue Docs in 48 Hrs',
          orderId,
          paymentId,
          status: 'PAID',
          paymentOption,
          attribution,
        },
        `🎉 PAID VIRTUAL OFFICE ORDER (${paymentOption === 'booking_hold' ? 'HOLD' : 'FULL'}): ${name} (${plan.name}) — ₹${payableInr.toLocaleString('en-IN')}`,
        `
          <h2>Payment Confirmed! New Virtual Office Customer</h2>
          <p><strong>Payment Status:</strong> ✅ VERIFIED &amp; PAID (${quote.label})</p>
          <p><strong>Payment ID:</strong> ${paymentId}</p>
          <p><strong>Order ID:</strong> ${orderId}</p>
          <hr/>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Company:</strong> ${companyName || 'N/A'}</p>
          ${gstin ? `<p><strong>GSTIN (B2B ITC):</strong> ${gstin}</p>` : ''}
          <p><strong>Phone:</strong> ${phone}</p>
          <p><strong>Email:</strong> ${email || 'N/A'}</p>
          <p><strong>Location:</strong> ${plan.name} (${plan.state})</p>
          <p><strong>Registration Type:</strong> ${purpose}</p>
          <p><strong>Amount Paid:</strong> ₹${payableInr.toLocaleString('en-IN')}</p>
          ${
            balanceRemainingInr > 0
              ? `<p><strong>Balance Due on KYC Approval:</strong> ₹${balanceRemainingInr.toLocaleString('en-IN')}</p>`
              : ''
          }
          <br/>
          <p><strong>Action Required:</strong> Initiate KYC collection and issue Rent Agreement, NOC &amp; Electricity Bill within 48 hours.</p>
        `
      ),
      sendCustomerPaymentReceipt({
        email,
        name,
        companyName,
        gstin,
        cityName: plan.name,
        purpose,
        amountInr: payableInr,
        balanceRemainingInr,
        paymentOption,
        orderId,
        paymentId,
      }),
      sendMetaCapiEvent({
        eventName: 'Purchase',
        eventId: metaEventId,
        eventSourceUrl: metaBrowserIds.eventSourceUrl,
        userData: {
          email,
          phone,
          firstName: name,
          clientIp: request.headers.get('x-forwarded-for') || undefined,
          userAgent: request.headers.get('user-agent') || undefined,
          fbp: metaBrowserIds.fbp,
          fbc: metaBrowserIds.fbc,
        },
        customData: {
          value: payableInr,
          currency: 'INR',
          contentName: `Virtual Office ${plan.name}`,
          contentCategory: purpose,
          orderId,
        },
      }),
    ]);

    return NextResponse.json({
      verified: true,
      orderId,
      paymentId,
      paymentOption,
      amountInr: payableInr,
      balanceRemainingInr,
      city: plan.name,
    });
  } catch (err: any) {
    console.error('[Razorpay Verify] Error:', err);
    return NextResponse.json({ verified: false, error: 'Payment verification error.' }, { status: 500 });
  }
}
