'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  Activity, 
  BarChart2, 
  TrendingUp, 
  Star, 
  Calendar, 
  CreditCard, 
  Users, 
  Settings,
  LayoutDashboard
} from 'lucide-react'

type NavItem = {
  label: string
  href: string
  icon: React.ElementType
  isPro?: boolean
}

type NavGroup = {
  title: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    ]
  },
  {
    title: 'MONITORING',
    items: [
      { label: 'Uptime', href: '/dashboard/uptime', icon: Activity },
      { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart2, isPro: true },
    ]
  },
  {
    title: 'GROWTH',
    items: [
      { label: 'SEO Tracker', href: '/dashboard/seo', icon: TrendingUp, isPro: true },
      { label: 'Review Monitor', href: '/dashboard/reviews', icon: Star, isPro: true },
    ]
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Appointments', href: '/dashboard/appointments', icon: Calendar, isPro: true },
    ]
  },
  {
    title: 'ACCOUNT',
    items: [
      { label: 'Billing', href: '/dashboard/billing', icon: CreditCard },
      { label: 'Team', href: '/dashboard/team', icon: Users },
      { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    ]
  }
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-slate-300">
      <div className="flex h-16 shrink-0 items-center px-6 text-xl font-bold text-white">
        LocalPulse
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-8">
        {navGroups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {group.title}
            </h3>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive 
                        ? 'bg-indigo-500 text-white' 
                        : 'hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {item.isPro && (
                      <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-300">
                        PRO
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
