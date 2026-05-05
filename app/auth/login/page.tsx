'use client'
// app/auth/login/page.tsx
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { UserRole } from '@/lib/types'

const ROLES: { value: UserRole; label: string; desc: string; icon: string }[] = [
  { value: 'owner',  label: 'Asset owner',  desc: 'I have vehicles to share', icon: '🏢' },
  { value: 'renter', label: 'Renter',        desc: 'I need a vehicle',         icon: '📍' },
  { value: 'driver', label: 'Driver',        desc: 'I offer driving services', icon: '🧑‍✈️' },
  { value: 'admin',  label: 'Admin',         desc: 'MARC / pilot operator',    icon: '⚙️' },
]

export default function LoginPage() {
  const supabase = createClient()
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [role, setRole] = useState<UserRole | null>(null)
  const [form, setForm] = useState({ email: '', password: '', name: '', org: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (mode === 'signup') {
      if (!role) { setError('Please select a role'); setLoading(false); return }
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.name, organization: form.org, role }
        }
      })
      if (error) { setError(error.message); setLoading(false); return }
      router.push(`/dashboard/${role}`)
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email, password: form.password
      })
      if (error) { setError(error.message); setLoading(false); return }
      router.push('/')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50">
      <div className="w-full max-w-md">
        <div className="text-xs font-medium tracking-widest text-gray-400 uppercase mb-2">
          MARC · Greater Kansas City
        </div>
        <h1 className="text-2xl font-medium text-gray-900 mb-1">Share Your Assets</h1>
        <p className="text-sm text-gray-500 mb-8">Regional Mobility Pilot Platform</p>

        <div className="bg-white border border-gray-100 rounded-2xl p-6">
          <div className="flex gap-1 mb-6 bg-gray-50 rounded-lg p-1">
            {(['login','signup'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 py-2 text-sm rounded-md transition-colors ${mode === m ? 'bg-white font-medium text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {m === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Full name</label>
                    <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Smith" required />
                  </div>
                  <div>
                    <label className="label">Organization</label>
                    <input className="input" value={form.org} onChange={e => set('org', e.target.value)} placeholder="First Baptist KC" required />
                  </div>
                </div>
                <div>
                  <label className="label">Your role</label>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLES.map(r => (
                      <button type="button" key={r.value} onClick={() => setRole(r.value)}
                        className={`text-left p-3 border rounded-xl transition-all ${role === r.value ? 'border-brand-green bg-brand-green-light' : 'border-gray-100 hover:border-gray-200 bg-white'}`}>
                        <div className="text-lg mb-1">{r.icon}</div>
                        <div className="text-sm font-medium text-gray-900">{r.label}</div>
                        <div className="text-xs text-gray-500">{r.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="••••••••" required minLength={6} />
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

            <button type="submit" disabled={loading}
              className="btn btn-primary w-full py-2.5">
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign in →' : 'Create account →'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Share Your Assets Pilot · Powered by MARC
        </p>
      </div>
    </div>
  )
}
