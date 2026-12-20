import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  calculateCheckoutQuote,
  formatINR,
  isValidGSTIN,
} from '@/lib/razorpay/config';
import {
  createRazorpayPaymentLink,
  dispatchLeadAndOrderAlerts,
} from '@/lib/razorpay/server';

function verifyPin(providedPin: string, expectedPin: string): boolean {
  const a = Buffer.from(providedPin, 'utf8');
  const b = Buffer.from(expectedPin, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  try {
    const expectedPin = process.env.ADMIN_QUICK_PAY_PIN;
    if (!expectedPin) {
      return NextResponse.json(
        {
          error:
            'ADMIN_QUICK_PAY_PIN is not configured on the server. Set it in your environment variables to enable Quick-Pay.',
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const pin = String(body.pin || '').trim();
    if (!pin || !verifyPin(pin, expectedPin)) {
      return NextResponse.json({ error: 'Invalid sales PIN.' }, { status: 401 });
    }

    const name = String(body.name || '').trim();
    const companyName = String(body.companyName || '').trim();
    const gstin = String(body.gstin || '').trim().toUpperCase();
    const rawPhone = String(body.phone || '').trim();
    const email = String(body.email || '').trim();
    const cityInput = String(body.city || 'kochi').trim();
    const paymentOptionInput = String(body.paymentOption || 'full').trim();
    const planTermInput = String(body.planTerm || '1yr').trim();
    const promoCodeInput = String(body.promoCode || '').trim();
    const addonsInput = Array.isArray(body.addons) ? body.addons : [];
    const purpose = String(body.purpose || 'GST Registration (New / Amendment)').trim();

    if (!name) {
      return NextResponse.json({ error: 'Customer name is required.' }, { status: 400 });
    }

    const cleanDigits = rawPhone.replace(/\D/g, '').slice(-10);
    if (cleanDigits.length !== 10) {
      return NextResponse.json({ error: 'Enter a valid 10-digit customer mobile number.' }, { status: 400 });
    }

    if (gstin && !isValidGSTIN(gstin)) {
      return NextResponse.json({ error: 'Invalid 15-character GSTIN format.' }, { status: 400 });
    }

    const quote = calculateCheckoutQuote(cityInput, paymentOptionInput, planTermInput, promoCodeInput, addonsInput);
    const { plan, promoCode, addonsSummary, termLabel, effectiveHubLabel, paymentOption, payableInr, amountInPaise, balanceRemainingInr } = quote;
    const normalizedPhone = `+91${cleanDigits}`;

    const link = await createRazorpayPaymentLink({
      amountInPaise,
      description:
        paymentOption === 'booking_hold'
          ? `WeeSpaces ${effectiveHubLabel} Virtual Office — Price-Lock Token (100% Adjusted · Non-Refundable)`
          : `WeeSpaces ${effectiveHubLabel} Virtual Office — ${termLabel}${addonsSummary ? ` + ${addonsSummary}` : ''} (incl. 18% GST)`,
      customerName: name,
      customerPhone: normalizedPhone,
      customerEmail: email || undefined,
      referenceId: `qp_${plan.slug}_${Date.now()}`,
      notes: {
        customer_name: name,
        company_name: companyName || 'N/A',
        gstin: gstin || 'N/A',
        phone: normalizedPhone,
        email: email || 'N/A',
        city: plan.name,
        state: plan.state,
        purpose,
        plan_term: planTermInput,
        promo_code: promoCode || 'NONE',
        addons: addonsSummary || 'None',
        payment_option: paymentOption,
        source: 'admin_quick_pay',
      },
    });

    if (!link) {
      return NextResponse.json(
        {
          error:
            'Could not generate Razorpay Payment Link. Ensure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set.',
        },
        { status: 502 }
      );
    }

    await dispatchLeadAndOrderAlerts({
      name,
      companyName,
      gstin,
      phone: normalizedPhone,
      email,
      source: `SALES DESK — QUICK PAY LINK SENT${promoCode ? ` (${promoCode})` : ''}`,
      requirement: `Virtual Office (${planTermInput}${addonsSummary ? ` + ${addonsSummary}` : ''}) — ${purpose}`,
      location: effectiveHubLabel,
      budget: `${formatINR(payableInr)} (${paymentOption === 'booking_hold' ? 'Price-Lock Token' : termLabel})`,
      timeline: `Payment Link: ${link.shortUrl}`,
      status: 'QUICK_PAY_LINK_SENT',
      paymentOption,
    });

    const whatsappText = [
      `Hi ${name},`,
      '',
      `Here is your official WeeSpaces Razorpay payment link for the *${effectiveHubLabel} Virtual Office* (${purpose}):`,
      `• Plan: ${
        paymentOption === 'booking_hold'
          ? `Price-Lock Token (${formatINR(payableInr)} — 100% adjusted into plan; non-refundable on cancellation; balance ${formatINR(balanceRemainingInr)} after KYC review)`
          : `${termLabel}${addonsSummary ? ` + ${addonsSummary}` : ''} — ${formatINR(quote.termBaseInr)} + 18% GST = ${formatINR(payableInr)}`
      }`,
      `• Includes: Notarized Rent Agreement, Owner NOC, Commercial Electricity Bill & Physical GST Verification Support (draft in 2 working days)`,
      '',
      `Pay securely via UPI / Card / Netbanking:`,
      link.shortUrl,
      '',
      `Once paid, our Documentation Dept (+91 99464 46333) will start drafting immediately after receiving your KYC details.`,
    ].join('\n');

    const whatsappShareUrl = `https://wa.me/91${cleanDigits}?text=${encodeURIComponent(whatsappText)}`;

    return NextResponse.json({
      success: true,
      paymentLinkId: link.id,
      shortUrl: link.shortUrl,
      whatsappShareUrl,
      quote,
    });
  } catch (err) {
    console.error('[Admin Quick-Pay] Error:', err);
    return NextResponse.json({ error: 'Unexpected error generating payment link.' }, { status: 500 });
  }
}
