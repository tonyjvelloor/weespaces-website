import { Metadata } from 'next';
import { Suspense } from 'react';
import { constructMetadata } from '@/utils/metadata';
import ThankYouContent from '@/components/ThankYouContent';

export const metadata: Metadata = constructMetadata({
  title: 'Thank You | WeeSpaces',
  description: 'Thank you for your interest in WeeSpaces.',
  canonicalPath: '/landing/thank-you',
  noIndex: true,
});

export default function ThankYouPage() {
  return (
    <Suspense fallback={<div className="bg-navy min-h-screen" />}>
      <ThankYouContent />
    </Suspense>
  );
}
