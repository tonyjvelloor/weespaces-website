"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { track } from '@/lib/tracking';
import MagneticButton from '@/components/ui/MagneticButton';

export default function LeadForm({ branch = "", source: defaultSource, hidePricing, pageType = 'unknown', pageSlug = 'unknown', defaultRequirement = '' }: { branch?: string, source?: string, hidePricing?: boolean, pageType?: string, pageSlug?: string, defaultRequirement?: string }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formStatus, setFormStatus] = useState<{ message: string; type: 'success' | 'error' | null }>({ message: '', type: null });
  const router = useRouter();

  const [stepIndex, setStepIndex] = useState(0);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    track.form('view', { pageType, pageSlug, city: branch });
  }, [pageType, pageSlug, branch]);

  const [formDataState, setFormDataState] = useState({
    requirement: defaultRequirement,
    teamSize: '',
    location: branch || '',
    voPlan: '',
    budget: '',
    timeline: '',
    name: '',
    companyName: '',
    phone: '',
    email: ''
  });

  const allSteps = [
    { id: 'requirement', title: 'What do you need?', condition: () => true },
    { id: 'teamSize', title: 'How big is your team?', condition: (data: any) => !['Virtual Office', 'Meeting Room'].includes(data.requirement) },
    { id: 'location', title: 'Which city?', condition: () => true },
    { id: 'voPlan', title: 'What do you need it for?', condition: (data: any) => data.requirement === 'Virtual Office' },
    { id: 'budget', title: 'Budget Expectation (Per Seat)', condition: (data: any) => !['Virtual Office', 'Meeting Room'].includes(data.requirement) },
    { id: 'timeline', title: 'When do you need it?', condition: (data: any) => !['Virtual Office'].includes(data.requirement) },
    { id: 'contact', title: 'Your contact details', condition: () => true }
  ];

  const activeSteps = allSteps.filter(s => s.condition(formDataState));
  const currentStep = activeSteps[stepIndex] || activeSteps[0];
  const totalSteps = activeSteps.length;

  const handleNextStep = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      track.form('start', { pageType, pageSlug, city: formDataState.location });
    }

    if (currentStep.id === 'requirement' && !formDataState.requirement) {
      setFormStatus({ message: 'Please select your requirement', type: 'error' });
      return;
    }
    if (currentStep.id === 'teamSize' && !formDataState.teamSize) {
      setFormStatus({ message: 'Please select your team size', type: 'error' });
      return;
    }
    if (currentStep.id === 'location' && !formDataState.location) {
      setFormStatus({ message: 'Please select a location', type: 'error' });
      return;
    }
    if (currentStep.id === 'voPlan' && !formDataState.voPlan) {
      setFormStatus({ message: 'Please select your plan', type: 'error' });
      return;
    }
    if (currentStep.id === 'budget' && !formDataState.budget) {
      setFormStatus({ message: 'Please select your budget expectation', type: 'error' });
      return;
    }
    if (currentStep.id === 'timeline' && !formDataState.timeline) {
      setFormStatus({ message: 'Please select your timeline', type: 'error' });
      return;
    }
    setFormStatus({ message: '', type: null });
    setStepIndex(stepIndex + 1);
  };

  const handleBackStep = () => {
    setStepIndex(stepIndex - 1);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormStatus({ message: '', type: null });

    let recaptchaToken = 'stub_token';
    // Stub for Google reCAPTCHA v3
    if (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && (window as any).grecaptcha) {
      try {
        recaptchaToken = await (window as any).grecaptcha.execute(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY, { action: 'submit_lead' });
      } catch (err) {
        console.warn('reCAPTCHA execution failed', err);
      }
    }

    const phoneRaw = formDataState.phone;
    const phone = phoneRaw ? '+91' + phoneRaw : undefined;
    const name = formDataState.name;

    // Get structured attribution payload from Marketing SDK
    const attributionPayload = track.getAttributionPayload({
      pageType,
      pageSlug,
      city: formDataState.location
    });

    const leadData = {
      ...formDataState,
      name,
      phone
    };

    const finalPayload = {
      ...attributionPayload,
      lead: leadData,
      recaptchaToken
    };

    try {
      // POST to new versioned API
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalPayload)
      });

      if (!response.ok) throw new Error('Failed to submit lead');

      // Track Submission
      track.form('submit', { pageType, pageSlug, city: formDataState.location }, leadData);

      router.push('/landing/thank-you');
    } catch (error) {
      setFormStatus({ message: "Network Error. Please try again or call us.", type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };


  const voPlans = [
    { label: 'Business Address', value: 'Business Address' },
    { label: 'GST Registration', value: 'GST Registration' },
    { label: 'Company Incorporation', value: 'Company Incorporation' },
    { label: 'Mail Handling / Forwarding', value: 'Mail Handling' },
  ];

  const requirements = [
    { label: 'Coworking', icon: '💻' },
    { label: 'Private Office', icon: '🏢' },
    { label: 'Virtual Office', icon: '📬' },
    { label: 'Meeting Room', icon: '🤝' },
  ];

  const teamSizes = [
    { label: 'Just me', value: '1 person' },
    { label: '2–5 people', value: '2-5' },
    { label: '6–20 people', value: '6-20' },
    { label: '20–50 people', value: '20-50' },
    { label: '50–100 people', value: '50-100' },
    { label: '100+ people', value: '100+' },
  ];

  const budgets = [
    { label: 'Standard (₹5k - 7k)', value: 'Standard' },
    { label: 'Premium (₹7k - 10k)', value: 'Premium' },
    { label: 'Enterprise/Custom', value: 'Enterprise' },
  ];

  const timelines = [
    { label: 'Immediately', value: 'Immediate' },
    { label: 'Within 1 Month', value: '1 Month' },
    { label: '1 - 3 Months', value: '1-3 Months' },
    { label: 'Just exploring', value: 'Exploring' },
  ];

  return (
    <div className="glass rounded-3xl p-6 md:p-8 relative overflow-hidden glow border-t border-l border-white/20 h-full flex flex-col">
      <div className="absolute top-0 right-0 w-32 h-32 bg-accent/20 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none"></div>

      <h3 className="text-xl md:text-2xl font-bold mb-2">Find Your Workspace</h3>
      <p className="text-sm text-white/70 mb-6">Let us build the perfect office plan for you.</p>

      <form onSubmit={handleSubmit} className="flex flex-col flex-grow">
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-white/50">Step {stepIndex + 1} of {totalSteps}</span>
            <span className="text-xs font-bold text-accent">{Math.round(((stepIndex + 1) / totalSteps) * 100)}%</span>
          </div>
          <div className="w-full bg-white/10 rounded-full h-1.5">
            <div className="bg-accent h-1.5 rounded-full transition-all duration-300" style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }}></div>
          </div>
        </div>

        <h4 className="text-lg font-semibold mb-4 text-white">{currentStep.title}</h4>

        <div className="flex-grow space-y-3">
          {currentStep.id === 'requirement' && (
            <div className="grid grid-cols-2 gap-3">
              {requirements.map(({ label, icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFormDataState({ ...formDataState, requirement: label })}
                  className={`p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${formDataState.requirement === label ? 'border-accent bg-accent/10 text-accent font-bold' : 'border-white/10 bg-navy-dark/30 text-white/70 hover:border-white/30 hover:bg-navy-dark/50'}`}
                >
                  <span className="text-xl">{icon}</span>
                  <span className="text-sm">{label}</span>
                </button>
              ))}
            </div>
          )}

          {currentStep.id === 'teamSize' && (
            <div className="grid grid-cols-2 gap-3">
              {teamSizes.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormDataState({ ...formDataState, teamSize: value })}
                  className={`p-4 rounded-xl border text-center transition-all ${formDataState.teamSize === value ? 'border-accent bg-accent/10 text-accent font-bold' : 'border-white/10 bg-navy-dark/30 text-white/70 hover:border-white/30 hover:bg-navy-dark/50'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {currentStep.id === 'location' && (
            <div className="grid grid-cols-2 gap-3">
              {['Kochi', 'Trivandrum', 'Calicut', 'Coimbatore'].map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setFormDataState({ ...formDataState, location: loc })}
                  className={`p-4 rounded-xl border text-left transition-all ${formDataState.location === loc ? 'border-accent bg-accent/10 text-accent font-bold' : 'border-white/10 bg-navy-dark/30 text-white/70 hover:border-white/30 hover:bg-navy-dark/50'}`}
                >
                  {loc}
                </button>
              ))}
            </div>
          )}

                    {currentStep.id === 'voPlan' && (
            <div className="grid grid-cols-1 gap-3">
              {voPlans.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormDataState({ ...formDataState, voPlan: value })}
                  className={`p-4 rounded-xl border text-center transition-all ${formDataState.voPlan === value ? 'border-accent bg-accent/10 text-accent font-bold' : 'border-white/10 bg-navy-dark/30 text-white/70 hover:border-white/30 hover:bg-navy-dark/50'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {currentStep.id === 'budget' && (
            <div className="grid grid-cols-1 gap-3">
              {budgets.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormDataState({ ...formDataState, budget: value })}
                  className={`p-4 rounded-xl border text-center transition-all ${formDataState.budget === value ? 'border-accent bg-accent/10 text-accent font-bold' : 'border-white/10 bg-navy-dark/30 text-white/70 hover:border-white/30 hover:bg-navy-dark/50'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {currentStep.id === 'timeline' && (
            <div className="grid grid-cols-2 gap-3">
              {timelines.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormDataState({ ...formDataState, timeline: value })}
                  className={`p-4 rounded-xl border text-center transition-all ${formDataState.timeline === value ? 'border-accent bg-accent/10 text-accent font-bold' : 'border-white/10 bg-navy-dark/30 text-white/70 hover:border-white/30 hover:bg-navy-dark/50'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {currentStep.id === 'contact' && (
            <div className="space-y-4">
              <div className="relative">
                <input
                  id="name"
                  value={formDataState.name}
                  onChange={(e) => setFormDataState({ ...formDataState, name: e.target.value })}
                  className="peer w-full bg-navy-dark/50 border border-white/10 rounded-xl px-4 pt-6 pb-2 text-white focus:border-accent focus:ring-1 focus:ring-accent focus:bg-white/5 transition-all outline-none"
                  placeholder=" "
                  type="text"
                  required
                />
                <label htmlFor="name" className="absolute left-4 top-4 text-white/50 text-sm transition-all peer-focus:text-xs peer-focus:top-2 peer-focus:text-accent peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-white/70 pointer-events-none">Full Name *</label>
              </div>
              <div className="relative">
                <input
                  id="companyName"
                  value={formDataState.companyName}
                  onChange={(e) => setFormDataState({ ...formDataState, companyName: e.target.value })}
                  className="peer w-full bg-navy-dark/50 border border-white/10 rounded-xl px-4 pt-6 pb-2 text-white focus:border-accent focus:ring-1 focus:ring-accent focus:bg-white/5 transition-all outline-none"
                  placeholder=" "
                  type="text"
                />
                <label htmlFor="companyName" className="absolute left-4 top-4 text-white/50 text-sm transition-all peer-focus:text-xs peer-focus:top-2 peer-focus:text-accent peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-white/70 pointer-events-none">Company / Business Name (Optional)</label>
              </div>
              <div className="relative flex">
                <span className="bg-navy-dark/80 border border-white/10 border-r-0 rounded-l-xl px-4 pt-6 pb-2 text-white/50 flex items-center">+91</span>
                <div className="relative w-full">
                  <input
                    id="phone"
                    value={formDataState.phone}
                    onChange={(e) => setFormDataState({ ...formDataState, phone: e.target.value })}
                    className="peer w-full bg-navy-dark/50 border border-white/10 rounded-r-xl px-4 pt-6 pb-2 text-white focus:border-accent focus:ring-1 focus:ring-accent focus:bg-white/5 transition-all outline-none"
                    placeholder=" "
                    type="tel"
                    required
                  />
                  <label htmlFor="phone" className="absolute left-4 top-4 text-white/50 text-sm transition-all peer-focus:text-xs peer-focus:top-2 peer-focus:text-accent peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-white/70 pointer-events-none">Phone Number *</label>
                </div>
              </div>
              <div className="relative">
                <input
                  id="lead-email"
                  value={formDataState.email}
                  onChange={(e) => setFormDataState({ ...formDataState, email: e.target.value })}
                  className="peer w-full bg-navy-dark/50 border border-white/10 rounded-xl px-4 pt-6 pb-2 text-white focus:border-accent focus:ring-1 focus:ring-accent focus:bg-white/5 transition-all outline-none"
                  placeholder=" "
                  type="email"
                  required
                />
                <label htmlFor="lead-email" className="absolute left-4 top-4 text-white/50 text-sm transition-all peer-focus:text-xs peer-focus:top-2 peer-focus:text-accent peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:text-white/70 pointer-events-none">Email Address *</label>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {[formDataState.requirement, formDataState.teamSize, formDataState.location].filter(Boolean).map((val) => (
                  <span key={val} className="text-xs bg-accent/10 text-accent border border-accent/20 px-3 py-1 rounded-full font-medium">{val}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {formStatus.message && (
          <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce-up ${formStatus.type === 'error' ? 'bg-red-500 text-white border border-red-400' : 'bg-[#25D366] text-white border border-[#1DA851]'}`}>
            {formStatus.type === 'error' ? (
              <span className="material-symbols-outlined">error</span>
            ) : (
              <span className="material-symbols-outlined">check_circle</span>
            )}
            <span className="font-bold">{formStatus.message}</span>
          </div>
        )}

        <div className="mt-8 pt-4 border-t border-white/10 flex gap-3">
          {stepIndex > 0 && (
            <button type="button" onClick={handleBackStep} className="px-4 py-3 rounded-xl border border-white/20 text-white/70 hover:bg-white/5 transition-colors">
              Back
            </button>
          )}

          {stepIndex < totalSteps - 1 ? (
            <MagneticButton
              onClick={handleNextStep}
              className="flex-grow bg-accent text-navy font-bold text-lg py-3 rounded-xl hover:bg-accent-hover shadow-lg shadow-accent/30"
              type="button"
            >
              Continue
            </MagneticButton>
          ) : (
            <div className="flex-grow w-full">
              <MagneticButton
                disabled={isSubmitting}
                className={`w-full bg-accent text-navy font-bold text-lg py-3 rounded-xl hover:bg-accent-hover shadow-lg shadow-accent/30 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
                type="submit"
              >
                {isSubmitting ? 'Checking...' : 'Get Workspace Availability'}
              </MagneticButton>
              <p className="text-center text-xs text-white/50 mt-4 flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[14px]">lock</span>
                No Credit Card Required • No Hidden Fees
              </p>
              <p className="text-center text-[10px] text-white/30 mt-3 max-w-xs mx-auto">
                This site is protected by reCAPTCHA and the Google <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="underline hover:text-white/50">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="underline hover:text-white/50">Terms of Service</a> apply.
              </p>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
