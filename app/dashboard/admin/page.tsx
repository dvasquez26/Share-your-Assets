// app/dashboard/admin/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import AdminView from './AdminView'

export default async function AdminDashboard() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single()

  if (!profile || profile.role !== 'admin') {
    redirect(`/dashboard/${profile?.role ?? 'renter'}`)
  }

  // Fetch all platform data for admin
  const [{ data: vehicles }, { data: bookings }, { data: users }, { data: drivers }] = await Promise.all([
    supabase.from('vehicles').select('*, owner:profiles!owner_id(full_name, organization)').order('created_at', { ascending: false }),
    supabase.from('bookings').select('*, vehicle:vehicles(*), renter:profiles!renter_id(*), driver:profiles!driver_id(full_name)').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('driver_availability').select('*, driver:profiles!driver_id(full_name, organization)').order('date_from', { ascending: true }),
  ])

  const allBookings = bookings ?? []
  const activeBookings = allBookings.filter(b => ['confirmed','active'].includes(b.status))
  const completedBookings = allBookings.filter(b => b.status === 'completed')
  const totalRevenue = completedBookings.reduce((s, b) => s + Number(b.total_amount), 0)

  return (
    <>
      <Navbar profile={profile} />
      <main className="page-wrap">
        <div className="mb-6">
          <h1 className="text-xl font-medium text-gray-900">Platform overview</h1>
          <p className="text-sm text-gray-500 mt-1">MARC · Share Your Assets pilot dashboard</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <div className="stat-card">
            <div className="stat-label">Vehicles</div>
            <div className="stat-value">{(vehicles ?? []).length}</div>
            <div className="stat-sub">{(vehicles ?? []).filter(v => v.status === 'available').length} available</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active bookings</div>
            <div className="stat-value">{activeBookings.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Registered users</div>
            <div className="stat-value">{(users ?? []).length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total revenue</div>
            <div className="stat-value">${totalRevenue.toLocaleString()}</div>
            <div className="stat-sub">{completedBookings.length} completed trips</div>
          </div>
        </div>

        <AdminView
          initialVehicles={vehicles ?? []}
          initialBookings={allBookings}
          initialUsers={users ?? []}
          initialDriverAvailability={drivers ?? []}
        />
      </main>
    </>
  )
}
