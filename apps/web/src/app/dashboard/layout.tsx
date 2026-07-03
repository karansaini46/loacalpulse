import { Sidebar } from '@/components/Sidebar'
import { TopBar } from '@/components/TopBar'
import { createSupabaseServerClient } from '@/lib/auth'
import { cookies } from 'next/headers'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createSupabaseServerClient(cookies())
  const { data: { user } } = await supabase.auth.getUser()
  
  let orgName = 'No Organization'
  let userInitials = 'U'

  if (user) {
    const fullName = user.user_metadata?.full_name || user.email || 'U'
    userInitials = fullName.substring(0, 2).toUpperCase()

    // Fetch user's primary organization
    const { data: orgMember } = await supabase
      .from('organization_members')
      .select('organizations(name)')
      .eq('user_id', user.id)
      .limit(1)
      .single()

    if (orgMember && orgMember.organizations) {
      // @ts-ignore - PostgREST typings can sometimes return an array or object
      const org = Array.isArray(orgMember.organizations) ? orgMember.organizations[0] : orgMember.organizations
      if (org?.name) orgName = org.name
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-900">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden bg-white">
        <TopBar orgName={orgName} userInitials={userInitials} />
        <main className="flex-1 overflow-auto bg-slate-50 p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
