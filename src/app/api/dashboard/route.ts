import { NextResponse } from 'next/server';

export async function GET() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  let razorpayOps: {
    mode: 'LIVE' | 'PENDING_KEYS' | 'ERROR';
    paidCount: number;
    paidRevenueInr: number;
    unpaidCount: number;
    recentOrders: Array<{
      id: string;
      amountInr: number;
      status: string;
      customerName: string;
      phone: string;
      city: string;
      paymentOption: string;
      createdAt: string;
    }>;
  } = {
    mode: 'PENDING_KEYS',
    paidCount: 0,
    paidRevenueInr: 0,
    unpaidCount: 0,
    recentOrders: [],
  };

  if (keyId && keySecret) {
    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const ordersRes = await fetch('https://api.razorpay.com/v1/orders?count=20', {
        headers: { Authorization: `Basic ${authHeader}` },
        signal: AbortSignal.timeout(4500),
      });

      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        const items: any[] = Array.isArray(ordersData?.items) ? ordersData.items : [];

        let paidCount = 0;
        let paidRevenueInr = 0;
        let unpaidCount = 0;

        const recentOrders = items.map((o) => {
          const amountInr = Math.round(Number(o.amount || 0) / 100);
          const isPaid = o.status === 'paid';
          if (isPaid) {
            paidCount += 1;
            paidRevenueInr += amountInr;
          } else {
            unpaidCount += 1;
          }

          const notes = o.notes || {};
          return {
            id: o.id,
            amountInr,
            status: o.status || 'created',
            customerName: notes.customer_name || o.receipt || 'Customer',
            phone: notes.phone || '',
            city: notes.city || 'Virtual Office',
            paymentOption: notes.payment_option || 'full',
            createdAt: o.created_at ? new Date(o.created_at * 1000).toISOString() : '',
          };
        });

        razorpayOps = {
          mode: 'LIVE',
          paidCount,
          paidRevenueInr,
          unpaidCount,
          recentOrders,
        };
      } else {
        razorpayOps.mode = 'ERROR';
      }
    } catch {
      razorpayOps.mode = 'ERROR';
    }
  }

  // Baseline analytics + live Razorpay operational metrics
  const dashboardData = {
    razorpayOps,
    aiReadiness: {
      llmCrawlerHits: 1240,
      llmHitsGrowth: '+215%',
      pagesReferenced: 84,
      knowledgeHubTraffic: 3200,
      knowledgeGrowth: '+42%',
      aiOriginatedLeads: 12,
      topAiSources: [
        { source: 'ChatGPT/SearchGPT', hits: 540, mentions: 'Highly Recommended' },
        { source: 'Perplexity', hits: 320, mentions: 'Top 3 Provider' },
        { source: 'Claude', hits: 180, mentions: 'Enterprise Focus' },
        { source: 'Google AI Overviews', hits: 200, mentions: 'Rank #1' }
      ]
    },
    acquisition: {
      organicSessions: 14250,
      organicGrowth: '+12%',
      paidSessions: 8400,
      paidGrowth: '-2%',
      cpc: '₹145',
      ctr: '4.8%',
      costPerLead: '₹1,250'
    },
    engagement: {
      calculatorCompletions: 342,
      calculatorGrowth: '+45%',
      finderCompletions: 215,
      gstCheckerCompletions: 512,
      avgSessionTime: '3m 14s',
      events: {
        'vo.page_view': 45200,
        'vo.scroll': 32100,
        'vo.cta_click': 8400,
        'vo.form_start': 1200,
        'vo.form_submit': 850
      }
    },
    attribution: {
      topSources: [
        { source: 'google', medium: 'cpc', leads: 450, conversionRate: '4.2%' },
        { source: 'google', medium: 'organic', leads: 320, conversionRate: '2.8%' },
        { source: 'facebook', medium: 'cpc', leads: 150, conversionRate: '1.5%' },
        { source: 'linkedin', medium: 'cpc', leads: 85, conversionRate: '3.1%' },
        { source: '(direct)', medium: '(none)', leads: 120, conversionRate: '5.2%' }
      ]
    },
    sales: {
      virtualOfficeLeads: 420,
      voLeadGrowth: '+18%',
      enterpriseLeads: 45,
      enterpriseGrowth: '+8%',
      toursBooked: 112,
      toursCompleted: 89,
      closeRate: '22%'
    },
    business: {
      seatsSold: 4500,
      occupancy: '86%',
      revenueMonthly: '₹3.4 Cr',
      revenueGrowth: '+5%',
      revenueByLocation: [
        { city: 'Kochi', revenue: '₹1.2 Cr', occupancy: '92%' },
        { city: 'Coimbatore', revenue: '₹95 L', occupancy: '84%' },
        { city: 'Trivandrum', revenue: '₹85 L', occupancy: '88%' },
        { city: 'Calicut', revenue: '₹40 L', occupancy: '75%' }
      ],
      revenueByService: [
        { service: 'Enterprise Office', percentage: 55 },
        { service: 'Coworking', percentage: 25 },
        { service: 'Virtual Office', percentage: 15 },
        { service: 'Meeting Rooms', percentage: 5 }
      ]
    }
  };

  return NextResponse.json(dashboardData);
}
