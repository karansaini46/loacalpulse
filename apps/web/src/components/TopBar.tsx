'use client'

import { Bell, ChevronDown, User, LogOut, Settings } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'

interface TopBarProps {
  orgName?: string
  userInitials?: string
}

export function TopBar({ orgName = 'No Organization', userInitials = 'U' }: TopBarProps) {
  const router = useRouter()
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isOrgOpen, setIsOrgOpen] = useState(false)

  const handleLogout = async () => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
      {/* Left side: Org Switcher */}
      <div className="relative">
        <button 
          onClick={() => setIsOrgOpen(!isOrgOpen)}
          className="flex items-center gap-2 rounded-md py-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          {orgName}
          <ChevronDown className="h-4 w-4 text-slate-500" />
        </button>

        {isOrgOpen && (
          <div className="absolute left-0 top-full mt-1 w-48 rounded-md border border-slate-200 bg-white shadow-lg ring-1 ring-black ring-opacity-5">
            <div className="py-1">
              <button className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                Acme Corp
              </button>
              <button className="block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                Globex Inc.
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right side: Notifications & Profile */}
      <div className="flex items-center gap-4">
        <button className="relative rounded-full p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-500">
          <span className="sr-only">View notifications</span>
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
        </button>

        <div className="relative">
          <button 
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-700 hover:bg-indigo-200 ring-2 ring-white"
          >
            {userInitials}
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 rounded-md border border-slate-200 bg-white shadow-lg ring-1 ring-black ring-opacity-5">
              <div className="py-1">
                <button className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                  <User className="h-4 w-4" />
                  Profile
                </button>
                <button className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                  <Settings className="h-4 w-4" />
                  Settings
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button 
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
