import Link from 'next/link';
import { Check } from 'lucide-react';

export function Pricing() {
  return (
    <section id="pricing" className="py-24 bg-gray-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Start for free and upgrade when you need more power. No hidden fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto items-center">
          
          {/* FREE */}
          <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm flex flex-col h-full">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Free</h3>
              <div className="mt-4 flex items-baseline text-5xl font-extrabold tracking-tight text-gray-900">
                $0
                <span className="ml-1 text-xl font-medium text-gray-500">/mo</span>
              </div>
              <p className="mt-4 text-sm text-gray-500">Perfect for side projects and small local businesses.</p>
            </div>
            
            <ul className="mt-6 mb-8 flex-1 space-y-4">
              {['1 site uptime', '5 keywords', '1 business', 'Basic email alerts', '20 appts/mo'].map((feature, i) => (
                <li key={i} className="flex gap-3 text-sm text-gray-700">
                  <Check className="w-5 h-5 text-indigo-600 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            
            <Link 
              href="/register"
              className="mt-auto block w-full text-center rounded-xl bg-indigo-50 text-indigo-700 px-6 py-3 font-semibold hover:bg-indigo-100 transition-colors"
            >
              Get Started Free
            </Link>
          </div>

          {/* PRO */}
          <div className="bg-gray-900 rounded-3xl p-8 border border-gray-900 shadow-xl relative flex flex-col h-[105%] z-10">
            <div className="absolute top-0 inset-x-0 flex justify-center -translate-y-1/2">
              <span className="bg-indigo-500 text-white text-xs font-bold tracking-wide uppercase px-3 py-1 rounded-full">
                Most Popular
              </span>
            </div>
            <div className="mb-6 mt-4">
              <h3 className="text-xl font-semibold text-white">Pro</h3>
              <div className="mt-4 flex items-baseline text-5xl font-extrabold tracking-tight text-white">
                $29
                <span className="ml-1 text-xl font-medium text-gray-400">/mo</span>
              </div>
              <p className="mt-4 text-sm text-gray-400">Everything you need to grow your business.</p>
            </div>
            
            <ul className="mt-6 mb-8 flex-1 space-y-4">
              {['10 sites uptime', '50 keywords', '3 businesses', 'All alert channels', '200 appts/mo'].map((feature, i) => (
                <li key={i} className="flex gap-3 text-sm text-gray-300">
                  <Check className="w-5 h-5 text-indigo-400 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            
            <div className="mt-auto">
              <Link 
                href="/register?plan=pro"
                className="block w-full text-center rounded-xl bg-indigo-500 text-white px-6 py-3 font-semibold hover:bg-indigo-600 transition-colors shadow-sm"
              >
                Start 7-Day Trial
              </Link>
              <p className="mt-3 text-center text-xs text-gray-400">
                7-day free trial, cancel anytime
              </p>
            </div>
          </div>

          {/* AGENCY */}
          <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm flex flex-col h-full">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Agency</h3>
              <div className="mt-4 flex items-baseline text-5xl font-extrabold tracking-tight text-gray-900">
                $79
                <span className="ml-1 text-xl font-medium text-gray-500">/mo</span>
              </div>
              <p className="mt-4 text-sm text-gray-500">For agencies managing multiple clients.</p>
            </div>
            
            <ul className="mt-6 mb-8 flex-1 space-y-4">
              {['Unlimited everything', 'White-label ready', 'Multi-client dashboard', 'Priority support', 'Unlimited appointments'].map((feature, i) => (
                <li key={i} className="flex gap-3 text-sm text-gray-700">
                  <Check className="w-5 h-5 text-indigo-600 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            
            <Link 
              href="/contact"
              className="mt-auto block w-full text-center rounded-xl bg-indigo-50 text-indigo-700 px-6 py-3 font-semibold hover:bg-indigo-100 transition-colors"
            >
              Contact Sales
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}
