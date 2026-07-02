import { Activity, BarChart2, TrendingUp, Star, Calendar } from 'lucide-react';

const features = [
  {
    id: 'uptime',
    title: 'Uptime Monitor',
    headline: 'Know before your customers do',
    description: 'Stop guessing if your site is online. Get instant alerts the moment your website goes down so you can fix it before it affects your business.',
    bullets: [
      'Real-time ping monitoring every 60 seconds',
      'Email, Slack, and webhook alerts',
      '90-day uptime history and incident reports',
    ],
    icon: Activity,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  {
    id: 'analytics',
    title: 'Privacy Analytics',
    headline: 'Simple stats. No cookies. No compliance headaches.',
    description: 'Get the insights you need without violating user privacy. Our lightweight tracker gives you powerful analytics without the baggage of traditional tools.',
    bullets: [
      'Lightweight 2KB script — no impact on page speed',
      'GDPR-compliant — no cookie banner required',
      'Visitors, sources, pages — all you actually need',
    ],
    icon: BarChart2,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100',
  },
  {
    id: 'seo',
    title: 'SEO Rank Tracker',
    headline: 'Watch your rankings climb',
    description: 'Track how your website ranks on Google for the keywords that matter most to your business. Spot trends and stay ahead of the competition.',
    bullets: [
      'Daily Google position tracking for all your keywords',
      'Beautiful rank history charts',
      'Spot winners and losers before your competitors do',
    ],
    icon: TrendingUp,
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
  },
  {
    id: 'reviews',
    title: 'Review Monitor',
    headline: 'Never miss a review again',
    description: 'Monitor your brand reputation across multiple platforms from a single dashboard. Respond faster and turn unhappy customers into loyal fans.',
    bullets: [
      'Google, Yelp, and more — all in one feed',
      'Instant alerts for negative reviews',
      'AI-generated response templates in seconds',
    ],
    icon: Star,
    color: 'text-amber-500',
    bgColor: 'bg-amber-100',
  },
  {
    id: 'appointments',
    title: 'Appointment Reminders',
    headline: 'Cut no-shows by up to 80%',
    description: 'Stop losing money to missed appointments. Automate your booking flow and reminders to keep your schedule full.',
    bullets: [
      'Automated SMS + email reminders',
      'Public booking link for clients',
      'No-show analytics with revenue impact',
    ],
    icon: Calendar,
    color: 'text-rose-600',
    bgColor: 'bg-rose-100',
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 bg-white overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Everything you need to grow your local business
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Ditch the complicated enterprise tools. LocalPulse gives you exactly what you need in one simple, powerful dashboard.
          </p>
        </div>

        <div className="space-y-32">
          {features.map((feature, index) => {
            const isEven = index % 2 === 0;
            const Icon = feature.icon;

            return (
              <div key={feature.id} className={`flex flex-col gap-12 lg:gap-24 items-center ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'}`}>
                {/* Text Content */}
                <div className="flex-1 max-w-xl">
                  <div className={`inline-flex items-center justify-center p-3 rounded-xl ${feature.bgColor} mb-6`}>
                    <Icon className={`w-6 h-6 ${feature.color}`} />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <h4 className="text-3xl font-bold text-gray-900 tracking-tight mb-4">{feature.headline}</h4>
                  <p className="text-lg text-gray-600 mb-8">{feature.description}</p>
                  
                  <ul className="space-y-4">
                    {feature.bullets.map((bullet, i) => (
                      <li key={i} className="flex items-start">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center mt-0.5 mr-3">
                          <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <span className="text-gray-700">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Image Placeholder */}
                <div className="flex-1 w-full max-w-xl">
                  <div className="relative aspect-[4/3] rounded-3xl bg-gray-100 border border-gray-200 shadow-xl overflow-hidden flex items-center justify-center">
                    <Icon className={`w-32 h-32 opacity-10 ${feature.color}`} />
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
