'use client'
// app/dashboard/renter/RenterView.tsx
import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Vehicle, Booking, Profile } from '@/lib/types'
import { differenceInCalendarDays, parseISO } from 'date-fns'

const PURPOSES = [
  'Workforce / commuter transport','Community trip','Event mobility',
  'Medical access','Rural / suburban mobility','Other',
]
const VEH_ICONS: Record<string, string> = {
  'Passenger van':'🚐','Shuttle':'🚌','SUV':'🚙','Mini-bus':'🚌',
  'Full-size bus':'🚌','Wheelchair-accessible':'♿','Sedan':'🚗','Cargo van':'🚚',
}

function days(start: string, end: string) {
  return Math.max(1, differenceInCalendarDays(parseISO(end), parseISO(start)) + 1)
}

export default function RenterView({
  userId,
  initialVehicles,
  availableDrivers,
  initialBookings,
}: {
  userId: string
  initialVehicles: Vehicle[]
  availableDrivers: Profile[]
  initialBookings: Booking[]
}) {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0]

  const [tab, setTab] = useState<'browse'|'mybookings'>('browse')
  const [filterType, setFilterType] = useState('')
  const [filterAda, setFilterAda] = useState(false)
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [bookings, setBookings] = useState(initialBookings)

  // Booking modal state
  const [activeVeh, setActiveVeh] = useState<Vehicle | null>(null)
  const [bForm, setBForm] = useState({
    start_date: today, end_date: today, pickup_time: '08:00',
    passenger_count: '4', purpose: PURPOSES[0],
    need_driver: false, driver_id: '', notes: ''
  })
  const [saving, setSaving] = useState(false)
  const [bookingError, setBookingError] = useState('')

  const setB = (k: string, v: string | boolean) => setBForm(f => ({ ...f, [k]: v }))

  const filteredVehicles = useMemo(() => vehicles.filter(v =>
    (!filterType || v.type === filterType) &&
    (!filterAda || v.ada_accessible)
  ), [vehicles, filterType, filterAda])

  const totalCost = activeVeh
    ? days(bForm.start_date, bForm.end_date) * Number(activeVeh.daily_rate)
    : 0

  async function confirmBooking() {
    if (!activeVeh) return
    setSaving(true)
    setBookingError('')
    const { data, error } = await supabase.from('bookings').insert({
      vehicle_id: activeVeh.id,
      renter_id: userId,
      driver_id: bForm.need_driver && bForm.driver_id ? bForm.driver_id : null,
      start_date: bForm.start_date,
      end_date: bForm.end_date,
      pickup_time: bForm.pickup_time,
      passenger_count: parseInt(bForm.passenger_count) || 1,
      purpose: bForm.purpose,
      notes: bForm.notes,
      status: 'confirmed',
      total_amount: totalCost,
    }).select('*, vehicle:vehicles(*), driver:profiles!driver_id(full_name)').single()

    setSaving(false)
    if (error) { setBookingError(error.message); return }
    setBookings(bs => [data, ...bs])
    setVehicles(vs => vs.filter(v => v.id !== activeVeh.id))
    setActiveVeh(null)
    setTab('mybookings')
  }

  const TYPES = Array.from(new Set(initialVehicles.map(v => v.type)))

  return (
    <>
      <div className="tab-bar">
        <button className={`tab ${tab === 'browse' ? 'tab-active' : ''}`} onClick={() => setTab('browse')}>
          Browse vehicles ({filteredVehicles.length})
        </button>
        <button className={`tab ${tab === 'mybookings' ? 'tab-active' : ''}`} onClick={() => setTab('mybookings')}>
          My bookings ({bookings.length})
        </button>
      </div>

      {tab === 'browse' && (
        <>
          {/* Filters */}
          <div className="flex gap-3 mb-5 flex-wrap items-center">
            <select className="input" style={{ width: 'auto', flex: '0 0 auto' }}
              value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="">All vehicle types</option>
              {TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" checked={filterAda} onChange={e => setFilterAda(e.target.checked)} />
              ADA accessible only
            </label>
          </div>

          {filteredVehicles.length === 0
            ? <div className="empty-state">No vehicles match your filters.</div>
            : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredVehicles.map(v => (
                  <div key={v.id} className="card cursor-pointer hover:border-gray-200 transition-colors"
                    onClick={() => { setActiveVeh(v); setBForm(f => ({ ...f, start_date: today, end_date: today })) }}>
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-2xl">{VEH_ICONS[v.type] ?? '🚐'}</span>
                      <span className={`badge badge-${v.status}`}>{v.status}</span>
                    </div>
                    <p className="font-medium text-gray-900">{v.type}</p>
                    <p className="text-sm text-gray-500">{v.make_model} · {v.year}</p>
                    <p className="text-sm text-gray-400 mt-1">{v.capacity} passengers · {(v.owner as any)?.organization ?? ''}</p>
                    <p className="text-xs text-gray-400 mt-1">{v.availability_notes}</p>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                      <span className="font-medium text-gray-900">${v.daily_rate}/day</span>
                      <div className="flex gap-1">
                        {v.ada_accessible && <span className="badge badge-available text-xs">♿ ADA</span>}
                        <button className="btn btn-primary btn-sm">Book →</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
        </>
      )}

      {tab === 'mybookings' && (
        <>
          <div className="section-head"><span className="section-title">Your reservations</span></div>
          {bookings.length === 0
            ? <div className="empty-state">No bookings yet. Browse vehicles to make your first reservation.</div>
            : bookings.map(b => {
              const v = b.vehicle as any
              return (
                <div key={b.id} className="card mb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{v?.type ?? 'Vehicle'} — {v?.make_model}</span>
                        <span className={`badge badge-${b.status}`}>{b.status}</span>
                      </div>
                      <p className="text-sm text-gray-500">
                        {b.start_date}{b.end_date !== b.start_date ? ` → ${b.end_date}` : ''} · {b.pickup_time} · {b.passenger_count} pax
                      </p>
                      <p className="text-sm text-gray-400 mt-1">{b.purpose}</p>
                      {(b.driver as any)?.full_name && (
                        <p className="text-xs text-gray-400 mt-1">Driver: {(b.driver as any).full_name}</p>
                      )}
                      {b.notes && <p className="text-xs text-gray-400 italic mt-1">"{b.notes}"</p>}
                    </div>
                    <span className="text-base font-medium text-gray-900">${Number(b.total_amount).toLocaleString()}</span>
                  </div>
                </div>
              )
            })
          }
        </>
      )}

      {/* Booking Modal */}
      {activeVeh && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-medium text-gray-900 mb-1">Book vehicle</h2>
            <div className="bg-gray-50 rounded-xl p-3 mb-5 text-sm text-gray-600">
              <strong>{activeVeh.type}</strong> — {activeVeh.make_model} ({activeVeh.year}) · {activeVeh.capacity} passengers · <strong>${activeVeh.daily_rate}/day</strong>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="label">Start date</label>
                <input className="input" type="date" value={bForm.start_date} min={today}
                  onChange={e => setB('start_date', e.target.value)} /></div>
              <div><label className="label">End date</label>
                <input className="input" type="date" value={bForm.end_date} min={bForm.start_date}
                  onChange={e => setB('end_date', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="label">Pickup time</label>
                <input className="input" type="time" value={bForm.pickup_time}
                  onChange={e => setB('pickup_time', e.target.value)} /></div>
              <div><label className="label">Passengers</label>
                <input className="input" type="number" min={1} max={activeVeh.capacity}
                  value={bForm.passenger_count} onChange={e => setB('passenger_count', e.target.value)} /></div>
            </div>
            <div className="mb-3">
              <label className="label">Purpose</label>
              <select className="input" value={bForm.purpose} onChange={e => setB('purpose', e.target.value)}>
                {PURPOSES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>

            <div className="mb-3">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer mb-2">
                <input type="checkbox" checked={bForm.need_driver}
                  onChange={e => setB('need_driver', e.target.checked)} className="rounded" />
                I need a driver assigned
              </label>
              {bForm.need_driver && (
                <select className="input" value={bForm.driver_id} onChange={e => setB('driver_id', e.target.value)}>
                  <option value="">— select a driver —</option>
                  {availableDrivers.map(d => (
                    <option key={d.id} value={d.id}>{d.full_name} ({d.license_type ?? 'Standard'})</option>
                  ))}
                </select>
              )}
            </div>

            <div className="mb-4">
              <label className="label">Notes <span className="normal-case font-normal text-gray-400">(optional)</span></label>
              <textarea className="input" rows={2} value={bForm.notes}
                onChange={e => setB('notes', e.target.value)}
                placeholder="Route, special requirements, contact info..." />
            </div>

            <div className="flex items-center justify-between py-3 border-t border-gray-100 mb-4">
              <span className="text-sm text-gray-500">
                {days(bForm.start_date, bForm.end_date)} day{days(bForm.start_date, bForm.end_date) > 1 ? 's' : ''} × ${activeVeh.daily_rate}
              </span>
              <span className="text-base font-medium text-gray-900">Total: ${totalCost.toLocaleString()}</span>
            </div>

            {bookingError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{bookingError}</p>}

            <div className="flex gap-2 justify-end">
              <button className="btn" onClick={() => setActiveVeh(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmBooking} disabled={saving}>
                {saving ? 'Confirming...' : 'Confirm booking →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
