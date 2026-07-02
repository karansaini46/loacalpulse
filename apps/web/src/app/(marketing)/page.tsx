import { Metadata } from 'next';
import { Hero } from './_components/Hero';
import { Features } from './_components/Features';
import { Pricing } from './_components/Pricing';
import { FAQ } from './_components/FAQ';

export const metadata: Metadata = {
  title: 'LocalPulse — All-in-One Small Business Intelligence Suite',
  description: 'Uptime monitoring, privacy analytics, SEO tracking, review management, and appointment reminders — all in one simple tool designed for small businesses.',
  openGraph: {
    title: 'LocalPulse — All-in-One Small Business Intelligence Suite',
    description: 'Uptime monitoring, privacy analytics, SEO tracking, review management, and appointment reminders — all in one simple tool designed for small businesses.',
    url: 'https://localpulse.com',
    siteName: 'LocalPulse',
    images: [
      {
        url: 'https://localpulse.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'LocalPulse Dashboard',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LocalPulse — All-in-One Small Business Intelligence Suite',
    description: 'Uptime monitoring, privacy analytics, SEO tracking, review management, and appointment reminders — all in one simple tool designed for small businesses.',
    images: ['https://localpulse.com/og-image.png'],
  },
};

export default function MarketingPage() {
  return (
    <>
      <Hero />
      <Features />
      <Pricing />
      <FAQ />
    </>
  );
}
