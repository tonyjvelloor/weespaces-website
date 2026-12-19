import { after, NextResponse } from 'next/server';
import { calculateCheckoutQuote, isValidGSTIN } from '@/lib/razorpay/config';
import { dispatchLeadAndOrderAlerts } from '@/lib/razorpay/server';
import { sendMetaCapiEvent } from '@/lib/meta/capi';

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name || '').trim();
    const companyName = String(body.companyName || '').trim();
    const gstin = String(body.gstin || '').trim().toUpperCase();
    const rawPhone = String(body.phone || '').trim().replace(/[\s\-\(\)]/g, '');
    const email = String(body.email || '').trim();
    const cityInput = String(body.city || 'kochi').trim();
    const purpose = String(body.purpose || 'GST Registration').trim();
    const paymentOptionInput = String(body.paymentOption || 'full').trim();
    const planTermInput = String(body.planTerm || '1yr').trim();
    const promoCodeInput = String(body.promoCode || '').trim();
    const addonsInput = Array.isArray(body.addons) ? body.addons : [];
    const source = String(body.source || 'Virtual Office Razorpay Checkout').trim();
    const metaEventId = String(body.metaEventId || '').trim();
    const metaBrowserIds = typeof body.metaBrowserIds === 'object' && body.metaBrowserIds ? body.metaBrowserIds : {};
    const attribution = typeof body.attribution === 'object' && body.attribution ? body.attribution : {};

    if (!name) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }

    const digitsOnly = rawPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number.' }, { status: 400 });
    }
    const normalizedPhone = `+91${digitsOnly.slice(-10)}`;

    if (gstin && !isValidGSTIN(gstin)) {
      return NextResponse.json(
        { error: 'Please enter a valid 15-character GSTIN (e.g., 32AAAAA0000A1Z5) or leave it blank.' },
        { status: 400 }
      );
    }

    // Always resolve authoritative server-side pricing
    const quote = calculateCheckoutQuote(cityInput, paymentOptionInput, planTermInput, promoCodeInput, addonsInput);
    const { plan, planTerm, promoCode, addonsSummary, termTotalInr, termBaseInr, effectiveHubLabel, paymentOption, payableInr, amountInPaise, balanceRemainingInr } = quote;

    // Prepare non-blocking lead capture task (runs in after() so Razorpay modal opens in ~300ms)
    const runLeadCapture = () =>
      dispatchLeadAndOrderAlerts(
        {
          name,
          companyName,
          gstin,
          phone: normalizedPhone,
          email,
          source: `${source} (${paymentOption === 'booking_hold' ? 'Booking Hold Init' : 'Full Checkout Init'})`,
          requirement: `Virtual Office (${planTerm}${addonsSummary ? ` + ${addonsSummary}` : ''}) — ${purpose}`,
          location: effectiveHubLabel,
          budget:
            paymentOption === 'booking_hold'
              ? `₹${payableInr.toLocaleString('en-IN')} Priority Hold (Plan ₹${termTotalInr.toLocaleString('en-IN')})`
              : `₹${termBaseInr.toLocaleString('en-IN')} + GST (Total ₹${termTotalInr.toLocaleString('en-IN')})`,
          timeline: 'Checkout Initiated — Ready to Buy',
          status: 'CHECKOUT_INITIATED',
          paymentOption,
          attribution,
        },
        `🔥 Checkout Started: ${name} (${plan.name} VO - ${paymentOption === 'booking_hold' ? '₹1,999 Hold' : `₹${payableInr.toLocaleString('en-IN')}`})`,
        `
          <h2>High-Intent Virtual Office Checkout Started!</h2>
          <p>This buyer clicked <strong>Proceed to Pay</strong> for a Virtual Office plan.</p>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Company:</strong> ${companyName || 'N/A'}</p>
          ${gstin ? `<p><strong>GSTIN (B2B ITC):</strong> ${gstin}</p>` : ''}
          <p><strong>Phone:</strong> ${normalizedPhone}</p>
          <p><strong>Email:</strong> ${email || 'N/A'}</p>
          <p><strong>City Hub:</strong> ${plan.name} (${plan.state})</p>
          <p><strong>Purpose:</strong> ${purpose}</p>
          ${addonsSummary ? `<p><strong>Selected Add-Ons:</strong> ${addonsSummary}</p>` : ''}
          <p><strong>Checkout Mode:</strong> ${quote.label}</p>
          <p><strong>Payable Now:</strong> ₹${payableInr.toLocaleString('en-IN')}${
            balanceRemainingInr > 0 ? ` (Remaining ₹${balanceRemainingInr.toLocaleString('en-IN')} on final KYC)` : ''
          }</p>
          <p><em>Wait 2–3 mins for payment confirmation email; if none arrives, call immediately to close the deal.</em></p>
        `
      );

    // Step 2: Check Razorpay server credentials
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      await runLeadCapture();
      console.warn('[Razorpay Create Order] RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is not configured.');
      return NextResponse.json(
        {
          errorCode: 'RAZORPAY_NOT_CONFIGURED',
          leadCaptured: true,
          error:
            'Online payment gateway is being activated. Your details have been prioritized and our compliance specialist will call you within 15 minutes with a direct payment link.',
        },
        { status: 503 }
      );
    }

    // Step 3: Create Razorpay Order synchronously (~300ms); dispatch Sheets/Resend/CAPI asynchronously via after()
    const prefix = paymentOption === 'booking_hold' ? 'vohold' : 'vofull';
    const receipt = `${prefix}_${plan.slug}_${Date.now()}`.slice(0, 40);
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt,
        notes: {
          customer_name: name,
          company_name: companyName || 'N/A',
          gstin: gstin || 'N/A',
          phone: normalizedPhone,
          email: email || 'N/A',
          city: plan.name,
          state: plan.state,
          purpose,
          plan_term: planTerm,
          promo_code: promoCode || 'NONE',
          payment_option: paymentOption,
          payable_inr: String(payableInr),
          balance_due_inr: String(balanceRemainingInr),
          total_plan_inr: String(termTotalInr),
        },
      }),
    });

    const clientIp = request.headers.get('x-forwarded-for') || undefined;
    const userAgent = request.headers.get('user-agent') || undefined;
    after(async () => {
      await Promise.allSettled([
        runLeadCapture(),
        sendMetaCapiEvent({
          eventName: 'InitiateCheckout',
          eventId: metaEventId || undefined,
          eventSourceUrl: metaBrowserIds.eventSourceUrl,
          userData: {
            email,
            phone: normalizedPhone,
            firstName: name,
            clientIp,
            userAgent,
            fbp: metaBrowserIds.fbp,
            fbc: metaBrowserIds.fbc,
          },
          customData: {
            value: payableInr,
            currency: 'INR',
            contentName: `Virtual Office ${plan.name}`,
            contentCategory: purpose,
          },
        }),
      ]);
    });

    const rzpData = await rzpRes.json();

    if (!rzpRes.ok || !rzpData.id) {
      console.error('[Razorpay Create Order] Razorpay API error:', rzpData);
      return NextResponse.json(
        {
          errorCode: 'RAZORPAY_ORDER_FAILED',
          leadCaptured: true,
          error:
            'Could not initialize payment window right now, but your details are saved! Our team will reach out shortly or you can connect on WhatsApp.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      leadCaptured: true,
      orderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency || 'INR',
      keyId,
      paymentOption,
      payableInr,
      balanceRemainingInr,
      plan,
    });
  } catch (err: any) {
    console.error('[Razorpay Create Order] Unexpected error:', err);
    return NextResponse.json({ error: 'Unable to process checkout request.' }, { status: 500 });
  }
}
