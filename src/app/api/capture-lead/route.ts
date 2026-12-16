import { NextResponse } from 'next/server';
import { sendMetaCapiEvent } from '@/lib/meta/capi';
import { getLeadNotificationRecipients, getResendFromHeader } from '@/lib/razorpay/server';

// Simple in-memory rate limiter for serverless environment
const rateLimitMap = new Map<string, { count: number; lastReset: number }>();
const RATE_LIMIT = 5; // max 5 requests
const RATE_LIMIT_WINDOW = 60000; // 1 minute

export async function POST(request: Request) {
  try {
    // 0. Basic Rate Limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const now = Date.now();
    const clientRecord = rateLimitMap.get(ip);

    if (clientRecord) {
      if (now - clientRecord.lastReset < RATE_LIMIT_WINDOW) {
        if (clientRecord.count >= RATE_LIMIT) {
          console.warn(`[Capture Lead API] Rate limit exceeded for IP: ${ip}`);
          return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
        }
        clientRecord.count += 1;
      } else {
        rateLimitMap.set(ip, { count: 1, lastReset: now });
      }
    } else {
      rateLimitMap.set(ip, { count: 1, lastReset: now });
    }

    const body = await request.json();

    // 1. Server-Side reCAPTCHA Verification
    const recaptchaToken = body.recaptchaToken;
    if (recaptchaToken && process.env.RECAPTCHA_SECRET_KEY && recaptchaToken !== 'stub_token') {
      const verifyUrl = `https://www.google.com/recaptcha/api/siteverify?secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`;
      const recaptchaResponse = await fetch(verifyUrl, { method: 'POST' });
      const recaptchaData = await recaptchaResponse.json();
      
      if (!recaptchaData.success || recaptchaData.score < 0.5) {
        console.warn(`[Capture Lead API] Bot detected by reCAPTCHA. Score: ${recaptchaData.score}`);
        return NextResponse.json({ error: 'Failed reCAPTCHA verification' }, { status: 400 });
      }
    }

    // 2. Flexible & Robust Validation
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid payload structure' }, { status: 400 });
    }

    const name = String(body.name || 'Website Lead').trim();
    const email = String(body.email || '').trim();
    let phone = String(body.phone || '').trim().replace(/[\s\-\(\)]/g, '');

    if (!phone && !email) {
      return NextResponse.json({ error: 'Either phone number or email is required' }, { status: 400 });
    }

    if (phone && (!/^[0-9+]+$/.test(phone) || phone.length < 7 || phone.length > 16)) {
      return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 });
    }

    if (!phone) {
      phone = 'Not provided';
    }

    const promises = [];

    // 1. Google Sheets Webhook
    const sheetsWebhook = process.env.GOOGLE_SHEET_WEBHOOK_URL || "https://script.google.com/macros/s/AKfycbw_5a5IhlPBZvP3e4vCOoaBmLGpDXnKBx7QWogRmwn3rd_dsBlLTlwziFXPkzay9vpD/exec";
    if (sheetsWebhook) {
      promises.push(
        fetch(sheetsWebhook, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: body.name,
            companyName: body.companyName || body.company || '',
            phone: body.phone,
            email: body.email || '',
            source: body.source,
            requirement: body.requirement || '',
            teamSize: body.teamSize || '',
            location: body.location || '',
            budget: body.budget || '',
            timeline: body.timeline || '',
            timestamp: new Date().toISOString()
          })
        })
        .then(res => {
          if (res.status >= 400) {
            console.error(`Google Sheets Webhook failed with status: ${res.status}`);
          }
        })
        .catch(err => console.error("Failed to push to Google Sheets Webhook:", err))
      );
    }

    // 2. Send Email Notification (supports multiple recipients)
    const resendApiKey = process.env.RESEND_API_KEY;
    const notificationRecipients = getLeadNotificationRecipients();

    if (resendApiKey && notificationRecipients.length > 0) {
      promises.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: getResendFromHeader('WeeSpaces Leads'),
            to: notificationRecipients,
            subject: `New Lead: ${body.name} ${body.companyName ? `(${body.companyName})` : ''} - ${body.source}`,
            html: `
              <h2>New Lead Captured!</h2>
              <p><strong>Name:</strong> ${body.name}</p>
              <p><strong>Company Name:</strong> ${body.companyName || body.company || 'N/A'}</p>
              <p><strong>Phone:</strong> ${body.phone}</p>
              <p><strong>Email:</strong> ${body.email || 'N/A'}</p>
              <p><strong>Source:</strong> ${body.source}</p>
              <p><strong>Requirement:</strong> ${body.requirement || 'N/A'}</p>
              <p><strong>Team Size:</strong> ${body.teamSize || 'N/A'}</p>
              <p><strong>Location Pref:</strong> ${body.location || 'N/A'}</p>
              <p><strong>Budget:</strong> ${body.budget || 'N/A'}</p>
              <p><strong>Timeline:</strong> ${body.timeline || 'N/A'}</p>
              <br/>
              <p>This lead has also been saved to your Google Sheet.</p>
            `
          })
        }).catch(err => console.error("Failed to send email notification:", err))
      );
    }
    
    // B. Send Automated Nurture Email to the Lead (if they requested a guide)
    if (
      resendApiKey &&
      (body.leadMagnet === 'pricing_guide' || body.leadMagnet === 'workspace_rate_card_and_sample_noc') &&
      body.email
    ) {
      promises.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'WeeSpaces <hello@weespaces.in>',
            to: body.email,
            reply_to: notificationRecipients,
            subject: 'Your 2026 Workspace Pricing Guide is here!',
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #1a202c;">
                <h2>Hi there,</h2>
                <p>Thanks for requesting the <strong>South India Workspace Pricing Guide</strong>.</p>
                <p>As promised, here is the direct link to download your copy:</p>
                <div style="margin: 30px 0;">
                  <a href="https://www.weespaces.in/pricing-guide.pdf" style="background-color: #fca311; color: #14213d; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 6px;">Download The Guide (PDF)</a>
                </div>
                <p>Inside, you'll find the exact per-seat and Virtual Office breakdown for Kochi, Trivandrum, Calicut, and Coimbatore, plus hidden fees to watch out for.</p>
                <p>If you're ready to explore spaces, just reply directly to this email or <a href="https://www.weespaces.in/book-tour">book a tour online</a>.</p>
                <p>Best,<br>The WeeSpaces Team</p>
              </div>
            `
          })
        }).catch(err => console.error("Failed to send nurture email:", err))
      );
    }

    // C. Send Personalized GST Readiness Checklist Email (from /gst-checker)
    if (resendApiKey && body.leadMagnet === 'gst_checklist' && body.email) {
      const checklistItems: string[] = Array.isArray(body.checklist) ? body.checklist : [];
      const cityLabel = String(body.location || 'Kochi');
      const isCoimbatore = cityLabel.toLowerCase().includes('coimbatore');
      const priceText = isCoimbatore ? '₹24,000/year + GST' : '₹10,500/year + GST';
      const citySlug = isCoimbatore
        ? 'coimbatore'
        : cityLabel.toLowerCase().includes('trivandrum')
        ? 'trivandrum'
        : cityLabel.toLowerCase().includes('calicut')
        ? 'calicut'
        : 'kochi';

      promises.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'WeeSpaces Compliance <hello@weespaces.in>',
            to: body.email,
            reply_to: notificationRecipients,
            subject: `Your ${cityLabel} GST Virtual Office Document Checklist — WeeSpaces`,
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
                <div style="background: #0a192f; color: #ffffff; padding: 24px; border-radius: 12px 12px 0 0;">
                  <h2 style="margin: 0; color: #f29c1f;">Your ${cityLabel} GST Compliance Checklist</h2>
                  <p style="margin: 6px 0 0; opacity: 0.85;">WeeSpaces Virtual Office (${priceText}) · Docs issued in 48 hours</p>
                </div>
                <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px;">
                  <p>Hi <strong>${name}</strong>,</p>
                  <p>Here is the exact checklist of documents required for your GST registration in <strong>${cityLabel}</strong>:</p>
                  <ul style="padding-left: 20px;">
                    ${checklistItems.map((item) => `<li style="margin: 6px 0;">${item}</li>`).join('')}
                  </ul>
                  <p style="margin: 24px 0;">
                    <a href="https://www.weespaces.in/virtual-office/${citySlug}#lead-form" style="background: #f29c1f; color: #0a192f; padding: 12px 24px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">
                      Lock ${cityLabel} Address (₹1,999 Hold or Full Plan)
                    </a>
                  </p>
                  <p style="font-size: 13px; color: #475569;">Need sample NOC &amp; Rent Agreement drafts for your CA? Reply to this email or WhatsApp us at <a href="https://wa.me/919207189111">+91 92071 89111</a>.</p>
                </div>
              </div>
            `
          })
        }).catch(err => console.error("Failed to send GST checklist email:", err))
      );
    }

    // D. Send Automatic "Our Team Will Get In Touch" Confirmation Email to Every Enquiring / Callback Lead
    const leadEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const alreadySentLeadMagnet =
      body.leadMagnet === 'pricing_guide' ||
      body.leadMagnet === 'workspace_rate_card_and_sample_noc' ||
      body.leadMagnet === 'gst_checklist';
    const isDropOffEvent = String(body.source || '').toLowerCase().includes('checkout drop-off');

    if (resendApiKey && leadEmail.includes('@') && !alreadySentLeadMagnet && !isDropOffEvent) {
      const rawName = String(body.name || '').trim();
      const isGenericName =
        !rawName ||
        /^(quick callback lead|vo exit intent lead|exit intent warm lead|sample noc viewer|website lead)$/i.test(rawName);
      const greetingName = isGenericName ? 'there' : rawName;
      const cityInfo = String(body.location || 'Kerala & Coimbatore').trim();
      const reqInfo = String(body.requirement || 'Workspace / Virtual Office Enquiry').trim();

      promises.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: getResendFromHeader('WeeSpaces'),
            to: leadEmail,
            reply_to: notificationRecipients,
            subject: 'We’ve received your enquiry — WeeSpaces team will get in touch shortly!',
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
                <div style="background: #0a192f; color: #ffffff; padding: 24px 28px; border-radius: 12px 12px 0 0;">
                  <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #fca311; margin-bottom: 6px;">Enquiry Confirmed</div>
                  <h2 style="margin: 0; font-size: 22px; color: #ffffff;">Thank you for contacting WeeSpaces!</h2>
                </div>
                <div style="border: 1px solid #e2e8f0; border-top: none; padding: 26px 28px; border-radius: 0 0 12px 12px; background: #ffffff;">
                  <p style="margin-top: 0;">Hi <strong>${greetingName}</strong>,</p>
                  <p>We’ve received your request and our workspace &amp; compliance advisor will get in touch with you shortly (typically within <strong>15 minutes</strong> during business hours).</p>

                  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; margin: 20px 0; font-size: 13px;">
                    <div style="margin-bottom: 6px;"><strong>Preferred Location:</strong> ${cityInfo}</div>
                    <div style="margin-bottom: 6px;"><strong>Enquiry:</strong> ${reqInfo}</div>
                    ${body.phone ? `<div><strong>Callback Number:</strong> ${body.phone}</div>` : ''}
                  </div>

                  <p style="margin-bottom: 18px;">Need an immediate answer or want to view our rates right now?</p>

                  <div style="margin: 22px 0;">
                    <a href="https://wa.me/919207189111?text=${encodeURIComponent(`Hi WeeSpaces, I just submitted an enquiry for ${cityInfo}.`)}" style="background-color: #25D366; color: #ffffff; padding: 12px 20px; text-decoration: none; font-weight: 700; border-radius: 8px; display: inline-block; margin-right: 10px; margin-bottom: 10px; font-size: 13px;">Chat on WhatsApp</a>
                    <a href="https://www.weespaces.in/pricing-guide.pdf" style="background-color: #fca311; color: #0a192f; padding: 12px 20px; text-decoration: none; font-weight: 700; border-radius: 8px; display: inline-block; margin-bottom: 10px; font-size: 13px;">Download Pricing Guide (PDF)</a>
                  </div>

                  <p style="font-size: 13px; color: #475569; margin-bottom: 0;">
                    You can also call us directly at <strong>+91 92071 89111</strong> or simply reply to this email.<br/><br/>
                    Warm regards,<br/>
                    <strong>The WeeSpaces Team</strong><br/>
                    Kochi • Trivandrum • Calicut • Coimbatore
                  </p>
                </div>
              </div>
            `
          })
        }).catch(err => console.error("Failed to send lead auto-reply confirmation email:", err))
      );

      // E. Schedule +24h & +70h Automated Follow-Up Emails via Resend scheduled_at (within 72h Resend window)
      const followUp24h = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const followUp70h = new Date(Date.now() + 70 * 60 * 60 * 1000).toISOString();

      promises.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: getResendFromHeader('WeeSpaces Compliance'),
            to: leadEmail,
            reply_to: notificationRecipients,
            scheduled_at: followUp24h,
            subject: `For your CA: WeeSpaces ${cityInfo} Sample NOC & Rent Agreement`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
                <div style="background: #0a192f; color: #ffffff; padding: 22px 26px; border-radius: 12px 12px 0 0;">
                  <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #fca311; margin-bottom: 6px;">CA &amp; Compliance Review Pack</div>
                  <h2 style="margin: 0; font-size: 20px; color: #ffffff;">Share these sample documents with your CA</h2>
                </div>
                <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px 26px; border-radius: 0 0 12px 12px; background: #ffffff;">
                  <p style="margin-top: 0;">Hi <strong>${greetingName}</strong>,</p>
                  <p>Checking in on your <strong>${cityInfo}</strong> enquiry! Most founders like to share our sample GST &amp; MCA compliance documents with their CA before booking — here are the direct links:</p>
                  <ul style="padding-left: 18px; margin: 16px 0;">
                    <li style="margin-bottom: 8px;"><a href="https://www.weespaces.in/samples/sample-noc.pdf" style="color: #0a192f; font-weight: 700;">Download Sample Owner NOC (PDF)</a></li>
                    <li style="margin-bottom: 8px;"><a href="https://www.weespaces.in/samples/sample-rent-agreement.pdf" style="color: #0a192f; font-weight: 700;">Download Sample 6-Page Rent Agreement (PDF)</a></li>
                    <li style="margin-bottom: 8px;"><a href="https://www.weespaces.in/pricing-guide.pdf" style="color: #0a192f; font-weight: 700;">Download 2026–27 Workspace Pricing Guide (PDF)</a></li>
                  </ul>
                  <p>If your CA has any questions about GST field verification, door numbers, or signage, just reply directly to this email or WhatsApp us at <a href="https://wa.me/919207189111" style="color: #059669; font-weight: 700;">+91 92071 89111</a>.</p>
                  <p style="font-size: 13px; color: #475569; margin-bottom: 0;">Best regards,<br/><strong>The WeeSpaces Team</strong></p>
                </div>
              </div>
            `
          })
        }).catch(err => console.error("Failed to schedule 24h follow-up email:", err))
      );

      promises.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: getResendFromHeader('WeeSpaces'),
            to: leadEmail,
            reply_to: notificationRecipients,
            scheduled_at: followUp70h,
            subject: `Still need a ${cityInfo} office address? Lock it online in 2 mins`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a; line-height: 1.6;">
                <div style="background: #0a192f; color: #ffffff; padding: 22px 26px; border-radius: 12px 12px 0 0;">
                  <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #fca311; margin-bottom: 6px;">Quick Reminder</div>
                  <h2 style="margin: 0; font-size: 20px; color: #ffffff;">Your ${cityInfo} workspace &amp; GST docs in 48 hours</h2>
                </div>
                <div style="border: 1px solid #e2e8f0; border-top: none; padding: 24px 26px; border-radius: 0 0 12px 12px; background: #ffffff;">
                  <p style="margin-top: 0;">Hi <strong>${greetingName}</strong>,</p>
                  <p>Just a quick follow-up in case you're still finalizing your <strong>${cityInfo}</strong> Virtual Office or workspace. You can complete your booking online in 2 minutes (or reserve your rate with a <strong>₹1,999 Price-Lock Token</strong> credited 100% toward your plan).</p>
                  <div style="margin: 22px 0;">
                    <a href="https://www.weespaces.in/virtual-office#lead-form" style="background-color: #fca311; color: #0a192f; padding: 12px 22px; text-decoration: none; font-weight: 700; border-radius: 8px; display: inline-block; margin-right: 10px; margin-bottom: 10px; font-size: 13px;">Book Online Now</a>
                    <a href="https://wa.me/919207189111?text=${encodeURIComponent(`Hi WeeSpaces, I'd like to finalize my ${cityInfo} booking.`)}" style="background-color: #25D366; color: #ffffff; padding: 12px 22px; text-decoration: none; font-weight: 700; border-radius: 8px; display: inline-block; margin-bottom: 10px; font-size: 13px;">Message on WhatsApp</a>
                  </div>
                  <p style="font-size: 13px; color: #475569; margin-bottom: 0;">Already booked or spoke with our team? Simply ignore this note.<br/><br/>Warm regards,<br/><strong>The WeeSpaces Team</strong> • +91 92071 89111</p>
                </div>
              </div>
            `
          })
        }).catch(err => console.error("Failed to schedule 70h follow-up email:", err))
      );
    }

    // 3. Try forwarding to Growth OS
    const coworkingOsUrl = process.env.COWORKING_OS_URL;
    const apiKey = process.env.COWORKING_OS_API_KEY;

    if (coworkingOsUrl && apiKey) {
      promises.push(
        fetch(`${coworkingOsUrl}/api/leads/inbound`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify(body)
        }).catch(err => console.error("Growth OS push failed:", err))
      );
    } else {
      console.log("Skipping Growth OS: Missing COWORKING_OS_URL or API KEY");
    }

    // 4. Forward Lead event to Meta Conversions API (if META_CAPI_ACCESS_TOKEN is configured)
    const metaBrowserIds = typeof body.metaBrowserIds === 'object' && body.metaBrowserIds ? body.metaBrowserIds : {};
    promises.push(
      sendMetaCapiEvent({
        eventName: 'Lead',
        eventId: body.metaEventId || undefined,
        eventSourceUrl: metaBrowserIds.eventSourceUrl || body.pageUrl,
        userData: {
          email,
          phone,
          firstName: name,
          clientIp: ip,
          userAgent: request.headers.get('user-agent') || undefined,
          fbp: metaBrowserIds.fbp,
          fbc: metaBrowserIds.fbc,
        },
        customData: {
          contentName: body.requirement || 'Workspace Enquiry',
          contentCategory: body.location || 'Kerala',
        },
      })
    );

    // Wait for all external requests to complete before returning response
    await Promise.allSettled(promises);

    return NextResponse.json({ success: true }, { status: 201 });

  } catch (err: any) {
    console.error('Lead proxy error:', err);
    return NextResponse.json({ error: 'Internal Server Error', details: err.message }, { status: 500 });
  }
}
