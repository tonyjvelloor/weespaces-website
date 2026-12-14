import crypto from 'crypto';

const DEFAULT_META_PIXEL_ID = '980771594286515';

export type MetaCapiEventName = 'Lead' | 'InitiateCheckout' | 'Purchase' | 'Contact';

export interface MetaCapiParams {
  eventName: MetaCapiEventName;
  eventId?: string;
  eventSourceUrl?: string;
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    clientIp?: string;
    userAgent?: string;
    fbp?: string;
    fbc?: string;
  };
  customData?: {
    value?: number;
    currency?: string;
    contentName?: string;
    contentCategory?: string;
    orderId?: string;
  };
}

export function sha256Normalized(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

export function normalizePhoneForMeta(phone?: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildMetaUserData(userData?: MetaCapiParams['userData']): Record<string, any> {
  const result: Record<string, any> = {
    country: [sha256Normalized('in')],
  };

  if (!userData) return result;

  if (userData.email && userData.email.includes('@')) {
    result.em = [sha256Normalized(userData.email)];
  }

  const normalizedPhone = normalizePhoneForMeta(userData.phone);
  if (normalizedPhone.length >= 10) {
    result.ph = [sha256Normalized(normalizedPhone)];
  }

  if (userData.firstName) {
    const firstWord = userData.firstName.trim().split(/\s+/)[0];
    if (firstWord) {
      result.fn = [sha256Normalized(firstWord)];
    }
  }

  if (userData.clientIp && userData.clientIp !== 'unknown') {
    result.client_ip_address = userData.clientIp.split(',')[0].trim();
  }
  if (userData.userAgent) {
    result.client_user_agent = userData.userAgent;
  }
  if (userData.fbp) {
    result.fbp = userData.fbp;
  }
  if (userData.fbc) {
    result.fbc = userData.fbc;
  }

  return result;
}

export async function sendMetaCapiEvent(params: MetaCapiParams): Promise<{ sent: boolean; reason?: string }> {
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN;
  if (!accessToken) {
    return { sent: false, reason: 'missing_token' };
  }

  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || DEFAULT_META_PIXEL_ID;
  const testEventCode = process.env.META_CAPI_TEST_EVENT_CODE || process.env.META_TEST_EVENT_CODE;

  const payload: Record<string, any> = {
    data: [
      {
        event_name: params.eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: 'website',
        event_source_url: params.eventSourceUrl || 'https://www.weespaces.in/virtual-office',
        ...(params.eventId ? { event_id: params.eventId } : {}),
        user_data: buildMetaUserData(params.userData),
        ...(params.customData
          ? {
              custom_data: {
                currency: params.customData.currency || 'INR',
                ...(typeof params.customData.value === 'number' ? { value: params.customData.value } : {}),
                ...(params.customData.contentName ? { content_name: params.customData.contentName } : {}),
                ...(params.customData.contentCategory
                  ? { content_category: params.customData.contentCategory }
                  : {}),
                ...(params.customData.orderId ? { order_id: params.customData.orderId } : {}),
              },
            }
          : {}),
      },
    ],
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
  };

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(
        accessToken
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4000),
        body: JSON.stringify(payload),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[Meta CAPI] Event ${params.eventName} failed (${res.status}):`, errText);
      return { sent: false, reason: `http_${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.error(`[Meta CAPI] Event ${params.eventName} error:`, err);
    return { sent: false, reason: 'network_error' };
  }
}
