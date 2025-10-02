'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { Calendar, Clock, User, LogOut, Stethoscope, TrendingUp, Users, DollarSign } from 'lucide-react'
import Link from 'next/link'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

interface Appointment {
  _id: string
  appointmentDate: string
  appointmentTime: {
    startTime: string
    endTime: string
  }
  status: string
  reason: string
  symptoms?: string
  notes?: string
  prescription?: string
  patient: {
    _id: string
    name: string
    email: string
    phone: string
    dateOfBirth?: string
    gender?: string
  }
}

interface DashboardStats {
  totalAppointments: number
  todayAppointments: number
  completedAppointments: number
  totalRevenue: number
}

export default function DoctorDashboard() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [stats, setStats] = useState<DashboardStats>({
    totalAppointments: 0,
    todayAppointments: 0,
    completedAppointments: 0,
    totalRevenue: 0
  })
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    if (!user || user.role !== 'doctor') {
      router.push('/auth/login')
      return
    }
    fetchAppointments()
    fetchStats()
  }, [user, router, selectedDate])

  const fetchAppointments = async () => {
    try {
      const response = await api.get(`/appointments?date=${selectedDate}`)
      setAppointments(response.data.appointments)
    } catch (error) {
      console.error('Error fetching appointments:', error)
      toast.error('Failed to fetch appointments')
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const [appointmentsRes, todayRes, completedRes] = await Promise.all([
        api.get('/appointments'),
        api.get(`/appointments?date=${new Date().toISOString().split('T')[0]}`),
        api.get('/appointments?status=completed')
      ])

      const totalAppointments = appointmentsRes.data.pagination.total
      const todayAppointments = todayRes.data.pagination.total
      const completedAppointments = completedRes.data.pagination.total
      
      // Calculate total revenue from completed appointments
      const totalRevenue = completedRes.data.appointments.reduce((sum: number, apt: Appointment) => {
        return sum + (apt.patient ? 500 : 0) // Assuming average consultation fee
      }, 0)

      setStats({
        totalAppointments,
        todayAppointments,
        completedAppointments,
        totalRevenue
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const updateAppointmentStatus = async (appointmentId: string, status: string, notes?: string, prescription?: string) => {
    try {
      const updateData: any = { status }
      if (notes) updateData.notes = notes
      if (prescription) updateData.prescription = prescription
      
      await api.put(`/appointments/${appointmentId}`, updateData)
      toast.success('Appointment updated successfully')
      fetchAppointments()
    } catch (error) {
      console.error('Error updating appointment:', error)
      toast.error('Failed to update appointment')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-yellow-100 text-yellow-800'
      case 'confirmed':
        return 'bg-blue-100 text-blue-800'
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      case 'no-show':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <Stethoscope className="h-8 w-8 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900">Doctor Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <User className="h-5 w-5 text-gray-400" />
                <span className="text-sm text-gray-700">Dr. {user?.name}</span>
              </div>
              <button
                onClick={logout}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, Dr. {user?.name}!
          </h2>
          <p className="text-gray-600">
            Manage your appointments and patient care.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-primary-100 p-3 rounded-lg">
                <Calendar className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Appointments</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalAppointments}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-secondary-100 p-3 rounded-lg">
                <Clock className="h-6 w-6 text-secondary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Today's Appointments</p>
                <p className="text-2xl font-bold text-gray-900">{stats.todayAppointments}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-green-100 p-3 rounded-lg">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">{stats.completedAppointments}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-purple-100 p-3 rounded-lg">
                <DollarSign className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-900">₹{stats.totalRevenue}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link
            href="/doctor/profile"
            className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-primary-100 p-3 rounded-lg">
                <User className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Update Profile</h3>
                <p className="text-sm text-gray-600">Manage your professional information</p>
              </div>
            </div>
          </Link>

          <Link
            href="/doctor/schedule"
            className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-secondary-100 p-3 rounded-lg">
                <Calendar className="h-6 w-6 text-secondary-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Manage Schedule</h3>
                <p className="text-sm text-gray-600">Set your working hours</p>
              </div>
            </div>
          </Link>

          <Link
            href="/doctor/patients"
            className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center space-x-4">
              <div className="bg-purple-100 p-3 rounded-lg">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">View Patients</h3>
                <p className="text-sm text-gray-600">Browse patient history</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Appointments Section */}
        <div className="bg-white rounded-lg shadow-sm">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Appointments</h3>
              <div className="flex items-center space-x-4">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
          <div className="p-6">
            {appointments.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">No appointments for this date</h4>
                <p className="text-gray-600">Your schedule is clear for {formatDate(selectedDate)}.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <div
                    key={appointment._id}
                    className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-2">
                          <h4 className="font-semibold text-gray-900">
                            {appointment.patient.name}
                          </h4>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                            {appointment.status}
                          </span>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-500 mb-2">
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>{formatDate(appointment.appointmentDate)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="h-4 w-4" />
                            <span>
                              {formatTime(appointment.appointmentTime.startTime)} - {formatTime(appointment.appointmentTime.endTime)}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">
                          <strong>Reason:</strong> {appointment.reason}
                        </p>
                        {appointment.symptoms && (
                          <p className="text-sm text-gray-600 mb-2">
                            <strong>Symptoms:</strong> {appointment.symptoms}
                          </p>
                        )}
                        <div className="text-sm text-gray-500">
                          <p><strong>Email:</strong> {appointment.patient.email}</p>
                          <p><strong>Phone:</strong> {appointment.patient.phone}</p>
                          {appointment.patient.dateOfBirth && (
                            <p><strong>Age:</strong> {new Date().getFullYear() - new Date(appointment.patient.dateOfBirth).getFullYear()} years</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Appointment Actions */}
                    {appointment.status === 'scheduled' && (
                      <div className="flex items-center space-x-4 pt-4 border-t border-gray-200">
                        <button
                          onClick={() => updateAppointmentStatus(appointment._id, 'confirmed')}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => updateAppointmentStatus(appointment._id, 'cancelled')}
                          className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {appointment.status === 'confirmed' && (
                      <div className="pt-4 border-t border-gray-200">
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Consultation Notes
                          </label>
                          <textarea
                            id={`notes-${appointment._id}`}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            placeholder="Add consultation notes..."
                            defaultValue={appointment.notes || ''}
                          />
                        </div>
                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Prescription
                          </label>
                          <textarea
                            id={`prescription-${appointment._id}`}
                            rows={3}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                            placeholder="Add prescription details..."
                            defaultValue={appointment.prescription || ''}
                          />
                        </div>
                        <div className="flex items-center space-x-4">
                          <button
                            onClick={() => {
                              const notes = (document.getElementById(`notes-${appointment._id}`) as HTMLTextAreaElement)?.value
                              const prescription = (document.getElementById(`prescription-${appointment._id}`) as HTMLTextAreaElement)?.value
                              updateAppointmentStatus(appointment._id, 'completed', notes, prescription)
                            }}
                            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                          >
                            Mark as Completed
                          </button>
                          <button
                            onClick={() => updateAppointmentStatus(appointment._id, 'no-show')}
                            className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 transition-colors"
                          >
                            No Show
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
