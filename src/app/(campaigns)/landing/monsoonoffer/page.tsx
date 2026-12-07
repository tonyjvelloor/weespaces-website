import { Metadata } from 'next';
import MonsoonOfferTemplate from '@/components/templates/MonsoonOfferTemplate';

export const metadata: Metadata = {
  title: 'Register Your Business Without Renting an Office | WeeSpaces',
  description: 'Get a GST-compliant Virtual Office in Kerala from ₹10,500/year + GST and Coimbatore from ₹24,000/year + GST.',
  robots: { index: false, follow: false },
};

export default function MonsoonOfferPage() {
  return <MonsoonOfferTemplate />;
}
