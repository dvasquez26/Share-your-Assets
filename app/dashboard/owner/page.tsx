// app/dashboard/owner/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import OwnerFleet from './OwnerFleet'

export default async function OwnerDashboard() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single()

  if (!profile || (profile.role !== 'owner' && profile.role !== 'admin')) {
    redirect(`/dashboard/${profile?.role ?? 'renter'}`)
  }

  const { data: vehicles } = await supabase
    .from('vehicles')
    .select('*')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  const { data: bookings } = await supabase
    .from('bookings')
    .select('*, vehicle:vehicles(*), renter:profiles!renter_id(*), driver:profiles!driver_id(*)')
    .in('vehicle_id', (vehicles ?? []).map(v => v.id))
    .order('created_at', { ascending: false })

  const totalRevenue = (bookings ?? [])
    .filter(b => b.status === 'completed')
    .reduce((s: number, b) => s + Number(b.total_amount), 0)

  return (
    <>
      <Navbar profile={profile} />
      <main className="page-wrap">
        <div className="mb-6">
          <h1 className="text-xl font-medium text-gray-900">My fleet</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your vehicles and incoming reservations</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="stat-card">
            <div className="stat-label">Vehicles</div>
            <div className="stat-value">{(vehicles ?? []).length}</div>
            <div className="stat-sub">registered</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Available now</div>
            <div className="stat-value">{(vehicles ?? []).filter(v => v.status === 'available').length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total revenue</div>
            <div className="stat-value">${totalRevenue.toLocaleString()}</div>
            <div className="stat-sub">completed trips</div>
          </div>
        </div>

        <OwnerFleet
          userId={user.id}
          initialVehicles={vehicles ?? []}
          initialBookings={bookings ?? []}
        />
      </main>
    </>
  )
}
