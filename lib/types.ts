// lib/types.ts

export type UserRole = 'owner' | 'renter' | 'driver' | 'admin'

export interface Profile {
  id: string
  email: string
  full_name: string
  organization: string
  role: UserRole
  phone?: string
  license_type?: string
  license_years?: number
  created_at: string
}

export interface Vehicle {
  id: string
  owner_id: string
  type: string
  make_model: string
  year: number
  capacity: number
  plate: string
  location: string
  daily_rate: number
  availability_notes: string
  status: 'available' | 'booked' | 'inactive'
  ada_accessible: boolean
  notes?: string
  created_at: string
  // joined
  owner?: Profile
}

export interface Booking {
  id: string
  vehicle_id: string
  renter_id: string
  driver_id?: string
  start_date: string
  end_date: string
  pickup_time: string
  passenger_count: number
  purpose: string
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled'
  total_amount: number
  notes?: string
  created_at: string
  // joined
  vehicle?: Vehicle
  renter?: Profile
  driver?: Profile
}

export interface DriverAvailability {
  id: string
  driver_id: string
  date_from: string
  date_to: string
  time_start: string
  time_end: string
  license_info: string
  vehicle_preference?: string
  notes?: string
  created_at: string
  driver?: Profile
}

export interface TripLog {
  id: string
  booking_id: string
  event: 'created' | 'confirmed' | 'started' | 'completed' | 'incident' | 'cancelled'
  notes?: string
  created_by: string
  created_at: string
}
