import ExitIntentPopup from '@/components/ExitIntentPopup';
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileStickyCTA from "@/components/MobileStickyCTA";
import LeadCapture from "@/components/LeadCapture";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-grow pt-24 pb-[4.5rem] md:pb-0">
        {children}
        <LeadCapture />
      </main>
      <Footer />
      <MobileStickyCTA />
      <ExitIntentPopup />
    </>
  );
}
