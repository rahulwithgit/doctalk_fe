'use client'

import { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { Calendar, Clock, MapPin, User, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'

interface Doctor {
  _id: string
  specialization: string
  experience: number
  consultationFee: number
  location: {
    clinicName?: string
    address: {
      street: string
      city: string
      state: string
      zipCode: string
    }
  }
  user: {
    name: string
    email: string
    phone: string
  }
  workingHours: Array<{
    day: string
    startTime: string
    endTime: string
    isAvailable: boolean
  }>
}

interface BookingForm {
  appointmentDate: string
  appointmentTime: {
    startTime: string
    endTime: string
  }
  reason: string
  symptoms: string
  isOnline: boolean
}

export default function BookAppointmentPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user } = useAuth()
  const doctorId = searchParams.get('doctorId')
  
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [availableSlots, setAvailableSlots] = useState<any[]>([])
  const [selectedDate, setSelectedDate] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm<BookingForm>()

  const selectedDateValue = watch('appointmentDate')

  useEffect(() => {
    if (!user || user.role !== 'patient') {
      router.push('/auth/login')
      return
    }
    
    if (doctorId) {
      fetchDoctorDetails()
    } else {
      router.push('/doctors')
    }
  }, [doctorId, user, router])

  useEffect(() => {
    if (selectedDateValue && doctor) {
      fetchAvailableSlots(selectedDateValue)
    }
  }, [selectedDateValue, doctor])

  const fetchDoctorDetails = async () => {
    try {
      const response = await api.get(`/doctors/${doctorId}`)
      setDoctor(response.data)
    } catch (error) {
      console.error('Error fetching doctor details:', error)
      toast.error('Failed to fetch doctor details')
      router.push('/doctors')
    } finally {
      setLoading(false)
    }
  }

  const fetchAvailableSlots = async (date: string) => {
    try {
      const startDate = new Date(date)
      const endDate = new Date(date)
      endDate.setDate(endDate.getDate() + 1)
      
      const response = await api.get(
        `/doctors/${doctorId}/availability?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`
      )
      setAvailableSlots(response.data.availability[date] || [])
    } catch (error) {
      console.error('Error fetching availability:', error)
      setAvailableSlots([])
    }
  }

  const generateTimeSlots = (startTime: string, endTime: string) => {
    const slots = []
    const start = new Date(`2000-01-01T${startTime}`)
    const end = new Date(`2000-01-01T${endTime}`)
    
    while (start < end) {
      const slotStart = start.toTimeString().slice(0, 5)
      start.setMinutes(start.getMinutes() + 30)
      const slotEnd = start.toTimeString().slice(0, 5)
      
      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        isBooked: false
      })
    }
    
    return slots
  }

  const getAvailableTimeSlots = () => {
    if (!doctor || !selectedDateValue) return []
    
    const dayName = new Date(selectedDateValue).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()
    const workingDay = doctor.workingHours.find(wh => wh.day === dayName && wh.isAvailable)
    
    if (!workingDay) return []
    
    return generateTimeSlots(workingDay.startTime, workingDay.endTime)
  }

  const onSubmit = async (data: BookingForm) => {
    if (!doctor) return
    
    setSubmitting(true)
    try {
      // Parse appointment time if it's a string
      let appointmentTime = data.appointmentTime
      if (typeof appointmentTime === 'string') {
        appointmentTime = JSON.parse(appointmentTime)
      }
      
      await api.post('/appointments', {
        doctorId: doctor._id,
        appointmentDate: data.appointmentDate,
        appointmentTime: appointmentTime,
        reason: data.reason,
        symptoms: data.symptoms,
        isOnline: data.isOnline === 'true'
      })
      
      toast.success('Appointment booked successfully!')
      router.push('/patient/dashboard')
    } catch (error: any) {
      console.error('Error booking appointment:', error)
      toast.error(error.response?.data?.message || 'Failed to book appointment')
    } finally {
      setSubmitting(false)
    }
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

  if (!doctor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Doctor not found</h2>
          <Link
            href="/doctors"
            className="bg-primary-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-700 transition-colors"
          >
            Browse Doctors
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center space-x-4">
              <Link
                href="/doctors"
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-5 w-5" />
                <span>Back to Doctors</span>
              </Link>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Book Appointment</h1>
            <div></div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Doctor Info */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Doctor Information</h3>
              
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900">Dr. {doctor.user.name}</h4>
                  <p className="text-primary-600">{doctor.specialization}</p>
                </div>
                
                <div className="space-y-2 text-sm text-gray-600">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4" />
                    <span>{doctor.experience} years experience</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4" />
                    <span>{doctor.location.address.city}, {doctor.location.address.state}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <User className="h-4 w-4" />
                    <span>₹{doctor.consultationFee} consultation fee</span>
                  </div>
                </div>

                {doctor.location.clinicName && (
                  <div className="pt-4 border-t border-gray-200">
                    <h5 className="font-medium text-gray-900 mb-2">Clinic</h5>
                    <p className="text-sm text-gray-600">{doctor.location.clinicName}</p>
                    <p className="text-sm text-gray-600">
                      {doctor.location.address.street}<br />
                      {doctor.location.address.city}, {doctor.location.address.state} {doctor.location.address.zipCode}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Booking Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Book Your Appointment</h3>
              
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Date Selection */}
                <div>
                  <label htmlFor="appointmentDate" className="block text-sm font-medium text-gray-700 mb-2">
                    Select Date
                  </label>
                  <input
                    {...register('appointmentDate', { required: 'Please select a date' })}
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                  {errors.appointmentDate && (
                    <p className="mt-1 text-sm text-red-600">{errors.appointmentDate.message}</p>
                  )}
                </div>

                {/* Time Selection */}
                {selectedDateValue && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Time Slot
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {getAvailableTimeSlots().map((slot, index) => (
                        <label key={index} className="relative">
                          <input
                            {...register('appointmentTime', { required: 'Please select a time slot' })}
                            type="radio"
                            value={JSON.stringify(slot)}
                            className="sr-only"
                          />
                          <div className={`p-3 border-2 rounded-lg cursor-pointer transition-colors text-center ${
                            watch('appointmentTime') === JSON.stringify(slot)
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-gray-200 hover:border-gray-300'
                          }`}>
                            <div className="text-sm font-medium">
                              {formatTime(slot.startTime)}
                            </div>
                            <div className="text-xs text-gray-500">
                              {formatTime(slot.endTime)}
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                    {errors.appointmentTime && (
                      <p className="mt-1 text-sm text-red-600">{errors.appointmentTime.message}</p>
                    )}
                  </div>
                )}

                {/* Reason */}
                <div>
                  <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-2">
                    Reason for Visit
                  </label>
                  <textarea
                    {...register('reason', { required: 'Please provide a reason for the visit' })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Describe the reason for your appointment..."
                  />
                  {errors.reason && (
                    <p className="mt-1 text-sm text-red-600">{errors.reason.message}</p>
                  )}
                </div>

                {/* Symptoms */}
                <div>
                  <label htmlFor="symptoms" className="block text-sm font-medium text-gray-700 mb-2">
                    Symptoms (Optional)
                  </label>
                  <textarea
                    {...register('symptoms')}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="Describe any symptoms you're experiencing..."
                  />
                </div>

                {/* Consultation Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Consultation Type
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        {...register('isOnline')}
                        type="radio"
                        value="false"
                        className="mr-3"
                      />
                      <span>In-person consultation</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        {...register('isOnline')}
                        type="radio"
                        value="true"
                        className="mr-3"
                      />
                      <span>Online consultation</span>
                    </label>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-6 border-t border-gray-200">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-primary-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <div className="flex items-center justify-center">
                        <div className="loading-spinner mr-2"></div>
                        Booking Appointment...
                      </div>
                    ) : (
                      'Book Appointment'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
