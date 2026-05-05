'use client'
// app/dashboard/owner/OwnerFleet.tsx
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Vehicle, Booking } from '@/lib/types'

const VEHICLE_TYPES = ['Passenger van','Shuttle','SUV','Mini-bus','Full-size bus','Wheelchair-accessible','Sedan','Cargo van']
const PURPOSES = ['Workforce / commuter transport','Community trip','Event mobility','Medical access','Rural / suburban mobility','Other']

export default function OwnerFleet({
  userId,
  initialVehicles,
  initialBookings,
}: {
  userId: string
  initialVehicles: Vehicle[]
  initialBookings: Booking[]
}) {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState<'fleet'|'bookings'|'earnings'>('fleet')
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [bookings, setBookings] = useState(initialBookings)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    type: 'Passenger van', make_model: '', year: '2020', capacity: '8',
    plate: '', location: '', daily_rate: '100', availability_notes: '',
    ada_accessible: false, notes: ''
  })

  const set = (k: string, v: string | boolean) => setForm(f => ({ ...f, [k]: v }))

  async function saveVehicle() {
    if (!form.make_model || !form.plate) return
    setSaving(true)
    const { data, error } = await supabase.from('vehicles').insert({
      owner_id: userId,
      type: form.type,
      make_model: form.make_model,
      year: parseInt(form.year),
      capacity: parseInt(form.capacity),
      plate: form.plate,
      location: form.location,
      daily_rate: parseFloat(form.daily_rate),
      availability_notes: form.availability_notes,
      ada_accessible: form.ada_accessible,
      notes: form.notes,
      status: 'available',
    }).select().single()
    setSaving(false)
    if (!error && data) {
      setVehicles(v => [data, ...v])
      setShowAdd(false)
      setForm({ type:'Passenger van', make_model:'', year:'2020', capacity:'8', plate:'', location:'', daily_rate:'100', availability_notes:'', ada_accessible:false, notes:'' })
    }
  }

  async function toggleStatus(v: Vehicle) {
    const next = v.status === 'available' ? 'inactive' : 'available'
    await supabase.from('vehicles').update({ status: next }).eq('id', v.id)
    setVehicles(vs => vs.map(x => x.id === v.id ? { ...x, status: next } : x))
  }

  async function updateBookingStatus(id: string, status: Booking['status']) {
    await supabase.from('bookings').update({ status }).eq('id', id)
    setBookings(bs => bs.map(b => b.id === id ? { ...b, status } : b))
  }

  const completed = bookings.filter(b => b.status === 'completed')
  const totalEarned = completed.reduce((s, b) => s + Number(b.total_amount), 0)

  const tabs = [
    { id: 'fleet', label: `Fleet (${vehicles.length})` },
    { id: 'bookings', label: `Bookings (${bookings.length})` },
    { id: 'earnings', label: 'Earnings' },
  ]

  return (
    <>
      <div className="tab-bar">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={`tab ${tab === t.id ? 'tab-active' : ''}`}>{t.label}</button>
        ))}
      </div>

      {tab === 'fleet' && (
        <>
          <div className="section-head">
            <span className="section-title">Registered vehicles</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add vehicle</button>
          </div>
          {vehicles.length === 0
            ? <div className="empty-state">No vehicles yet. Add your first one to get started.</div>
            : vehicles.map(v => (
              <div key={v.id} className="card mb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">{v.type} — {v.make_model} ({v.year})</span>
                      <span className={`badge badge-${v.status}`}>{v.status}</span>
                    </div>
                    <p className="text-sm text-gray-500">{v.capacity} passengers · Plate: {v.plate} · {v.location}</p>
                    <p className="text-sm text-gray-400 mt-1">{v.availability_notes || 'No availability notes'}</p>
                    <div className="flex gap-3 mt-2 text-sm">
                      <span className="font-medium text-gray-900">${v.daily_rate}/day</span>
                      {v.ada_accessible && <span className="badge badge-available">ADA accessible</span>}
                    </div>
                  </div>
                  <button className="btn btn-sm" onClick={() => toggleStatus(v)}>
                    {v.status === 'available' ? 'Set inactive' : 'Set available'}
                  </button>
                </div>
              </div>
            ))
          }
        </>
      )}

      {tab === 'bookings' && (
        <>
          <div className="section-head"><span className="section-title">Incoming reservations</span></div>
          {bookings.length === 0
            ? <div className="empty-state">No bookings yet for your vehicles.</div>
            : bookings.map(b => {
              const v = vehicles.find(x => x.id === b.vehicle_id)
              return (
                <div key={b.id} className="card mb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{(b.renter as any)?.full_name ?? 'Renter'}</span>
                        <span className={`badge badge-${b.status}`}>{b.status}</span>
                      </div>
                      <p className="text-sm text-gray-500">
                        {v?.type} — {v?.make_model} · {b.start_date}{b.end_date !== b.start_date ? ` → ${b.end_date}` : ''} · {b.passenger_count} pax
                      </p>
                      <p className="text-sm text-gray-400 mt-1">{b.purpose}</p>
                      {b.notes && <p className="text-xs text-gray-400 mt-1 italic">"{b.notes}"</p>}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-base font-medium text-gray-900">${Number(b.total_amount).toLocaleString()}</span>
                      {b.status === 'confirmed' && (
                        <div className="flex gap-1">
                          <button className="btn btn-sm" onClick={() => updateBookingStatus(b.id, 'active')}>Start trip</button>
                          <button className="btn btn-sm btn-danger" onClick={() => updateBookingStatus(b.id, 'cancelled')}>Cancel</button>
                        </div>
                      )}
                      {b.status === 'active' && (
                        <button className="btn btn-primary btn-sm" onClick={() => updateBookingStatus(b.id, 'completed')}>Mark complete</button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          }
        </>
      )}

      {tab === 'earnings' && (
        <>
          <div className="section-head"><span className="section-title">Earnings summary</span></div>
          {vehicles.map(v => {
            const vb = completed.filter(b => b.vehicle_id === v.id)
            const earned = vb.reduce((s, b) => s + Number(b.total_amount), 0)
            return (
              <div key={v.id} className="card mb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{v.type} — {v.make_model}</p>
                    <p className="text-sm text-gray-500">{vb.length} completed trips</p>
                  </div>
                  <span className="text-lg font-medium text-brand-green">${earned.toLocaleString()}</span>
                </div>
              </div>
            )
          })}
          <div className="text-right text-sm font-medium text-gray-700 mt-2">
            Total earned: <span className="text-base text-gray-900">${totalEarned.toLocaleString()}</span>
          </div>
        </>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-medium text-gray-900 mb-5">Register a vehicle</h2>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="label">Vehicle type</label>
                <select className="input" value={form.type} onChange={e => set('type', e.target.value)}>
                  {VEHICLE_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Make / model</label>
                <input className="input" value={form.make_model} onChange={e => set('make_model', e.target.value)} placeholder="Ford Transit" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-3">
              <div><label className="label">Year</label><input className="input" type="number" value={form.year} onChange={e => set('year', e.target.value)} /></div>
              <div><label className="label">Capacity</label><input className="input" type="number" value={form.capacity} onChange={e => set('capacity', e.target.value)} /></div>
              <div><label className="label">Daily rate ($)</label><input className="input" type="number" value={form.daily_rate} onChange={e => set('daily_rate', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="label">License plate</label><input className="input" value={form.plate} onChange={e => set('plate', e.target.value)} placeholder="MO-ABC123" /></div>
              <div><label className="label">Base ZIP / location</label><input className="input" value={form.location} onChange={e => set('location', e.target.value)} placeholder="64101" /></div>
            </div>
            <div className="mb-3">
              <label className="label">Availability windows</label>
              <input className="input" value={form.availability_notes} onChange={e => set('availability_notes', e.target.value)} placeholder="Weekday mornings, weekends..." />
            </div>
            <div className="mb-3">
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Insurance status, restrictions..." />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 mb-5 cursor-pointer">
              <input type="checkbox" checked={form.ada_accessible} onChange={e => set('ada_accessible', e.target.checked)} className="rounded" />
              ADA accessible vehicle
            </label>
            <div className="flex gap-2 justify-end pt-4 border-t border-gray-100">
              <button className="btn" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveVehicle} disabled={saving}>
                {saving ? 'Saving...' : 'Save vehicle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
