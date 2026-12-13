export interface VirtualOfficeCityPlan {
  slug: 'kochi' | 'trivandrum' | 'calicut' | 'coimbatore';
  name: string;
  regionLabel: string;
  state: 'Kerala' | 'Tamil Nadu';
  hubSubtitle: string;
  basePriceInr: number;
  gstRatePercent: number;
  gstAmountInr: number;
  totalPriceInr: number;
  amountInPaise: number;
  monthlyEquivalentInr: number;
}

export const VIRTUAL_OFFICE_PLANS: Record<string, VirtualOfficeCityPlan> = {
  kochi: {
    slug: 'kochi',
    name: 'Kochi',
    regionLabel: 'Kochi (Ernakulam · Kakkanad)',
    state: 'Kerala',
    hubSubtitle: 'Bose Nagar, Kadavanthra / MG Road & Infopark Corridor',
    basePriceInr: 10500,
    gstRatePercent: 18,
    gstAmountInr: 1890,
    totalPriceInr: 12390,
    amountInPaise: 1239000,
    monthlyEquivalentInr: 875,
  },
  trivandrum: {
    slug: 'trivandrum',
    name: 'Trivandrum',
    regionLabel: 'Trivandrum (Pattom · Technopark)',
    state: 'Kerala',
    hubSubtitle: 'Relcon Plaza, Pattom / Technopark Corridor',
    basePriceInr: 10500,
    gstRatePercent: 18,
    gstAmountInr: 1890,
    totalPriceInr: 12390,
    amountInPaise: 1239000,
    monthlyEquivalentInr: 875,
  },
  calicut: {
    slug: 'calicut',
    name: 'Calicut',
    regionLabel: 'Calicut (Kozhikode · Cyberpark)',
    state: 'Kerala',
    hubSubtitle: 'Neeloth Plaza, East Nadakkave / Cyberpark Zone',
    basePriceInr: 10500,
    gstRatePercent: 18,
    gstAmountInr: 1890,
    totalPriceInr: 12390,
    amountInPaise: 1239000,
    monthlyEquivalentInr: 875,
  },
  coimbatore: {
    slug: 'coimbatore',
    name: 'Coimbatore',
    regionLabel: 'Coimbatore (Tamil Nadu)',
    state: 'Tamil Nadu',
    hubSubtitle: 'Civil Aerodrome Post / Saravanampatti & TIDEL Park Zone',
    basePriceInr: 24000,
    gstRatePercent: 18,
    gstAmountInr: 4320,
    totalPriceInr: 28320,
    amountInPaise: 2832000,
    monthlyEquivalentInr: 2000,
  },
};

export const VO_PURPOSES = [
  'GST Registration (New / Amendment)',
  'Company Incorporation (Pvt Ltd / LLP / OPC)',
  'Amazon / Flipkart APoB Expansion',
  'Business Address & Mail Handling',
] as const;

export function getVirtualOfficePlan(cityInput?: string | null): VirtualOfficeCityPlan {
  const normalized = (cityInput || '').trim().toLowerCase();
  if (normalized === 'ernakulam' || normalized === 'kochi') {
    return VIRTUAL_OFFICE_PLANS.kochi;
  }
  if (normalized === 'thiruvananthapuram' || normalized === 'trivandrum') {
    return VIRTUAL_OFFICE_PLANS.trivandrum;
  }
  if (normalized === 'kozhikode' || normalized === 'calicut') {
    return VIRTUAL_OFFICE_PLANS.calicut;
  }
  if (normalized === 'coimbatore') {
    return VIRTUAL_OFFICE_PLANS.coimbatore;
  }
  return VIRTUAL_OFFICE_PLANS.kochi;
}

export type PaymentOption = 'full' | 'booking_hold';

export const BOOKING_HOLD_AMOUNT_INR = 1999;

export function normalizePaymentOption(input?: string | null): PaymentOption {
  return (input || '').trim().toLowerCase() === 'booking_hold' ? 'booking_hold' : 'full';
}

export function isValidGSTIN(gstin: string): boolean {
  const cleaned = gstin.trim().toUpperCase();
  if (!cleaned) return true;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleaned);
}

export function calculateCheckoutQuote(
  cityInput?: string | null,
  paymentOptionInput?: string | null
) {
  const plan = getVirtualOfficePlan(cityInput);
  const paymentOption = normalizePaymentOption(paymentOptionInput);

  if (paymentOption === 'booking_hold') {
    return {
      plan,
      paymentOption,
      payableInr: BOOKING_HOLD_AMOUNT_INR,
      amountInPaise: BOOKING_HOLD_AMOUNT_INR * 100,
      balanceRemainingInr: Math.max(0, plan.totalPriceInr - BOOKING_HOLD_AMOUNT_INR),
      label: 'Priority Address Hold (Refundable Deposit)',
    };
  }

  return {
    plan,
    paymentOption,
    payableInr: plan.totalPriceInr,
    amountInPaise: plan.amountInPaise,
    balanceRemainingInr: 0,
    label: 'Full Annual Plan (incl. 18% GST)',
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
