'use client'
// app/dashboard/driver/DriverView.tsx
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { DriverAvailability, Booking } from '@/lib/types'

const VEH_PREFS = ['Any available vehicle','Passenger van','Shuttle','Mini-bus','SUV','Sedan']

export default function DriverView({
  userId,
  initialAvailability,
  initialAssignments,
}: {
  userId: string
  initialAvailability: DriverAvailability[]
  initialAssignments: Booking[]
}) {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0]

  const [tab, setTab] = useState<'availability'|'assignments'|'triplog'>('availability')
  const [slots, setSlots] = useState(initialAvailability)
  const [assignments, setAssignments] = useState(initialAssignments)
  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    date_from: today, date_to: today,
    time_start: '07:00', time_end: '18:00',
    license_info: '', vehicle_preference: '', notes: ''
  })

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function saveSlot() {
    if (!form.date_from) return
    setSaving(true)
    const { data, error } = await supabase.from('driver_availability').insert({
      driver_id: userId,
      date_from: form.date_from,
      date_to: form.date_to,
      time_start: form.time_start,
      time_end: form.time_end,
      license_info: form.license_info,
      vehicle_preference: form.vehicle_preference || null,
      notes: form.notes,
    }).select().single()
    setSaving(false)
    if (!error && data) {
      setSlots(s => [data, ...s])
      setShowAdd(false)
    }
  }

  async function deleteSlot(id: string) {
    await supabase.from('driver_availability').delete().eq('id', id)
    setSlots(s => s.filter(x => x.id !== id))
  }

  async function updateTripStatus(id: string, status: Booking['status']) {
    await supabase.from('bookings').update({ status }).eq('id', id)
    setAssignments(as => as.map(a => a.id === id ? { ...a, status } : a))
  }

  const activeAssignments = assignments.filter(a => ['confirmed','active'].includes(a.status))
  const completedAssignments = assignments.filter(a => a.status === 'completed')

  return (
    <>
      <div className="tab-bar">
        <button className={`tab ${tab === 'availability' ? 'tab-active' : ''}`} onClick={() => setTab('availability')}>
          Availability ({slots.length})
        </button>
        <button className={`tab ${tab === 'assignments' ? 'tab-active' : ''}`} onClick={() => setTab('assignments')}>
          Active assignments ({activeAssignments.length})
        </button>
        <button className={`tab ${tab === 'triplog' ? 'tab-active' : ''}`} onClick={() => setTab('triplog')}>
          Trip log ({completedAssignments.length})
        </button>
      </div>

      {tab === 'availability' && (
        <>
          <div className="section-head">
            <span className="section-title">Your availability slots</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Add slot</button>
          </div>
          {slots.length === 0
            ? <div className="empty-state">No slots added. Add your availability to start receiving assignments.</div>
            : slots.map(s => (
              <div key={s.id} className="card mb-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-gray-900">
                      {s.date_from}{s.date_to !== s.date_from ? ` → ${s.date_to}` : ''}
                    </p>
                    <p className="text-sm text-gray-500">{s.time_start} – {s.time_end}</p>
                    {s.license_info && <p className="text-xs text-gray-400 mt-1">License: {s.license_info}</p>}
                    {s.vehicle_preference && <p className="text-xs text-gray-400">Preference: {s.vehicle_preference}</p>}
                    {s.notes && <p className="text-xs text-gray-400 italic mt-1">"{s.notes}"</p>}
                  </div>
                  <button className="btn btn-sm btn-danger" onClick={() => deleteSlot(s.id)}>Remove</button>
                </div>
              </div>
            ))
          }
        </>
      )}

      {tab === 'assignments' && (
        <>
          <div className="section-head"><span className="section-title">Active & upcoming assignments</span></div>
          {activeAssignments.length === 0
            ? <div className="empty-state">No active assignments. Add availability slots to get matched with trips.</div>
            : activeAssignments.map(a => {
              const v = a.vehicle as any
              const r = a.renter as any
              return (
                <div key={a.id} className="card mb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">{v?.type} — {v?.make_model}</span>
                        <span className={`badge badge-${a.status}`}>{a.status}</span>
                      </div>
                      <p className="text-sm text-gray-500">
                        {a.start_date}{a.end_date !== a.start_date ? ` → ${a.end_date}` : ''} · {a.pickup_time} · {a.passenger_count} pax
                      </p>
                      <p className="text-sm text-gray-400 mt-1">{a.purpose}</p>
                      <p className="text-xs text-gray-400 mt-1">Renter: {r?.full_name} · {r?.organization}</p>
                      {a.notes && <p className="text-xs text-gray-400 italic mt-1">"{a.notes}"</p>}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-sm font-medium text-gray-700">
                        ~${Math.round(Number(a.total_amount) * 0.25)} est.
                      </span>
                      {a.status === 'confirmed' && (
                        <button className="btn btn-primary btn-sm" onClick={() => updateTripStatus(a.id, 'active')}>
                          Start trip
                        </button>
                      )}
                      {a.status === 'active' && (
                        <button className="btn btn-primary btn-sm" onClick={() => updateTripStatus(a.id, 'completed')}>
                          Complete trip
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          }
        </>
      )}

      {tab === 'triplog' && (
        <>
          <div className="section-head"><span className="section-title">Completed trips</span></div>
          {completedAssignments.length === 0
            ? <div className="empty-state">No completed trips yet.</div>
            : completedAssignments.map(a => {
              const v = a.vehicle as any
              return (
                <div key={a.id} className="card mb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-gray-900">{v?.type} — {v?.make_model}</p>
                      <p className="text-sm text-gray-500">{a.start_date}{a.end_date !== a.start_date ? ` → ${a.end_date}` : ''} · {a.purpose}</p>
                      <p className="text-xs text-gray-400 mt-1">{a.passenger_count} passengers</p>
                    </div>
                    <div className="text-right">
                      <span className={`badge badge-completed`}>completed</span>
                      <p className="text-sm font-medium text-brand-green mt-1">
                        +${Math.round(Number(a.total_amount) * 0.25)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })
          }
          <div className="text-right text-sm font-medium text-gray-700 mt-2">
            Total earned: <span className="text-base text-brand-green">
              ${Math.round(completedAssignments.reduce((s, a) => s + Number(a.total_amount) * 0.25, 0)).toLocaleString()}
            </span>
          </div>
        </>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 w-full max-w-md">
            <h2 className="text-base font-medium text-gray-900 mb-5">Add availability slot</h2>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="label">From</label><input className="input" type="date" min={today} value={form.date_from} onChange={e => set('date_from', e.target.value)} /></div>
              <div><label className="label">To</label><input className="input" type="date" min={form.date_from} value={form.date_to} onChange={e => set('date_to', e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="label">Start time</label><input className="input" type="time" value={form.time_start} onChange={e => set('time_start', e.target.value)} /></div>
              <div><label className="label">End time</label><input className="input" type="time" value={form.time_end} onChange={e => set('time_end', e.target.value)} /></div>
            </div>
            <div className="mb-3">
              <label className="label">License / endorsements</label>
              <input className="input" value={form.license_info} onChange={e => set('license_info', e.target.value)} placeholder="e.g. CDL-B, Passenger endorsement" />
            </div>
            <div className="mb-3">
              <label className="label">Vehicle preference</label>
              <select className="input" value={form.vehicle_preference} onChange={e => set('vehicle_preference', e.target.value)}>
                {VEH_PREFS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="mb-5">
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Geography, hourly rate, special skills..." />
            </div>
            <div className="flex gap-2 justify-end pt-4 border-t border-gray-100">
              <button className="btn" onClick={() => setShowAdd(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveSlot} disabled={saving}>
                {saving ? 'Saving...' : 'Save slot'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
