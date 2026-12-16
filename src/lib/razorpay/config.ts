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
export type PlanTerm = '1yr' | '2yr' | 'bundle_kerala_cbe';
export type PromoCode = 'KERALA_NY_8999';
export type CheckoutAddonId = 'express_docs' | 'mail_forwarding';

export interface CheckoutAddon {
  id: CheckoutAddonId;
  title: string;
  subtitle: string;
  priceInr: number;
  badge: string;
}

export const CHECKOUT_ADDONS: CheckoutAddon[] = [
  {
    id: 'express_docs',
    title: 'Express 24-Hr Priority Docs',
    subtitle: 'Jump the queue — draft NOC & Agreement within 24 working hours',
    priceInr: 1500,
    badge: 'Fastest',
  },
  {
    id: 'mail_forwarding',
    title: 'Mail Forwarding & Call Alert Pack',
    subtitle: '1-year courier forwarding & instant WhatsApp/call reception alerts',
    priceInr: 2500,
    badge: 'Remote Friendly',
  },
];

export const BOOKING_HOLD_AMOUNT_INR = 1999;
export const KERALA_NY_8999_BASE_INR = 8999;

export function normalizeAddons(input?: unknown): CheckoutAddonId[] {
  if (!Array.isArray(input)) return [];
  const validIds = new Set<string>(CHECKOUT_ADDONS.map((a) => a.id));
  const unique = new Set<CheckoutAddonId>();
  for (const item of input) {
    const cleaned = String(item || '').trim().toLowerCase();
    if (validIds.has(cleaned)) unique.add(cleaned as CheckoutAddonId);
  }
  return Array.from(unique);
}

export function normalizePaymentOption(input?: string | null): PaymentOption {
  return (input || '').trim().toLowerCase() === 'booking_hold' ? 'booking_hold' : 'full';
}

export function normalizePlanTerm(input?: string | null): PlanTerm {
  const val = (input || '').trim().toLowerCase();
  if (val === '2yr') return '2yr';
  if (val === 'bundle_kerala_cbe') return 'bundle_kerala_cbe';
  return '1yr';
}

export function normalizePromoCode(input?: string | null): PromoCode | undefined {
  return (input || '').trim().toUpperCase() === 'KERALA_NY_8999' ? 'KERALA_NY_8999' : undefined;
}

export function isValidGSTIN(gstin: string): boolean {
  const cleaned = gstin.trim().toUpperCase();
  if (!cleaned) return true;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleaned);
}

export function calculateCheckoutQuote(
  cityInput?: string | null,
  paymentOptionInput?: string | null,
  planTermInput?: string | null,
  promoCodeInput?: string | null,
  addonsInput?: unknown
) {
  const plan = getVirtualOfficePlan(cityInput);
  const paymentOption = normalizePaymentOption(paymentOptionInput);
  const planTerm = normalizePlanTerm(planTermInput);
  const promoCode = normalizePromoCode(promoCodeInput);
  const selectedAddonIds = normalizeAddons(addonsInput);
  const selectedAddons = CHECKOUT_ADDONS.filter((a) => selectedAddonIds.includes(a.id));
  const addonsBaseInr = selectedAddons.reduce((sum, a) => sum + a.priceInr, 0);

  // Kerala-only ₹8,999/yr + GST Year-End / New Year Upgrade Sale
  const promoApplied = promoCode === 'KERALA_NY_8999' && plan.state === 'Kerala' && planTerm === '1yr';

  let planBaseInr = promoApplied ? KERALA_NY_8999_BASE_INR : plan.basePriceInr;
  let savingsInr = promoApplied ? plan.basePriceInr - KERALA_NY_8999_BASE_INR : 0;
  let termLabel = promoApplied
    ? 'Kerala Now-or-Never Offer (₹8,999/yr + GST)'
    : '1-Year Annual Plan';
  let effectiveHubLabel = plan.regionLabel;

  if (planTerm === '2yr') {
    const isCoimbatore = plan.slug === 'coimbatore';
    savingsInr = isCoimbatore ? 4000 : 2000;
    planBaseInr = plan.basePriceInr * 2 - savingsInr;
    termLabel = `2-Year Multi-Year Plan (Save ${formatINR(savingsInr)})`;
  } else if (planTerm === 'bundle_kerala_cbe') {
    savingsInr = 2500;
    planBaseInr = 10500 + 24000 - savingsInr; // 32000
    termLabel = `Kerala (${plan.slug === 'coimbatore' ? 'Kochi' : plan.name}) + Coimbatore Dual-State Bundle`;
    effectiveHubLabel = `${plan.slug === 'coimbatore' ? 'Kochi' : plan.name} (KL) + Coimbatore (TN)`;
  }

  const termBaseInr = planBaseInr + addonsBaseInr;
  const termGstInr = Math.round(termBaseInr * 0.18);
  const termTotalInr = termBaseInr + termGstInr;
  const addonsSummary = selectedAddons.map((a) => a.title).join(', ');

  if (paymentOption === 'booking_hold') {
    return {
      plan,
      planTerm,
      promoCode: promoApplied ? promoCode : undefined,
      promoApplied,
      selectedAddonIds,
      selectedAddons,
      addonsBaseInr,
      addonsSummary,
      termBaseInr,
      termGstInr,
      termTotalInr,
      savingsInr,
      termLabel,
      effectiveHubLabel,
      paymentOption,
      payableInr: BOOKING_HOLD_AMOUNT_INR,
      amountInPaise: BOOKING_HOLD_AMOUNT_INR * 100,
      balanceRemainingInr: Math.max(0, termTotalInr - BOOKING_HOLD_AMOUNT_INR),
      label: `Priority Price-Lock Token (${termLabel})`,
    };
  }

  return {
    plan,
    planTerm,
    promoCode: promoApplied ? promoCode : undefined,
    promoApplied,
    selectedAddonIds,
    selectedAddons,
    addonsBaseInr,
    addonsSummary,
    termBaseInr,
    termGstInr,
    termTotalInr,
    savingsInr,
    termLabel,
    effectiveHubLabel,
    paymentOption,
    payableInr: termTotalInr,
    amountInPaise: termTotalInr * 100,
    balanceRemainingInr: 0,
    label: `${termLabel}${addonsSummary ? ` + ${addonsSummary}` : ''} (incl. 18% GST)`,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
