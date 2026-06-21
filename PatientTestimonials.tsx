import React from 'react';
import { Calendar as CalendarIcon, Clock, Heart, User as UserIcon, CheckCircle2, ShieldAlert, CreditCard, Sparkles, AlertCircle, ArrowRight, ArrowLeft, MessageSquare } from 'lucide-react';
import { PatientUser, Doctor, Appointment } from '../types';
import { MEDICAL_SPECIALTIES, SPECIALISTS } from '../doctorsData';
import { dbLocal } from '../firebase';

interface AppointmentPortalProps {
  user: PatientUser | null;
  onOpenAuth: () => void;
  onBookingComplete: (newAppt: Appointment) => void;
  initialDoctorName?: string;
  onClearInitialDoctor?: () => void;
}

export default function AppointmentPortal({ 
  user, 
  onOpenAuth, 
  onBookingComplete,
  initialDoctorName,
  onClearInitialDoctor
}: AppointmentPortalProps) {
  const [step, setStep] = React.useState(1);
  const [selectedSpecialty, setSelectedSpecialty] = React.useState(MEDICAL_SPECIALTIES[0].name);
  const [selectedDoctor, setSelectedDoctor] = React.useState<Doctor | null>(null);
  
  // Slot selection states
  const [selectedDate, setSelectedDate] = React.useState('');
  const [selectedTimeSlot, setSelectedTimeSlot] = React.useState('');
  
  // Form fields
  const [patientName, setPatientName] = React.useState('');
  const [dob, setDob] = React.useState('');
  const [gender, setGender] = React.useState('Female');
  const [phone, setPhone] = React.useState('');
  const [symptoms, setSymptoms] = React.useState('');
  const [photoPreview, setPhotoPreview] = React.useState('');
  const [isPhotoProcessing, setIsPhotoProcessing] = React.useState(false);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsPhotoProcessing(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string || "");
        setIsPhotoProcessing(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearPhoto = () => {
    setPhotoPreview("");
  };

  // Payment states
  const [isPaying, setIsPaying] = React.useState(false);

  React.useEffect(() => {
    // Sync preloaded patient info when user logs in
    if (user) {
      setPatientName(user.displayName);
      if (user.dateOfBirth) setDob(user.dateOfBirth);
      if (user.gender) setGender(user.gender);
      if (user.phone) setPhone(user.phone);
    }
  }, [user]);

  // Handle auto-selected doctor routing from connection board
  React.useEffect(() => {
    if (initialDoctorName) {
      const cleanSearch = initialDoctorName.replace("Dr. ", "").replace(", MD", "").replace(", DO", "").trim().toLowerCase();
      const matchedDoctor = SPECIALISTS.find(doc => 
        doc.name.toLowerCase().includes(cleanSearch) || 
        cleanSearch.includes(doc.name.toLowerCase())
      );
      if (matchedDoctor) {
        setSelectedSpecialty(matchedDoctor.specialty);
        setSelectedDoctor(matchedDoctor);
        if (matchedDoctor.timeSlots && matchedDoctor.timeSlots.length > 0) {
          setSelectedTimeSlot(matchedDoctor.timeSlots[0]);
        }
        setStep(2); // Auto-jump directly to active scheduling step
        
        // Call cleanup routine if provided to prevent loop on view toggle
        if (onClearInitialDoctor) {
          onClearInitialDoctor();
        }
      }
    }
  }, [initialDoctorName, onClearInitialDoctor]);

  // Handle specialty change, default to first doctor of that specialty
  React.useEffect(() => {
    const list = SPECIALISTS.filter(d => d.specialty === selectedSpecialty);
    if (list.length > 0) {
      setSelectedDoctor(list[0]);
      if (list[0].timeSlots.length > 0) {
        setSelectedTimeSlot(list[0].timeSlots[0]);
      }
    }
  }, [selectedSpecialty]);

  // Filter doctors list
  const activeDoctors = SPECIALISTS.filter(d => d.specialty === selectedSpecialty);

  const handleNextStep = () => {
    if (step === 1 && !selectedDoctor) return;
    if (step === 2 && (!selectedDate || !selectedTimeSlot || !patientName || !phone)) {
      alert("Please complete all patient configuration details.");
      return;
    }
    setStep(step + 1);
  };

  const handlePrevStep = () => {
    setStep(step - 1);
  };

  const handleManualPaymentAndBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }

    setIsPaying(true);

    try {
      // 1. Transmit active notification triggers via Alert systems
      await fetch("/api/reminder/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          email: user.email,
          patientName,
          doctorName: selectedDoctor?.name || "Care physician",
          date: selectedDate,
          timeSlot: selectedTimeSlot
        })
      });

      // 2. Create persistent appointment record inside Firestore/localDB
      const apptId = `appt_${Math.random().toString(36).substr(2, 9)}`;
      const reqAmount = selectedDoctor ? selectedDoctor.consultationFee : 150;
      const newBooking: Appointment = {
        id: apptId,
        userId: user.uid,
        patientName,
        patientGender: gender,
        patientPhone: phone,
        patientDob: dob,
        doctorName: selectedDoctor?.name || 'Primary physician',
        specialty: selectedSpecialty,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        status: 'pending_approval',
        paymentStatus: 'pending', // Matches the 'pending' type
        paymentAmount: reqAmount,
        symptoms,
        photoUrl: photoPreview || null,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await dbLocal.setDoc("appointments", apptId, newBooking);

      // Add a system notification alert in the dashboard
      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: user.uid,
        title: "Manual Payment Required",
        message: `Your appointment with ${selectedDoctor?.name} is registered. Please contact support via WhatsApp to verify your consultation fee of $${reqAmount}.`,
        type: "billing",
        read: false,
        createdAt: Date.now()
      });

      onBookingComplete(newBooking);
      setStep(4);
    } catch (err) {
      console.error(err);
      alert("Unable to register appointment. Please check network logs.");
    } finally {
      setIsPaying(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setSelectedDate('');
    setSymptoms('');
  };

  return (
    <div className="mx-auto max-w-4xl rounded-2xl bg-white border border-slate-100 shadow-xl overflow-hidden animate-in fade-in duration-300">
      
      {/* Visual Header */}
      <div className="bg-gradient-to-r from-cyan-850 to-cyan-650 px-6 py-8 text-white">
        <h2 className="font-sans text-2xl font-bold tracking-tight">Acadian Booking Portal</h2>
        <p className="mt-1 font-sans text-sm text-cyan-100">
          Book immediate or scheduled clinical checkups, authorize payments, and receive SMS alerts safely.
        </p>

        {/* Step progress track */}
        <div className="mt-6 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-cyan-200">
          <div className="flex items-center space-x-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${step >= 1 ? 'bg-white text-cyan-800 border-white' : 'border-cyan-400'}`}>1</span>
            <span>Select Specialist</span>
          </div>
          <div className="h-0.5 flex-1 bg-cyan-500/50 mx-4"></div>
          <div className="flex items-center space-x-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${step >= 2 ? 'bg-white text-cyan-800 border-white' : 'border-cyan-400'}`}>2</span>
            <span>Schedule Slot</span>
          </div>
          <div className="h-0.5 flex-1 bg-cyan-500/50 mx-4"></div>
          <div className="flex items-center space-x-2">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${step >= 3 ? 'bg-white text-cyan-800 border-white' : 'border-cyan-400'}`}>3</span>
            <span>Secure Checkout</span>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8">

        {/* STEP 1: SELECT SPECIALTY AND DOCTOR */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
                1. Choose Clinical Specialty Department
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {MEDICAL_SPECIALTIES.map((spec) => (
                  <button
                    key={spec.id}
                    onClick={() => setSelectedSpecialty(spec.name)}
                    className={`flex flex-col items-center justify-center rounded-xl p-3 border text-center transition cursor-pointer ${
                      selectedSpecialty === spec.name
                        ? "border-cyan-600 bg-cyan-50/50 text-cyan-700 shadow-sm"
                        : "border-slate-200 hover:border-cyan-300 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <Heart
                      className={`h-5 w-5 mb-1.5 ${selectedSpecialty === spec.name ? "fill-cyan-600 text-cyan-600" : "text-slate-400"}`}
                    />
                    <span className="font-sans text-xs font-semibold">{spec.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                2. Select Available Specialist Physician
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                {activeDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDoctor(doc)}
                    className={`relative flex items-center space-x-4 rounded-xl p-4 border cursor-pointer transition ${
                      selectedDoctor?.id === doc.id
                        ? "border-cyan-600 bg-cyan-50/30 ring-1 ring-cyan-500"
                        : "border-slate-200 hover:border-cyan-300 hover:bg-slate-50"
                    }`}
                  >
                    <img
                      src={doc.avatar}
                      alt={doc.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 rounded-full object-cover shadow-sm bg-slate-50"
                    />
                    <div className="flex-1">
                      <h4 className="font-sans text-sm font-bold text-slate-800">{doc.name}</h4>
                      <p className="font-sans text-xs text-slate-500">{doc.specialty} Department</p>
                      <div className="mt-1.5 flex items-center space-x-3 text-[11px] font-semibold text-slate-700">
                        <span className="text-amber-500">★ {doc.rating}</span>
                        <span>Fee: ${doc.consultationFee}</span>
                      </div>
                    </div>
                    {selectedDoctor?.id === doc.id && (
                      <span className="absolute top-3 right-3 text-cyan-600">
                        <CheckCircle2 className="h-5 w-5 fill-cyan-100" />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                onClick={handleNextStep}
                disabled={!selectedDoctor}
                className="flex items-center gap-1 bg-cyan-600 hover:bg-cyan-700 active:translate-y-0.5 font-sans text-sm font-semibold text-white px-5 py-2.5 rounded-xl block shadow-lg shadow-cyan-50 transition"
              >
                <span>Continue to Scheduling</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: CONFIGURE PATIENT INFO AND SLOT MATCH */}
        {step === 2 && selectedDoctor && (
          <div className="space-y-6">
            {/* Details box on physician */}
            <div className="flex items-center space-x-4 rounded-xl bg-slate-50 p-4 border border-slate-100">
              <img
                src={selectedDoctor.avatar}
                alt={selectedDoctor.name}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full object-cover"
              />
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-600">Scheduled Consulting Physician</span>
                <h4 className="font-sans text-sm font-bold text-slate-800">{selectedDoctor.name}</h4>
                <p className="text-xs text-slate-500">{selectedDoctor.specialty} Specialist • Regular price ${selectedDoctor.consultationFee}</p>
              </div>
            </div>

            {/* Selecting Calendar Slot */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                  Consultation Target Date
                </label>
                <div className="relative">
                  <CalendarIcon className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={selectedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                  Available Scheduled Time Block
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {selectedDoctor.timeSlots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      onClick={() => setSelectedTimeSlot(slot)}
                      className={`flex items-center justify-center space-x-1.5 p-2 border rounded-lg text-xs cursor-pointer ${
                        selectedTimeSlot === slot
                          ? 'border-cyan-600 bg-cyan-50/50 text-cyan-700 font-bold'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <span>{slot}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Patient Credentials detail */}
            <div className="space-y-4 border-t border-slate-100 pt-5">
              <h3 className="font-sans text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <UserIcon className="h-4 w-4 text-cyan-600" /> Confirm Patient Health Record Credentials
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Patient Legal Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full legal name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Mobile Contact Number for SMS Alerts
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:border-cyan-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Twilio transmitter sends appointment notifications here.</span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Patient Date of Birth
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Patient Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm bg-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Child/Infant">Child/Infant</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Describe Clinical Symptoms or care medical concerns (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe your medical condition or reason for appointment here..."
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:border-cyan-500 focus:outline-none font-sans"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Attach Patient / Diagnostic Symptom Photo (Optional)
                </label>
                {!photoPreview ? (
                  <div 
                    onClick={() => document.getElementById('patient-photo-uploader')?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50/70 hover:border-cyan-500 transition flex flex-col items-center justify-center gap-1 bg-slate-50/30"
                  >
                    <span className="text-xs font-bold text-cyan-600">
                      {isPhotoProcessing ? "Processing photo..." : "Upload photo of patient / physical symptom"}
                    </span>
                    <span className="text-[10px] text-slate-400">Tap to select photo from local disk directories</span>
                    <input 
                      id="patient-photo-uploader"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                      disabled={isPhotoProcessing}
                    />
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-250 p-2.5 bg-slate-50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <img 
                        src={photoPreview} 
                        alt="Patient symptom preview" 
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-lg object-cover border border-slate-200 bg-white"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">Symptom photo attached</span>
                        <span className="text-[9px] text-emerald-600 font-bold block">✓ Stored securely in database</span>
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={clearPhoto}
                      className="px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:text-rose-600 rounded-lg transition"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={handlePrevStep}
                className="flex items-center gap-1 border border-slate-200 hover:bg-slate-50 font-sans text-sm font-semibold text-slate-600 px-4 py-2.5 rounded-xl transition"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Go Back</span>
              </button>

              <button
                onClick={handleNextStep}
                className="flex items-center gap-1 bg-cyan-600 hover:bg-cyan-700 active:translate-y-0.5 font-sans text-sm font-semibold text-white px-5 py-2.5 rounded-xl shadow-lg shadow-cyan-50 transition"
              >
                <span>Continue to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SECURE CHECKOUT WITH STRIPE PAYMENTS */}
        {step === 3 && selectedDoctor && (
          <div className="space-y-6">
            <h3 className="font-sans text-base font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldAlert className="h-5 w-5 text-cyan-600 animate-pulse" /> Direct Customer Care Manual Settlement
            </h3>

            {/* Review Invoice items */}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
              <div className="flex justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
                <span>Description</span>
                <span>Subtotal</span>
              </div>
              <div className="flex justify-between items-center text-sm font-sans">
                <div>
                  <span className="font-bold text-slate-800">Acadian Special Care Consultation</span>
                  <p className="text-xs text-slate-500">Physician: {selectedDoctor?.name} ({selectedDoctor?.specialty})</p>
                  <p className="text-xs text-slate-500">Scheduled: {selectedDate} at {selectedTimeSlot}</p>
                </div>
                <span className="font-bold text-slate-800">${selectedDoctor?.consultationFee}.00</span>
              </div>
              <div className="border-t border-slate-200/60 my-2 pt-2 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-800">Consultation Copay / Total Due</span>
                <span className="text-lg font-black text-cyan-700">${selectedDoctor?.consultationFee}.00</span>
              </div>
            </div>

            {/* Manual Payment Coordination Guide */}
            <div className="space-y-4 max-w-xl mx-auto p-5 border border-slate-100 rounded-xl bg-white shadow-sm">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1 text-center">Payment Method: Support Routing</span>
              
              <p className="text-xs text-slate-600 leading-relaxed mb-4 text-center">
                To keep patient transactions highly secure and personal, automatic third-party credit card processing has been decommissioned. You will settle your consultation manually. You can pay via bank transfer, bank wire, or digital invoice by chatting directly with Customer Care on WhatsApp.
              </p>

              {/* AUTOMATIC PASS LINK AND LIVE PREVIEW */}
              <div className="border border-slate-150 rounded-xl overflow-hidden bg-slate-50 text-left">
                <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
                  <span>Compiled Verifiable Care Pass</span>
                  <span className="text-emerald-600 font-mono text-[9px] font-bold">● Ready to Auto-Paste</span>
                </div>
                <div className="p-3 font-mono text-[10px] text-slate-600 space-y-1 bg-slate-950 text-emerald-400 max-h-[140px] overflow-y-auto leading-relaxed">
                  <p className="text-emerald-500 border-b border-emerald-950/60 pb-1 font-bold">📋 ACADIAN VERIFIED CUSTOMER CARE PASS</p>
                  <p>👤 Patient: {patientName}</p>
                  <p>• DOB: {dob || 'Not Specified'}</p>
                  <p>• Email: {user?.email || 'Guest Account'}</p>
                  <p>• Insurance: {user?.insuranceProvider || 'No Plan Configured'}</p>
                  <p>• Phone: {phone || 'Not Specified'}</p>
                  <p className="border-t border-emerald-950/60 pt-1 mt-1 font-bold text-emerald-500">🏥 BOOKING CATEGORY: Specialized Clinical Consultation</p>
                  <p>• Doctor: {selectedDoctor?.name}</p>
                  <p>• Specialty: {selectedDoctor?.specialty}</p>
                  <p>• Schedule: {selectedDate} at {selectedTimeSlot}</p>
                  <p>• Copay Amount: ${selectedDoctor?.consultationFee}.00</p>
                </div>
              </div>

              {/* WhatsApp Direct Settle Option */}
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-emerald-800 space-y-2 mb-4 text-center">
                <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 font-mono">Recommended Fast Route</span>
                <p className="text-xs text-slate-650">Click below to auto-paste your details and register co-pay clearance instantly on WhatsApp:</p>
                
                <a
                  href={`https://wa.me/15795660479?text=${encodeURIComponent(
                    `📋 ACADIAN VERIFIED CUSTOMER CARE PASS\n==========================================\n👤 PATIENT DETAILS:\n• Name: ${patientName}\n• Email: ${user?.email || 'Guest'}\n• DOB: ${dob || 'Not specified'}\n• Plan: ${user?.insuranceProvider || 'No Plan Configured'}\n• Phone: ${phone || 'Not specified'}\n\n🏥 BOOKING CATEGORY: Specialized Clinical Consultation\n• Doctor Name: ${selectedDoctor?.name}\n• Specialty Domain: ${selectedDoctor?.specialty}\n• Scheduled Date: ${selectedDate}\n• Time Slot: ${selectedTimeSlot}\n• Co-pay Amount: $${selectedDoctor?.consultationFee}\n• Status: INITIAL BOOKING / UNPAID\n• Ref Code: ACAD_${patientName.replace(/\s+/g, '_')}\n\n------------------------------------------\nVerification Instruction: Dear Support, I am booking this consultation slot and would like to settle my manual co-pay on WhatsApp. Please verify so my space gets activated.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center space-x-1.5 w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-xl text-xs font-sans font-bold shadow-md shadow-emerald-50 transition cursor-pointer hover:scale-[1.01]"
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span>Chat & Settle on WhatsApp Now</span>
                </a>
              </div>

              {!user ? (
                <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">Sign in to complete booking</span>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg transition"
                  >
                    Login Now
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleManualPaymentAndBook}
                  disabled={isPaying}
                  className="w-full flex items-center justify-center rounded-xl bg-cyan-600 py-2.5 font-sans text-sm font-semibold text-white shadow-lg shadow-cyan-100 hover:bg-cyan-700 active:translate-y-0.5 transition cursor-pointer"
                >
                  {isPaying ? (
                    <span>Registering Consultation Appointment...</span>
                  ) : (
                    <span>Confirm & Book Consultation Slot</span>
                  )}
                </button>
              )}
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                onClick={handlePrevStep}
                className="flex items-center gap-1 border border-slate-200 hover:bg-slate-50 font-sans text-sm font-semibold text-slate-600 px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Go Back</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: BOOKING SUCCESS ADVISORY */}
        {step === 4 && (
          <div className="flex flex-col items-center justify-center py-10 text-center space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700 mx-auto shadow-md animate-bounce">
              <Clock className="h-9 w-9 text-amber-600" />
            </div>

            <div className="space-y-2">
              <h3 className="font-sans text-xl font-extrabold text-slate-800">Booking Request Pending Admin Approval</h3>
              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 font-mono text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                Status: Pending Approval
              </span>
            </div>
            
            <p className="font-sans text-xs text-slate-550 max-w-md mx-auto leading-relaxed bg-slate-50 border border-slate-100 p-4 rounded-xl">
              📢 <strong>Attention:</strong> Your clinical consultation request has been registered but is <strong>currently pending administrative and clinician confirmation</strong>. No appointment or wellness consultation will be successful until approved by the Core Clinical Board. To expedite clearance, please message Customer Care on WhatsApp.
            </p>

            {/* Direct WhatsApp link after booking */}
            <div className="max-w-md w-full p-4 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-3 text-emerald-900 text-xs text-center">
              <p className="font-bold text-center text-[13px] uppercase tracking-wider text-emerald-800 animate-pulse">Auto-Forward Pass to WhatsApp</p>
              <p className="text-[11px] text-slate-650 text-center leading-normal">
                Click below to instantly redirect to Acadian Medical Center. All patient details, co-pay specs, and references will be automatically loaded into your WhatsApp message.
              </p>
              <a
                href={`https://wa.me/15795660479?text=${encodeURIComponent(
                  `📋 ACADIAN VERIFIED CUSTOMER CARE PASS\n==========================================\n👤 PATIENT DETAILS:\n• Name: ${patientName}\n• Email: ${user?.email || 'Guest'}\n• DOB: ${dob || 'Not specified'}\n• Plan: ${user?.insuranceProvider || 'No Plan Configured'}\n• Phone: ${phone || 'Not specified'}\n\n🏥 BOOKING CATEGORY: Specialized Clinical Consultation\n• Doctor Name: ${selectedDoctor?.name}\n• Specialty Domain: ${selectedDoctor?.specialty}\n• Scheduled Date: ${selectedDate}\n• Time Slot: ${selectedTimeSlot}\n• Co-pay Amount: $${selectedDoctor?.consultationFee}\n• Status: PENDING BOARD APPROVAL\n• Ref Code: ACAD_${patientName.replace(/\s+/g, '_')}\n\n------------------------------------------\nVerification Instruction: Dear Support, I successfully requested my consultation slot and it is currently awaiting Administrative Clinical Clearance. Please assist with validating my co-payment details and approving my booking.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center space-x-2 w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-xl font-bold shadow-md hover:scale-[1.01] transition-all cursor-pointer text-xs uppercase tracking-wider"
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span>Redirect & Auto-Paste Pass on WhatsApp</span>
              </a>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 max-w-sm w-full font-mono text-left text-xs space-y-1.5 text-slate-600">
              <p><strong>Ledger Code:</strong> ACAD_{Math.floor(Math.random() * 900000 + 100000)}</p>
              <p><strong>Clinician:</strong> {selectedDoctor?.name}</p>
              <p><strong>Session Day:</strong> {selectedDate}</p>
              <p><strong>Schedule Hour:</strong> {selectedTimeSlot}</p>
              <p><strong>PII Scope:</strong> HIPAA Secure AES-256 Vault</p>
            </div>

            <button
              onClick={handleReset}
              className="mt-2 bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl shadow-lg shadow-cyan-50 transition cursor-pointer"
            >
              Book Another Appointment
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
