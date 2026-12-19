export interface TrackingEvent {
  event: string;
  content?: Record<string, any>;
  marketing?: Record<string, any>;
  session?: Record<string, any>;
  technical?: Record<string, any>;
  [key: string]: any;
}

/**
 * Standardize event names based on user modifications.
 */
export const EventNames = {
  PAGE_VIEW: 'vo.page_view',
  SCROLL: 'vo.scroll',
  CTA_CLICK: 'vo.cta_click',
  FORM_VIEW: 'vo.form_view',
  FORM_START: 'vo.form_start',
  FORM_SUBMIT: 'vo.form_submit',
  CALCULATOR_START: 'vo.calculator_start',
  CALCULATOR_COMPLETE: 'vo.calculator_complete',
  FINDER_START: 'vo.finder_start',
  FINDER_COMPLETE: 'vo.finder_complete',
  WHATSAPP_GATE_VIEW: 'vo.whatsapp_gate_view',
  WHATSAPP_GATE_START: 'vo.whatsapp_gate_start',
  WHATSAPP_GATE_SUBMIT: 'vo.whatsapp_gate_submit',
  WHATSAPP_GATE_SKIP: 'vo.whatsapp_gate_skip',
  WHATSAPP_REDIRECT: 'vo.whatsapp_redirect'
};

/**
 * Storage utility to split session/local storage
 */
export const TrackingStorage = {
  // Session storage for current session parameters (UTMs, Referrer, Session ID)
  getSessionData: () => {
    if (typeof window === 'undefined') return {};
    try {
      const data = sessionStorage.getItem('weespaces_tracking_session');
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  },
  setSessionData: (data: Record<string, any>) => {
    if (typeof window === 'undefined') return;
    try {
      const current = TrackingStorage.getSessionData();
      sessionStorage.setItem('weespaces_tracking_session', JSON.stringify({ ...current, ...data }));
    } catch {}
  },

  // Local storage for returning visitors, preferences (Consent dependent)
  getLocalData: () => {
    if (typeof window === 'undefined') return {};
    try {
      const data = localStorage.getItem('weespaces_tracking_local');
      return data ? JSON.parse(data) : {};
    } catch {
      return {};
    }
  },
  setLocalData: (data: Record<string, any>) => {
    if (typeof window === 'undefined') return;
    try {
      const current = TrackingStorage.getLocalData();
      localStorage.setItem('weespaces_tracking_local', JSON.stringify({ ...current, ...data }));
    } catch {}
  },

  // Customer Journey Timeline
  logJourneyEvent: (event: string, pageUrl: string) => {
    if (typeof window === 'undefined') return;
    try {
      const journey = TrackingStorage.getSessionData().journey || [];
      journey.push({
        event,
        pageUrl,
        timestamp: new Date().toISOString()
      });
      TrackingStorage.setSessionData({ journey });
    } catch {}
  }
};

/**
 * Generates a session ID if one doesn't exist
 */
const getOrInitializeSessionId = () => {
  const sessionData = TrackingStorage.getSessionData();
  if (!sessionData.sessionId) {
    const newId = 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    TrackingStorage.setSessionData({ sessionId: newId, startedAt: new Date().toISOString() });
    return newId;
  }
  return sessionData.sessionId;
};

/**
 * Core tracking payload builder
 */
const pushStructuredEvent = (eventName: string, customPayload: Partial<TrackingEvent> = {}) => {
  if (typeof window === 'undefined') return;

  const sessionData = TrackingStorage.getSessionData();
  const localData = TrackingStorage.getLocalData();

  // Ensure session ID
  const sessionId = getOrInitializeSessionId();

  // Combine Marketing Data (UTMs + Click IDs)
  const marketingData = {
    utm_source: sessionData.utm_source,
    utm_medium: sessionData.utm_medium,
    utm_campaign: sessionData.utm_campaign,
    utm_term: sessionData.utm_term,
    utm_content: sessionData.utm_content,
    utm_id: sessionData.utm_id,
    gclid: sessionData.gclid,
    fbclid: sessionData.fbclid,
    msclkid: sessionData.msclkid,
    ttclid: sessionData.ttclid,
    referrer: sessionData.referrer,
    ...customPayload.marketing
  };

  // Session Data
  const currentSession = {
    id: sessionId,
    startedAt: sessionData.startedAt,
    returning: !!localData.hasVisitedBefore,
    ...customPayload.session
  };

  // Technical Data
  const technical = {
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
    ...customPayload.technical
  };

  const payload: TrackingEvent = {
    event: eventName,
    content: customPayload.content || {},
    marketing: marketingData,
    session: currentSession,
    technical: technical,
  };

  // Push to GTM
  (window as any).dataLayer = (window as any).dataLayer || [];
  (window as any).dataLayer.push(payload);

  // Log to Journey Timeline
  TrackingStorage.logJourneyEvent(eventName, window.location.href);

  // Set Returning Visitor Flag
  if (!localData.hasVisitedBefore) {
    TrackingStorage.setLocalData({ hasVisitedBefore: true, firstVisit: new Date().toISOString() });
  }
};

/**
 * Google Ads & Multi-Channel Conversion Tracking
 */
let lastConversionTimestamp = 0;

export interface ConversionOptions {
  eventLabel?: string;
  source?: string;
  value?: number;
  currency?: string;
  skipGoogleAdsLead?: boolean;
  [key: string]: any;
}

/**
 * Fires conversion events cleanly across Google Ads, GA4, GTM, and Meta Pixel.
 * Casual button taps (floating WhatsApp / tel clicks) should pass skipGoogleAdsLead: true
 * so Google Smart Bidding optimizes for real form leads & purchases, not free clicks.
 */
export const fireGoogleAdsConversion = (options: ConversionOptions = {}) => {
  if (typeof window === 'undefined') return;

  const now = Date.now();
  if (now - lastConversionTimestamp < 2000) {
    return;
  }
  lastConversionTimestamp = now;

  const {
    eventLabel = 'WhatsApp Lead',
    source = 'whatsapp_click',
    value = 1.0,
    currency = 'INR',
    skipGoogleAdsLead = false,
    ...rest
  } = options;

  // Ensure dataLayer exists
  (window as any).dataLayer = (window as any).dataLayer || [];

  // Ensure window.gtag exists
  if (typeof (window as any).gtag !== 'function') {
    (window as any).gtag = function () {
      (window as any).dataLayer.push(arguments);
    };
  }

  const isLowIntentTap =
    skipGoogleAdsLead ||
    source === 'floating_widget' ||
    source === 'whatsapp_click' ||
    eventLabel === 'whatsapp_click';

  if (isLowIntentTap) {
    // Log engagement event without polluting Google Ads Primary lead/purchase Smart Bidding
    try {
      (window as any).gtag('event', 'whatsapp_click', {
        event_category: 'Engagement',
        event_label: eventLabel,
        source,
        ...rest,
      });
    } catch {}
    (window as any).dataLayer.push({
      event: 'whatsapp_click',
      event_label: eventLabel,
      source,
    });
    if (typeof (window as any).fbq === 'function') {
      try {
        (window as any).fbq('track', 'Contact', { content_name: eventLabel });
      } catch {}
    }
    return;
  }

  // 1. Google Ads Conversion Event for Smart Bidding (verified lead / callback / checkout)
  try {
    (window as any).gtag('event', 'conversion', {
      send_to: 'AW-11477720476/9J3rCNmWrIsZEJy7gOEq',
      value: value,
      currency: currency,
      ...rest,
    });
  } catch (err) {
    console.error('Failed to dispatch Google Ads conversion:', err);
  }

  // 2. GA4 standard generate_lead event
  try {
    (window as any).gtag('event', 'generate_lead', {
      event_category: 'Leads',
      event_label: eventLabel,
      source: source,
      value: value,
      currency: currency,
    });
  } catch (err) {
    console.error('Failed to dispatch GA4 lead event:', err);
  }

  // 3. Push to GTM dataLayer for custom tags/triggers
  (window as any).dataLayer.push({
    event: 'whatsapp_conversion',
    conversion_id: 'AW-11477720476',
    conversion_label: '9J3rCNmWrIsZEJy7gOEq',
    event_label: eventLabel,
    source: source,
    value: value,
    currency: currency,
  });

  // 4. Meta Pixel Contact/Lead fallback
  if (typeof (window as any).fbq === 'function') {
    try {
      (window as any).fbq('track', 'Contact', { content_name: eventLabel });
    } catch {}
  }
};

export const getMetaBrowserIds = (): { fbp?: string; fbc?: string; eventSourceUrl?: string } => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return {};
  const cookies = document.cookie.split(';').reduce<Record<string, string>>((acc, item) => {
    const [k, ...v] = item.trim().split('=');
    if (k && v.length > 0) acc[k] = decodeURIComponent(v.join('='));
    return acc;
  }, {});

  let fbc = cookies._fbc;
  if (!fbc && window.location.search) {
    const fbclid = new URLSearchParams(window.location.search).get('fbclid');
    if (fbclid) {
      fbc = `fb.1.${Date.now()}.${fbclid}`;
    }
  }

  return {
    fbp: cookies._fbp || undefined,
    fbc: fbc || undefined,
    eventSourceUrl: window.location.href,
  };
};

export const fireMetaInitiateCheckout = (params: {
  eventId: string;
  value: number;
  city: string;
  purpose?: string;
}) => {
  if (typeof window === 'undefined') return;
  if (typeof (window as any).fbq === 'function') {
    try {
      (window as any).fbq(
        'track',
        'InitiateCheckout',
        {
          value: params.value,
          currency: 'INR',
          content_name: `Virtual Office ${params.city}`,
          content_category: params.purpose || 'GST / MCA Registration',
          content_type: 'product',
        },
        { eventID: params.eventId }
      );
    } catch {}
  }
};

export const fireMetaLead = (params: {
  eventId: string;
  value?: number;
  city: string;
  purpose?: string;
}) => {
  if (typeof window === 'undefined') return;
  if (typeof (window as any).fbq === 'function') {
    try {
      (window as any).fbq(
        'track',
        'Lead',
        {
          ...(typeof params.value === 'number' ? { value: params.value, currency: 'INR' } : {}),
          content_name: `Virtual Office ${params.city}`,
          content_category: params.purpose || 'GST / MCA Registration',
        },
        { eventID: params.eventId }
      );
    } catch {}
  }
};

/**
 * Fires verified Razorpay purchase conversion events across Google Ads, GA4, GTM, and Meta Pixel.
 * Set NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_SEND_TO to a dedicated Google Ads Purchase conversion
 * label (e.g. "AW-11477720476/XXXX") so Smart Bidding separates cash purchases from lead clicks.
 */
export const fireRazorpayPurchaseConversion = (params: {
  orderId: string;
  paymentId: string;
  value: number;
  city: string;
  purpose?: string;
  metaEventId?: string;
}) => {
  if (typeof window === 'undefined') return;

  // Deduplicate across inline Razorpay handler and /landing/thank-you backup hook
  const dedupKey = `vo_purchase_fired_${params.paymentId}`;
  try {
    if (params.paymentId && sessionStorage.getItem(dedupKey) === '1') {
      return;
    }
    if (params.paymentId) {
      sessionStorage.setItem(dedupKey, '1');
    }
  } catch {}

  const purchaseSendTo = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_SEND_TO || '';

  (window as any).dataLayer = (window as any).dataLayer || [];
  if (typeof (window as any).gtag !== 'function') {
    (window as any).gtag = function () {
      (window as any).dataLayer.push(arguments);
    };
  }

  // 1. Direct Google Ads Purchase conversion (if dedicated AW-11477720476/LABEL env var is configured)
  if (purchaseSendTo) {
    try {
      (window as any).gtag('event', 'conversion', {
        send_to: purchaseSendTo,
        value: params.value,
        currency: 'INR',
        transaction_id: params.paymentId,
      });
    } catch (err) {
      console.error('Failed to dispatch Google Ads purchase conversion:', err);
    }
  }

  // 2. GA4 G-89N19DEH2N standard purchase event (feeds Google Ads imported conversion action 7639735190)
  try {
    (window as any).gtag('event', 'purchase', {
      send_to: 'G-89N19DEH2N',
      transaction_id: params.paymentId,
      value: params.value,
      currency: 'INR',
      items: [
        {
          item_id: `vo_${params.city.toLowerCase()}`,
          item_name: `Virtual Office - ${params.city}`,
          item_category: params.purpose || 'GST / MCA Registration',
          price: params.value,
          quantity: 1,
        },
      ],
    });
  } catch (err) {
    console.error('Failed to dispatch GA4 purchase event:', err);
  }

  // 3. Push to GTM dataLayer (GTM-N4W8NLQW)
  (window as any).dataLayer.push({
    event: 'vo_purchase_complete',
    purchase_conversion_send_to: purchaseSendTo || undefined,
    order_id: params.orderId,
    payment_id: params.paymentId,
    value: params.value,
    currency: 'INR',
    city: params.city,
    purpose: params.purpose,
  });

  // 4. Meta Pixel Purchase fallback (deduplicated with CAPI via eventID)
  if (typeof (window as any).fbq === 'function') {
    try {
      (window as any).fbq(
        'track',
        'Purchase',
        {
          value: params.value,
          currency: 'INR',
          content_name: `Virtual Office ${params.city}`,
          content_type: 'product',
        },
        { eventID: params.metaEventId || `purchase_${params.paymentId}` }
      );
    } catch {}
  }
};

/**
 * Marketing SDK Methods
 */
export const track = {
  page: (contentContext: Record<string, any>) => {
    pushStructuredEvent(EventNames.PAGE_VIEW, { content: contentContext });
  },
  scroll: (depth: number, contentContext: Record<string, any>) => {
    pushStructuredEvent(EventNames.SCROLL, { content: { ...contentContext, depth } });
  },
  form: (step: 'view' | 'start' | 'submit', contentContext: Record<string, any>, leadData?: Record<string, any>) => {
    const eventName = step === 'view' ? EventNames.FORM_VIEW : step === 'start' ? EventNames.FORM_START : EventNames.FORM_SUBMIT;
    const payload = {
      content: contentContext,
      lead: leadData
    };
    pushStructuredEvent(eventName, payload);

    // Fire hardcoded ad conversions only on successful genuine submit
    if (step === 'submit' && typeof window !== 'undefined') {
      fireGoogleAdsConversion({
        eventLabel: contentContext?.form_name || 'form_submit',
        source: 'form_submit',
      });
      if (typeof (window as any).fbq !== 'undefined') {
        (window as any).fbq('track', 'Lead');
      }
    }
  },
  cta: (ctaName: string, destinationUrl: string, contentContext?: Record<string, any>) => {
    pushStructuredEvent(EventNames.CTA_CLICK, { 
      content: { ...contentContext, ctaName, destinationUrl } 
    });

    // Route casual WhatsApp clicks to engagement tracking; only actual gate submits count as Google Ads leads
    if (
      ctaName === 'whatsapp_click' ||
      ctaName === EventNames.WHATSAPP_REDIRECT ||
      ctaName === EventNames.WHATSAPP_GATE_SUBMIT ||
      (destinationUrl && destinationUrl.includes('wa.me'))
    ) {
      fireGoogleAdsConversion({
        eventLabel: ctaName,
        source: contentContext?.button_position || 'whatsapp_cta',
        skipGoogleAdsLead: ctaName !== EventNames.WHATSAPP_GATE_SUBMIT,
        ...contentContext,
      });
    }
  },
  whatsappConversion: (options?: ConversionOptions) => {
    fireGoogleAdsConversion(options);
  },
  calculator: (action: 'start' | 'complete', data: Record<string, any>) => {
    pushStructuredEvent(action === 'start' ? EventNames.CALCULATOR_START : EventNames.CALCULATOR_COMPLETE, { content: data });
  },
  finder: (action: 'start' | 'complete', data: Record<string, any>) => {
    pushStructuredEvent(action === 'start' ? EventNames.FINDER_START : EventNames.FINDER_COMPLETE, { content: data });
  },
  // Get raw attribution data for backend APIs
  getAttributionPayload: (contentContext: Record<string, any>) => {
    const sessionData = TrackingStorage.getSessionData();
    const localData = TrackingStorage.getLocalData();
    const sessionId = getOrInitializeSessionId();

    return {
      content: contentContext,
      marketing: {
        utm_source: sessionData.utm_source,
        utm_medium: sessionData.utm_medium,
        utm_campaign: sessionData.utm_campaign,
        utm_term: sessionData.utm_term,
        utm_content: sessionData.utm_content,
        utm_id: sessionData.utm_id,
        gclid: sessionData.gclid,
        fbclid: sessionData.fbclid,
        msclkid: sessionData.msclkid,
        ttclid: sessionData.ttclid,
        referrer: sessionData.referrer
      },
      session: {
        id: sessionId,
        startedAt: sessionData.startedAt,
        returning: !!localData.hasVisitedBefore,
        journey: sessionData.journey || []
      },
      technical: {
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        timestamp: new Date().toISOString()
      }
    };
  }
};
