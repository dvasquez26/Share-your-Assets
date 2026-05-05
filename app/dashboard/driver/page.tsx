// app/dashboard/driver/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import DriverView from './DriverView'

export default async function DriverDashboard() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single()

  if (!profile || (profile.role !== 'driver' && profile.role !== 'admin')) {
    redirect(`/dashboard/${profile?.role ?? 'renter'}`)
  }

  const { data: availability } = await supabase
    .from('driver_availability')
    .select('*')
    .eq('driver_id', user.id)
    .order('date_from', { ascending: true })

  const { data: assignments } = await supabase
    .from('bookings')
    .select('*, vehicle:vehicles(*), renter:profiles!renter_id(full_name, organization)')
    .eq('driver_id', user.id)
    .order('start_date', { ascending: true })

  const completedTrips = (assignments ?? []).filter(b => b.status === 'completed')
  const totalEarned = completedTrips.reduce((s, b) => s + Number(b.total_amount) * 0.25, 0)

  return (
    <>
      <Navbar profile={profile} />
      <main className="page-wrap">
        <div className="mb-6">
          <h1 className="text-xl font-medium text-gray-900">Driver dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your availability and assigned trips</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="stat-card">
            <div className="stat-label">Availability slots</div>
            <div className="stat-value">{(availability ?? []).length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Trips completed</div>
            <div className="stat-value">{completedTrips.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Estimated earned</div>
            <div className="stat-value">${Math.round(totalEarned).toLocaleString()}</div>
            <div className="stat-sub">25% of trip value</div>
          </div>
        </div>

        <DriverView
          userId={user.id}
          initialAvailability={availability ?? []}
          initialAssignments={assignments ?? []}
        />
      </main>
    </>
  )
}
