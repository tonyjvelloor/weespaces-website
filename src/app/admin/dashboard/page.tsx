'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Users, Target, Activity, MapPin, Building2, TrendingUp, Bot, Sparkles, CreditCard, MessageCircle } from 'lucide-react';

export default function RevenueDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/dashboard');
        const json = await res.json();
        setData(json);
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) return <h1 className="min-h-screen bg-gray-50 flex items-center justify-center text-navy font-bold text-2xl">Loading Revenue OS...</h1>;
  if (!data) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-red-500 font-bold text-2xl">Failed to load data.</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12 font-sans">
       <div className="max-w-7xl mx-auto">
          <header className="mb-12 flex justify-between items-end">
             <div>
                <h1 className="text-4xl font-black text-navy mb-2">Revenue & Authority OS</h1>
                <p className="text-gray-500 font-medium">Real-time Marketing, Sales, and Operational metrics.</p>
             </div>
             <div className="flex flex-wrap items-center gap-3">
                <a href="/admin/quick-pay" className="px-4 py-2 bg-accent text-navy rounded-lg font-black text-sm shadow-sm hover:bg-accent-light flex items-center gap-2">
                   <CreditCard className="w-4 h-4" /> Quick-Pay Link
                </a>
                <a href="/admin/link-engine" className="px-4 py-2 bg-navy text-white rounded-lg font-bold text-sm shadow-sm hover:bg-navy/90 flex items-center gap-2">
                   <Sparkles className="w-4 h-4" /> Link Engine
                </a>
                <div className="bg-white px-4 py-2 rounded-lg border border-gray-200 shadow-sm font-bold text-sm text-gray-700">
                   Last Updated: Just now
                </div>
             </div>
          </header>

          {/* LIVE RAZORPAY CHECKOUT & RECOVERY */}
          <section className="mb-12">
             <div className="flex items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                   <CreditCard className="w-6 h-6 text-accent" />
                   <h2 className="text-2xl font-bold text-navy">Razorpay Live Checkout &amp; Drop-Off Recovery</h2>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                   data.razorpayOps?.mode === 'LIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                }`}>
                   {data.razorpayOps?.mode === 'LIVE' ? 'Live Razorpay Feed' : 'Awaiting Razorpay Keys'}
                </span>
             </div>

             {data.razorpayOps?.mode === 'LIVE' ? (
                <div className="space-y-6">
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <KpiCard label="Recent Paid Orders" value={data.razorpayOps.paidCount} highlight />
                      <KpiCard label="Recent Collected" value={`₹${Number(data.razorpayOps.paidRevenueInr || 0).toLocaleString('en-IN')}`} />
                      <KpiCard label="Unpaid Checkouts (Follow Up)" value={data.razorpayOps.unpaidCount} />
                   </div>
                   {data.razorpayOps.recentOrders?.length > 0 && (
                      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
                         <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                               <tr>
                                  <th className="p-4">Customer</th>
                                  <th className="p-4">Hub</th>
                                  <th className="p-4">Amount</th>
                                  <th className="p-4">Status</th>
                                  <th className="p-4">Action</th>
                               </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                               {data.razorpayOps.recentOrders.slice(0, 10).map((ord: any) => (
                                  <tr key={ord.id}>
                                     <td className="p-4 font-bold text-navy">
                                        {ord.customerName}
                                        {ord.phone && <div className="text-xs font-normal text-gray-500">{ord.phone}</div>}
                                     </td>
                                     <td className="p-4 text-gray-700">{ord.city}</td>
                                     <td className="p-4 font-black text-navy">₹{Number(ord.amountInr).toLocaleString('en-IN')}</td>
                                     <td className="p-4">
                                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                           ord.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                        }`}>
                                           {ord.status}
                                        </span>
                                     </td>
                                     <td className="p-4">
                                        {ord.status !== 'paid' && ord.phone ? (
                                           <a
                                              href={`https://wa.me/${ord.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${ord.customerName}, we noticed your WeeSpaces ${ord.city} Virtual Office checkout wasn't completed. Would you like help completing it or a sample NOC draft?`)}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                                           >
                                              <MessageCircle className="w-3.5 h-3.5" /> Follow Up
                                           </a>
                                        ) : (
                                           <span className="text-xs text-gray-400 font-mono">{ord.id}</span>
                                        )}
                                     </td>
                                  </tr>
                               ))}
                            </tbody>
                         </table>
                      </div>
                   )}
                </div>
             ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                   <div>
                      <h3 className="font-bold text-amber-900">Razorpay Keys Pending</h3>
                      <p className="text-sm text-amber-800 mt-1">
                         Once <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> are added in your environment, live paid orders and unpaid checkout drop-offs will appear here automatically.
                      </p>
                   </div>
                   <a href="/admin/quick-pay" className="px-4 py-2.5 bg-navy text-white rounded-xl font-bold text-xs shrink-0 text-center">
                      Open Quick-Pay Tool
                   </a>
                </div>
             )}
          </section>

          {/* ACQUISITION */}
          <section className="mb-12">
             <div className="flex items-center gap-3 mb-6">
                <Target className="w-6 h-6 text-accent" />
                <h2 className="text-2xl font-bold text-navy">Acquisition & Marketing</h2>
             </div>
             <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <KpiCard label="Organic Sessions" value={data.acquisition.organicSessions.toLocaleString()} growth={data.acquisition.organicGrowth} />
                <KpiCard label="Paid Sessions" value={data.acquisition.paidSessions.toLocaleString()} growth={data.acquisition.paidGrowth} />
                <KpiCard label="Avg. CPC" value={data.acquisition.cpc} />
                <KpiCard label="Blended CTR" value={data.acquisition.ctr} />
                <KpiCard label="Cost Per Lead" value={data.acquisition.costPerLead} highlight />
             </div>
          </section>

          {/* AI READINESS */}
          <section className="mb-12">
             <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-6 h-6 text-accent" />
                <h2 className="text-2xl font-bold text-navy">AI Search & GEO Readiness</h2>
             </div>
             
             <div className="grid md:grid-cols-4 gap-4 mb-8">
                <KpiCard label="LLM Crawler Hits" value={data.aiReadiness.llmCrawlerHits.toLocaleString()} growth={data.aiReadiness.llmHitsGrowth} highlight />
                <KpiCard label="Pages Referenced" value={data.aiReadiness.pagesReferenced} />
                <KpiCard label="Knowledge Hub Traffic" value={data.aiReadiness.knowledgeHubTraffic.toLocaleString()} growth={data.aiReadiness.knowledgeGrowth} />
                <KpiCard label="AI-Originated Leads" value={data.aiReadiness.aiOriginatedLeads} />
             </div>

             <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
                <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><Bot className="w-5 h-5 text-gray-400" /> Top AI Sources</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                   {data.aiReadiness.topAiSources.map((source: any, i: number) => (
                      <div key={i} className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex flex-col justify-between">
                         <div className="font-bold text-navy mb-4">{source.source}</div>
                         <div>
                            <div className="text-3xl font-black text-navy">{source.hits} <span className="text-sm font-normal text-gray-500">hits</span></div>
                            <div className="text-xs font-bold uppercase tracking-wider text-accent mt-2 bg-accent/10 inline-block px-2 py-1 rounded">{source.mentions}</div>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          </section>

          {/* ENGAGEMENT */}
          <section className="mb-12">
             <div className="flex items-center gap-3 mb-6">
                <Activity className="w-6 h-6 text-accent" />
                <h2 className="text-2xl font-bold text-navy">Tool Engagement & Qualification</h2>
             </div>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <KpiCard label="Calculator Completions" value={data.engagement.calculatorCompletions} growth={data.engagement.calculatorGrowth} />
                <KpiCard label="Finder Completions" value={data.engagement.finderCompletions} />
                <KpiCard label="GST Checker Completions" value={data.engagement.gstCheckerCompletions} />
                <KpiCard label="Avg. Session Time" value={data.engagement.avgSessionTime} />
             </div>
          </section>

          {/* SALES */}
          <section className="mb-12">
             <div className="flex items-center gap-3 mb-6">
                <Users className="w-6 h-6 text-accent" />
                <h2 className="text-2xl font-bold text-navy">Sales Pipeline</h2>
             </div>
             <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <KpiCard label="Virtual Office Leads" value={data.sales.virtualOfficeLeads} growth={data.sales.voLeadGrowth} />
                <KpiCard label="Enterprise Leads" value={data.sales.enterpriseLeads} growth={data.sales.enterpriseGrowth} highlight />
                <KpiCard label="Tours Booked" value={data.sales.toursBooked} />
                <KpiCard label="Tours Completed" value={data.sales.toursCompleted} />
                <KpiCard label="Lead to Close Rate" value={data.sales.closeRate} />
             </div>
          </section>

          {/* BUSINESS / REVENUE */}
          <section className="mb-12">
             <div className="flex items-center gap-3 mb-6">
                <BarChart3 className="w-6 h-6 text-accent" />
                <h2 className="text-2xl font-bold text-navy">Business Operations</h2>
             </div>
             
             <div className="grid md:grid-cols-4 gap-4 mb-8">
                <KpiCard label="Total Seats Sold" value={data.business.seatsSold.toLocaleString()} />
                <KpiCard label="Portfolio Occupancy" value={data.business.occupancy} />
                <KpiCard label="Monthly Recurring Revenue" value={data.business.revenueMonthly} growth={data.business.revenueGrowth} highlight />
             </div>

             <div className="grid lg:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
                   <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><MapPin className="w-5 h-5 text-gray-400" /> Revenue by Location</h3>
                   <div className="space-y-4">
                      {data.business.revenueByLocation.map((loc: any, i: number) => (
                         <div key={i} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                            <div>
                               <div className="font-bold text-navy">{loc.city}</div>
                               <div className="text-xs text-gray-500 uppercase tracking-wider font-bold">Occupancy: {loc.occupancy}</div>
                            </div>
                            <div className="font-black text-xl text-green-600">{loc.revenue}</div>
                         </div>
                      ))}
                   </div>
                </div>

                <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
                   <h3 className="font-bold text-navy mb-6 flex items-center gap-2"><Building2 className="w-5 h-5 text-gray-400" /> Revenue by Service</h3>
                   <div className="space-y-4">
                      {data.business.revenueByService.map((svc: any, i: number) => (
                         <div key={i} className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
                            <div className="font-bold text-navy">{svc.service}</div>
                            <div className="flex items-center gap-4">
                               <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div className="h-full bg-accent" style={{ width: `${svc.percentage}%` }}></div>
                               </div>
                               <div className="font-black text-gray-900 w-12 text-right">{svc.percentage}%</div>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>
             </div>
          </section>
       </div>
    </div>
  );
}

function KpiCard({ label, value, growth, highlight }: { label: string, value: string | number, growth?: string, highlight?: boolean }) {
   return (
      <div className={`p-6 rounded-2xl border ${highlight ? 'bg-navy text-white border-navy shadow-lg' : 'bg-white text-navy border-gray-200 shadow-sm'} flex flex-col justify-between`}>
         <div className={`text-xs font-bold uppercase tracking-wider mb-4 ${highlight ? 'text-white/60' : 'text-gray-500'}`}>{label}</div>
         <div className="flex items-end justify-between">
            <div className={`text-3xl font-black ${highlight && typeof value === 'string' && value.includes('₹') ? 'text-accent' : ''}`}>{value}</div>
            {growth && (
               <div className={`text-sm font-bold flex items-center gap-1 ${growth.startsWith('+') ? 'text-green-500' : 'text-red-500'}`}>
                  {growth.startsWith('+') ? <TrendingUp className="w-4 h-4" /> : null}
                  {growth}
               </div>
            )}
         </div>
      </div>
   );
}
