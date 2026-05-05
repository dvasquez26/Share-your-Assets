// app/dashboard/renter/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import RenterView from './RenterView'

export default async function RenterDashboard() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles').select('*').eq('id', user.id).single()

  if (!profile || (profile.role !== 'renter' && profile.role !== 'admin')) {
    redirect(`/dashboard/${profile?.role ?? 'renter'}`)
  }

  const { data: vehicles } = await supabase
    .from('vehicles')
    .select('*, owner:profiles!owner_id(full_name, organization)')
    .eq('status', 'available')
    .order('created_at', { ascending: false })

  const { data: drivers } = await supabase
    .from('profiles')
    .select('id, full_name, organization, license_type, license_years')
    .eq('role', 'driver')

  const { data: myBookings } = await supabase
    .from('bookings')
    .select('*, vehicle:vehicles(*), driver:profiles!driver_id(full_name)')
    .eq('renter_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <>
      <Navbar profile={profile} />
      <main className="page-wrap">
        <div className="mb-6">
          <h1 className="text-xl font-medium text-gray-900">Find a vehicle</h1>
          <p className="text-sm text-gray-500 mt-1">Browse available vehicles and book directly</p>
        </div>
        <RenterView
          userId={user.id}
          initialVehicles={vehicles ?? []}
          availableDrivers={drivers ?? []}
          initialBookings={myBookings ?? []}
        />
      </main>
    </>
  )
}
