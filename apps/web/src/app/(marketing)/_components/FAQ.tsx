"use client";

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const faqs = [
  {
    question: "Does it use cookies?",
    answer: "No — privacy analytics use anonymized fingerprinting."
  },
  {
    question: "Is it GDPR compliant?",
    answer: "Yes — no personal data is collected."
  },
  {
    question: "Can I cancel anytime?",
    answer: "Yes — no contracts, cancel right from your dashboard."
  },
  {
    question: "How often are sites checked?",
    answer: "Every 60s on Pro (5min on Free)."
  },
  {
    question: "Does it work with my website platform?",
    answer: "Yes — it works with any website that has a URL."
  },
  {
    question: "Is there a free trial?",
    answer: "Yes, we offer a 7-day free trial on the Pro plan."
  },
  {
    question: "What happens to my data if I cancel?",
    answer: "Data export is available before cancellation, and we permanently delete your data after 90 days."
  },
  {
    question: "Do you offer discounts for annual billing?",
    answer: "Yes, you can get 20% off with annual billing (coming soon)."
  }
];

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-24 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div 
                key={index} 
                className={`border rounded-2xl transition-colors ${isOpen ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-100'}`}
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="flex w-full items-center justify-between px-6 py-5 text-left focus:outline-none focus-visible:ring focus-visible:ring-indigo-500 focus-visible:ring-opacity-50 rounded-2xl"
                  aria-expanded={isOpen}
                >
                  <span className="font-semibold text-gray-900">{faq.question}</span>
                  <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                
                <div 
                  className={`overflow-hidden transition-all duration-200 ease-in-out ${isOpen ? 'max-h-40 opacity-100' : 'max-h-0 opacity-0'}`}
                >
                  <div className="px-6 pb-5 text-gray-600">
                    {faq.answer}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
