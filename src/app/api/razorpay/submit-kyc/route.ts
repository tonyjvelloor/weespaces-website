import { NextResponse } from 'next/server';
import { createRazorpayPaymentLink, dispatchLeadAndOrderAlerts } from '@/lib/razorpay/server';

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB per document to stay safely inside serverless payload limits
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

interface EmailAttachment {
  filename: string;
  content: string;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const orderId = String(formData.get('orderId') || '').trim();
    const paymentId = String(formData.get('paymentId') || '').trim();
    const city = String(formData.get('city') || 'Kerala').trim();
    const legalEntityName = String(formData.get('legalEntityName') || '').trim();
    const signatoryName = String(formData.get('signatoryName') || '').trim();
    const panNumber = String(formData.get('panNumber') || '').trim().toUpperCase();
    const gstin = String(formData.get('gstin') || '').trim().toUpperCase();
    const phone = String(formData.get('phone') || '').trim();
    const paymentType = String(formData.get('paymentType') || 'full').trim();
    const balanceInr = Number(formData.get('balanceInr') || 0);

    if (!legalEntityName || !signatoryName) {
      return NextResponse.json(
        { error: 'Please enter both Legal Entity / Trade Name and Authorized Signatory Name.' },
        { status: 400 }
      );
    }

    if (panNumber && !PAN_REGEX.test(panNumber)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-character PAN number (e.g., ABCDE1234F).' },
        { status: 400 }
      );
    }

    const attachments: EmailAttachment[] = [];
    const uploadedDocLabels: string[] = [];

    for (const [fieldKey, label] of [
      ['panDoc', 'PAN Card'],
      ['aadhaarDoc', 'Aadhaar'],
      ['coiDoc', 'COI / Incorporation'],
    ] as const) {
      const entry = formData.get(fieldKey);
      if (entry && typeof entry === 'object' && 'arrayBuffer' in entry && entry.size > 0) {
        if (entry.size > MAX_FILE_BYTES) {
          return NextResponse.json(
            { error: `${label} file exceeds 2 MB limit. Please upload a smaller scan or share via WhatsApp.` },
            { status: 400 }
          );
        }
        const buffer = Buffer.from(await entry.arrayBuffer());
        const safeName = (entry.name || `${fieldKey}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
        attachments.push({
          filename: `${orderId || 'kyc'}_${safeName}`,
          content: buffer.toString('base64'),
        });
        uploadedDocLabels.push(`${label} (${safeName})`);
      }
    }

    // If this order used the ₹1,999 Priority Hold deposit, generate an instant balance Payment Link
    let balancePaymentUrl: string | null = null;
    if (paymentType === 'booking_hold' && Number.isFinite(balanceInr) && balanceInr > 0) {
      const link = await createRazorpayPaymentLink({
        amountInPaise: Math.round(balanceInr * 100),
        description: `Balance Settlement: WeeSpaces ${city} Virtual Office (${legalEntityName})`,
        customerName: signatoryName,
        customerPhone: phone,
        referenceId: `bal_${orderId || Date.now()}`,
        notes: {
          order_id: orderId,
          city,
          legal_entity: legalEntityName,
          settlement_type: 'booking_hold_balance',
        },
      });
      balancePaymentUrl = link?.shortUrl || null;
    }

    // Always sync structured KYC metadata to Sheets & Growth OS CRM
    await dispatchLeadAndOrderAlerts({
      name: signatoryName,
      companyName: legalEntityName,
      gstin,
      phone: phone || 'Linked to Order',
      source: `POST-PAYMENT KYC SUBMITTED (${city})`,
      requirement: `KYC READY — PAN: ${panNumber || 'Pending'} | Files: ${uploadedDocLabels.join(', ') || 'Metadata Only'}`,
      location: city,
      budget: balancePaymentUrl
        ? `Order ${orderId || 'Hold'} (Balance Link Ready: ${balancePaymentUrl})`
        : `Order ${orderId || 'Confirmed'}`,
      timeline: 'Ready for Agreement & NOC Drafting',
      orderId,
      paymentId,
      status: 'KYC_SUBMITTED',
    });

    // If Resend is configured, deliver attached KYC documents directly to compliance inbox
    const resendApiKey = process.env.RESEND_API_KEY;
    const notificationEmail = process.env.LEAD_NOTIFICATION_EMAIL;
    if (resendApiKey && notificationEmail) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'WeeSpaces Onboarding <onboarding@resend.dev>',
          to: notificationEmail,
          subject: `📄 KYC Received for ${legalEntityName} (${city} — ${orderId || paymentId})`,
          html: `
            <h2>Express Post-Payment KYC Submitted</h2>
            <p><strong>Legal Entity / Trade Name:</strong> ${legalEntityName}</p>
            <p><strong>Authorized Signatory:</strong> ${signatoryName}</p>
            <p><strong>PAN:</strong> ${panNumber || 'Not entered'}</p>
            ${gstin ? `<p><strong>GSTIN:</strong> ${gstin}</p>` : ''}
            ${phone ? `<p><strong>Phone:</strong> ${phone}</p>` : ''}
            <p><strong>City Hub:</strong> ${city}</p>
            <p><strong>Order ID:</strong> ${orderId || 'N/A'}</p>
            <p><strong>Payment ID:</strong> ${paymentId || 'N/A'}</p>
            <p><strong>Attached Documents:</strong> ${uploadedDocLabels.join(', ') || 'None uploaded inline'}</p>
            ${
              balancePaymentUrl
                ? `<p><strong>Remaining Balance Link (₹${balanceInr.toLocaleString('en-IN')}):</strong> <a href="${balancePaymentUrl}">${balancePaymentUrl}</a></p>`
                : ''
            }
          `,
          ...(attachments.length > 0 ? { attachments } : {}),
        }),
      }).catch((err) => console.error('[KYC Submit] Resend attachment delivery failed:', err));
    }

    return NextResponse.json({
      success: true,
      uploadedCount: attachments.length,
      balancePaymentUrl,
    });
  } catch (err) {
    console.error('[KYC Submit] Error:', err);
    return NextResponse.json(
      { error: 'Unable to submit KYC right now. Please tap Fast-Track KYC on WhatsApp below.' },
      { status: 500 }
    );
  }
}
