'use client'
// app/dashboard/admin/AdminView.tsx
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Vehicle, Booking, Profile, DriverAvailability } from '@/lib/types'

export default function AdminView({
  initialVehicles,
  initialBookings,
  initialUsers,
  initialDriverAvailability,
}: {
  initialVehicles: Vehicle[]
  initialBookings: Booking[]
  initialUsers: Profile[]
  initialDriverAvailability: DriverAvailability[]
}) {
  const supabase = createClient()
  const [tab, setTab] = useState<'overview'|'fleet'|'users'|'trips'>('overview')
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [bookings, setBookings] = useState(initialBookings)
  const [users] = useState(initialUsers)
  const [driverSlots] = useState(initialDriverAvailability)

  async function updateBooking(id: string, status: Booking['status']) {
    await supabase.from('bookings').update({ status }).eq('id', id)
    setBookings(bs => bs.map(b => b.id === id ? { ...b, status } : b))
  }

  async function updateVehicleStatus(id: string, status: Vehicle['status']) {
    await supabase.from('vehicles').update({ status }).eq('id', id)
    setVehicles(vs => vs.map(v => v.id === id ? { ...v, status } : v))
  }

  const pending = bookings.filter(b => b.status === 'pending')
  const active = bookings.filter(b => b.status === 'active')
  const confirmed = bookings.filter(b => b.status === 'confirmed')
  const totalRevenue = bookings.filter(b => b.status === 'completed')
    .reduce((s, b) => s + Number(b.total_amount), 0)

  const byRole = (role: string) => users.filter(u => u.role === role).length

  return (
    <>
      <div className="tab-bar">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'fleet', label: `Fleet (${vehicles.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'trips', label: `All trips (${bookings.length})` },
        ].map(t => (
          <button key={t.id} className={`tab ${tab === t.id ? 'tab-active' : ''}`}
            onClick={() => setTab(t.id as any)}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <div className="section-head"><span className="section-title">Pending approvals</span></div>
            {pending.length === 0
              ? <div className="empty-state">No pending bookings.</div>
              : pending.map(b => {
                const v = b.vehicle as any
                return (
                  <div key={b.id} className="card mb-3">
                    <p className="font-medium text-gray-900">{(b.renter as any)?.full_name}</p>
                    <p className="text-sm text-gray-500">{v?.type} · {b.start_date}</p>
                    <p className="text-xs text-gray-400">{b.purpose}</p>
                    <div className="flex gap-2 mt-3">
                      <button className="btn btn-primary btn-sm" onClick={() => updateBooking(b.id, 'confirmed')}>Approve</button>
                      <button className="btn btn-danger btn-sm" onClick={() => updateBooking(b.id, 'cancelled')}>Reject</button>
                    </div>
                  </div>
                )
              })
            }

            <div className="section-head mt-6"><span className="section-title">Active trips right now</span></div>
            {active.length === 0
              ? <div className="empty-state">No trips in progress.</div>
              : active.map(b => {
                const v = b.vehicle as any
                return (
                  <div key={b.id} className="card mb-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">{v?.type} — {v?.make_model}</span>
                      <span className="badge badge-active">active</span>
                    </div>
                    <p className="text-sm text-gray-500">{(b.renter as any)?.full_name} · {b.purpose}</p>
                    <p className="text-xs text-gray-400">{b.start_date} · {b.passenger_count} pax</p>
                    <button className="btn btn-sm mt-2" onClick={() => updateBooking(b.id, 'completed')}>Mark complete</button>
                  </div>
                )
              })
            }
          </div>

          <div>
            <div className="section-head"><span className="section-title">Platform summary</span></div>
            <div className="card mb-3">
              <div className="space-y-3">
                {[
                  { label: 'Total vehicles', value: vehicles.length },
                  { label: 'Available now', value: vehicles.filter(v => v.status === 'available').length },
                  { label: 'Currently booked', value: vehicles.filter(v => v.status === 'booked').length },
                  { label: 'Confirmed upcoming', value: confirmed.length },
                  { label: 'Asset owners', value: byRole('owner') },
                  { label: 'Renters', value: byRole('renter') },
                  { label: 'Drivers', value: byRole('driver') },
                  { label: 'Driver availability slots', value: driverSlots.length },
                  { label: 'Total platform revenue', value: `$${totalRevenue.toLocaleString()}` },
                ].map(row => (
                  <div key={row.label} className="flex justify-between text-sm">
                    <span className="text-gray-500">{row.label}</span>
                    <span className="font-medium text-gray-900">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'fleet' && (
        <>
          <div className="section-head"><span className="section-title">All registered vehicles</span></div>
          {vehicles.map(v => (
            <div key={v.id} className="card mb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-gray-900">{v.type} — {v.make_model} ({v.year})</span>
                    <span className={`badge badge-${v.status}`}>{v.status}</span>
                  </div>
                  <p className="text-sm text-gray-500">Owner: {(v.owner as any)?.full_name} · {(v.owner as any)?.organization}</p>
                  <p className="text-sm text-gray-400">{v.capacity} pax · Plate: {v.plate} · {v.location} · ${v.daily_rate}/day</p>
                  {v.ada_accessible && <span className="badge badge-available text-xs mt-1">ADA accessible</span>}
                </div>
                <div className="flex gap-1">
                  {v.status !== 'available' && (
                    <button className="btn btn-sm" onClick={() => updateVehicleStatus(v.id, 'available')}>Set available</button>
                  )}
                  {v.status !== 'inactive' && (
                    <button className="btn btn-sm btn-danger" onClick={() => updateVehicleStatus(v.id, 'inactive')}>Deactivate</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'users' && (
        <>
          <div className="section-head"><span className="section-title">Registered users</span></div>
          {users.map(u => (
            <div key={u.id} className="card mb-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-medium text-gray-600 flex-shrink-0">
                    {u.full_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{u.full_name}</p>
                    <p className="text-xs text-gray-400">{u.organization} · {u.email}</p>
                  </div>
                </div>
                <span className={`badge badge-${u.role}`}>{u.role}</span>
              </div>
            </div>
          ))}
        </>
      )}

      {tab === 'trips' && (
        <>
          <div className="section-head"><span className="section-title">All bookings</span></div>
          {bookings.length === 0
            ? <div className="empty-state">No bookings yet.</div>
            : bookings.map(b => {
              const v = b.vehicle as any
              return (
                <div key={b.id} className="card mb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{v?.type} — {v?.make_model}</span>
                        <span className={`badge badge-${b.status}`}>{b.status}</span>
                      </div>
                      <p className="text-sm text-gray-500">
                        Renter: {(b.renter as any)?.full_name} · {b.start_date}{b.end_date !== b.start_date ? ` → ${b.end_date}` : ''}
                      </p>
                      <p className="text-sm text-gray-400">{b.purpose} · {b.passenger_count} pax</p>
                      {(b.driver as any)?.full_name && (
                        <p className="text-xs text-gray-400">Driver: {(b.driver as any).full_name}</p>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-medium text-gray-900">${Number(b.total_amount).toLocaleString()}</p>
                      {b.status === 'confirmed' && (
                        <div className="flex gap-1 mt-1">
                          <button className="btn btn-sm" onClick={() => updateBooking(b.id, 'active')}>Start</button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateBooking(b.id, 'cancelled')}>Cancel</button>
                        </div>
                      )}
                      {b.status === 'active' && (
                        <button className="btn btn-primary btn-sm mt-1" onClick={() => updateBooking(b.id, 'completed')}>Complete</button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          }
        </>
      )}
    </>
  )
}
