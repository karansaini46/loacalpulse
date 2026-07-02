import Link from 'next/link';

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-24 pb-16 md:pt-32 md:pb-24 lg:pt-40 lg:pb-32">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl md:text-6xl lg:text-7xl">
          One dashboard to monitor everything that matters for your business
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600 sm:text-xl">
          Uptime monitoring, privacy analytics, SEO tracking, review management, and
          appointment reminders — all in one simple tool designed for small businesses.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link 
            href="/register" 
            className="w-full sm:w-auto flex items-center justify-center rounded-xl bg-indigo-600 px-8 py-4 text-base font-semibold text-white shadow-sm hover:bg-indigo-700 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Start Free — No credit card
          </Link>
          <Link 
            href="#features" 
            className="w-full sm:w-auto flex items-center justify-center rounded-xl bg-white px-8 py-4 text-base font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 transition-all"
          >
            See how it works
          </Link>
        </div>

        {/* Stats Row */}
        <div className="mt-14 mb-16 flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm font-medium text-gray-500 sm:gap-x-12">
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-gray-900">997</span>
            <span>sites monitored</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-gray-900">99.8%</span>
            <span>avg uptime</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-gray-900">4.2min</span>
            <span>avg incident response</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-gray-900">12%</span>
            <span>avg no-show reduction</span>
          </div>
        </div>

        {/* Dashboard Mockup Placeholder */}
        <div className="relative mx-auto max-w-5xl">
          <div className="rounded-2xl bg-gray-900/5 p-2 ring-1 ring-inset ring-gray-900/10 lg:-m-4 lg:rounded-3xl lg:p-4 shadow-2xl shadow-indigo-500/10">
            <div className="rounded-xl overflow-hidden bg-white ring-1 ring-gray-200">
              <div className="aspect-[16/9] bg-gradient-to-br from-gray-50 via-gray-100 to-indigo-50 flex flex-col">
                {/* Fake App Header */}
                <div className="h-12 border-b border-gray-200 flex items-center px-4 gap-2 bg-white">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-green-400" />
                  <div className="ml-4 w-64 h-6 rounded-md bg-gray-100" />
                </div>
                {/* Fake App Body */}
                <div className="flex-1 p-6 grid grid-cols-4 gap-6">
                  <div className="col-span-1 flex flex-col gap-4">
                    <div className="h-10 rounded-lg bg-white shadow-sm border border-gray-100 w-full" />
                    <div className="h-10 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 w-full" />
                    <div className="h-10 rounded-lg bg-white shadow-sm border border-gray-100 w-full" />
                    <div className="h-10 rounded-lg bg-white shadow-sm border border-gray-100 w-full" />
                  </div>
                  <div className="col-span-3 flex flex-col gap-6">
                    <div className="flex gap-4">
                      <div className="h-24 flex-1 rounded-xl bg-white shadow-sm border border-gray-100" />
                      <div className="h-24 flex-1 rounded-xl bg-white shadow-sm border border-gray-100" />
                      <div className="h-24 flex-1 rounded-xl bg-white shadow-sm border border-gray-100" />
                    </div>
                    <div className="flex-1 rounded-xl bg-white shadow-sm border border-gray-100" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
