import { NextResponse } from 'next/server';
import {
  createRazorpayPaymentLink,
  dispatchLeadAndOrderAlerts,
  getLeadNotificationRecipients,
  getResendFromHeader,
} from '@/lib/razorpay/server';

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB per document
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
    const signatoryName = String(formData.get('signatoryName') || '').trim();
    const legalEntityName = String(formData.get('legalEntityName') || 'Not Registered').trim() || 'Not Registered';
    const designation = String(formData.get('designation') || '').trim();
    const addressProofType = String(formData.get('addressProofType') || 'Aadhaar Card').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const coreServices = String(formData.get('coreServices') || '').trim();
    const panNumber = String(formData.get('panNumber') || '').trim().toUpperCase();
    const gstin = String(formData.get('gstin') || '').trim().toUpperCase();
    const paymentType = String(formData.get('paymentType') || 'full').trim();
    const balanceInr = Number(formData.get('balanceInr') || 0);

    if (!signatoryName || !designation || !email || !phone || !coreServices) {
      return NextResponse.json(
        {
          error:
            'Please fill Client Official Name, Designation, Email ID, Mobile Number, and Company Core Services.',
        },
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
      ['addressProofDoc', `Address Proof (${addressProofType})`],
      ['paymentScreenshot', 'Payment Screenshot (Accounts NDC)'],
      ['panDoc', 'PAN Card'],
      ['aadhaarDoc', 'Aadhaar'],
      ['coiDoc', 'COI / Incorporation'],
    ] as const) {
      const entry = formData.get(fieldKey);
      if (entry && typeof entry === 'object' && 'arrayBuffer' in entry && entry.size > 0) {
        if (entry.size > MAX_FILE_BYTES) {
          return NextResponse.json(
            { error: `${label} file exceeds 2 MB limit. Please upload a smaller scan or share via WhatsApp (+91 99464 46333).` },
            { status: 400 }
          );
        }
        const buffer = Buffer.from(await entry.arrayBuffer());
        const safeName = (entry.name || `${fieldKey}.pdf`).replace(/[^a-zA-Z0-9._-]/g, '_');
        attachments.push({
          filename: `${orderId || 'kyc'}_${safeName}`,
          content: buffer.toString('base64'),
        });
        uploadedDocLabels.push(`${label}: ${safeName}`);
      }
    }

    // If this order used the ₹1,999 Priority Price-Lock Token, generate an instant balance Payment Link
    let balancePaymentUrl: string | null = null;
    if (paymentType === 'booking_hold' && Number.isFinite(balanceInr) && balanceInr > 0) {
      const link = await createRazorpayPaymentLink({
        amountInPaise: Math.round(balanceInr * 100),
        description: `Balance Settlement: WeeSpaces ${city} Virtual Office (${legalEntityName})`,
        customerName: signatoryName,
        customerPhone: phone,
        customerEmail: email || undefined,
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

    // Sync full 8-field documentation payload to Google Sheets & Growth OS CRM
    await dispatchLeadAndOrderAlerts({
      name: `${signatoryName} (${designation})`,
      companyName: legalEntityName,
      gstin,
      phone,
      email,
      source: `POST-PAYMENT DOCUMENTATION SUBMITTED (${city})`,
      requirement: `Nature: ${coreServices} | Proof: ${addressProofType} | Files: ${uploadedDocLabels.join(', ') || 'None uploaded'}`,
      location: city,
      budget: balancePaymentUrl
        ? `Order ${orderId || 'Hold'} (Balance Link: ${balancePaymentUrl})`
        : `Order ${orderId || 'Confirmed'}`,
      timeline: 'Draft Agreement SLA: 2 Working Days (NDC Check)',
      orderId,
      paymentId,
      status: 'KYC_SUBMITTED',
    });

    // Deliver attached Address Proof + Payment Screenshot directly to Documentation Dept inbox
    const resendApiKey = process.env.RESEND_API_KEY;
    const notificationRecipients = getLeadNotificationRecipients();
    if (resendApiKey && notificationRecipients.length > 0) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: getResendFromHeader('WeeSpaces Onboarding'),
          to: notificationRecipients,
          subject: `📄 VO Documentation Received: ${signatoryName} — ${legalEntityName} (${city})`,
          html: `
            <h2>Paid Virtual Office Documentation Details</h2>
            <p><strong>1. Client Full Official Name:</strong> ${signatoryName}</p>
            <p><strong>2. Company Registered Name:</strong> ${legalEntityName}</p>
            <p><strong>3. Client Designation:</strong> ${designation}</p>
            <p><strong>4. Address Proof Type:</strong> ${addressProofType}</p>
            <p><strong>5. Email ID:</strong> ${email}</p>
            <p><strong>6. Mobile Number:</strong> ${phone}</p>
            <p><strong>7. Core Services / Nature of Work:</strong> ${coreServices}</p>
            ${panNumber ? `<p><strong>PAN Number:</strong> ${panNumber}</p>` : ''}
            ${gstin ? `<p><strong>GSTIN:</strong> ${gstin}</p>` : ''}
            <hr/>
            <p><strong>City Hub:</strong> ${city}</p>
            <p><strong>Order ID:</strong> ${orderId || 'N/A'} | <strong>Payment ID:</strong> ${paymentId || 'N/A'}</p>
            <p><strong>Attached Files (for Documentation & Accounts NDC):</strong> ${uploadedDocLabels.join(' | ') || 'None uploaded inline'}</p>
            <p><em>SLA: Draft agreement for client approval within 2 working days.</em></p>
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
      { error: 'Unable to submit details right now. Please call or WhatsApp Documentation Dept at +91 99464 46333.' },
      { status: 500 }
    );
  }
}
