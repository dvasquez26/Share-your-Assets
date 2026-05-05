'use client'
// components/layout/Navbar.tsx
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { Profile } from '@/lib/types'

const ROLE_LABELS: Record<string, string> = {
  owner: 'Asset owner',
  renter: 'Renter',
  driver: 'Driver',
  admin: 'Admin — MARC',
}

export default function Navbar({ profile }: { profile: Profile }) {
  const supabase = createClient()
  const router = useRouter()

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  return (
    <nav className="sticky top-0 z-10 bg-white border-b border-gray-100">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <div>
          <span className="text-sm font-medium text-gray-900">Share Your Assets</span>
          <span className="ml-2 text-xs text-gray-400">MARC pilot</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-gray-900">{profile.full_name}</p>
            <p className="text-xs text-gray-400">{ROLE_LABELS[profile.role] ?? profile.role}</p>
          </div>
          <span className={`badge badge-${profile.role}`}>{profile.role}</span>
          <button onClick={signOut} className="btn btn-sm">Sign out</button>
        </div>
      </div>
    </nav>
  )
}
