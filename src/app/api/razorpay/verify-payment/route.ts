import { NextResponse } from 'next/server';
import { getVirtualOfficePlan } from '@/lib/razorpay/config';
import {
  dispatchLeadAndOrderAlerts,
  sendCustomerPaymentReceipt,
  verifyRazorpayPaymentSignature,
} from '@/lib/razorpay/server';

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
    const phone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const cityInput = String(body.city || 'kochi').trim();
    const purpose = String(body.purpose || 'GST Registration').trim();
    const attribution = typeof body.attribution === 'object' && body.attribution ? body.attribution : {};

    const plan = getVirtualOfficePlan(cityInput);

    // Notify CRM, Google Sheets, Admin & Customer
    await Promise.allSettled([
      dispatchLeadAndOrderAlerts(
        {
          name,
          companyName,
          phone,
          email,
          source: `RAZORPAY PAID — Virtual Office ${plan.name}`,
          requirement: `PAID: Virtual Office — ${purpose}`,
          location: plan.name,
          budget: `PAID ₹${plan.totalPriceInr.toLocaleString('en-IN')} (Base ₹${plan.basePriceInr.toLocaleString('en-IN')} + 18% GST)`,
          timeline: 'Immediate — Issue Docs in 48 Hrs',
          orderId,
          paymentId,
          status: 'PAID',
          attribution,
        },
        `🎉 PAID VIRTUAL OFFICE ORDER: ${name} (${plan.name}) — ₹${plan.totalPriceInr.toLocaleString('en-IN')}`,
        `
          <h2>Payment Confirmed! New Virtual Office Customer</h2>
          <p><strong>Payment Status:</strong> ✅ VERIFIED &amp; PAID</p>
          <p><strong>Payment ID:</strong> ${paymentId}</p>
          <p><strong>Order ID:</strong> ${orderId}</p>
          <hr/>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Company:</strong> ${companyName || 'N/A'}</p>
          <p><strong>Phone:</strong> ${phone}</p>
          <p><strong>Email:</strong> ${email || 'N/A'}</p>
          <p><strong>Location:</strong> ${plan.name} (${plan.state})</p>
          <p><strong>Registration Type:</strong> ${purpose}</p>
          <p><strong>Total Paid (incl. 18% GST):</strong> ₹${plan.totalPriceInr.toLocaleString('en-IN')}</p>
          <br/>
          <p><strong>Action Required:</strong> Initiate KYC collection and issue Rent Agreement, NOC &amp; Electricity Bill within 48 hours.</p>
        `
      ),
      sendCustomerPaymentReceipt({
        email,
        name,
        companyName,
        cityName: plan.name,
        purpose,
        amountInr: plan.totalPriceInr,
        orderId,
        paymentId,
      }),
    ]);

    return NextResponse.json({
      verified: true,
      orderId,
      paymentId,
      amountInr: plan.totalPriceInr,
      city: plan.name,
    });
  } catch (err: any) {
    console.error('[Razorpay Verify] Error:', err);
    return NextResponse.json({ verified: false, error: 'Payment verification error.' }, { status: 500 });
  }
}
