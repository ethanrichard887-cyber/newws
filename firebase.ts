import React from 'react';
import { Activity, ShieldAlert, Calendar, User as UserIcon, Heart, FileText, Bell, CheckCircle2, ChevronRight, Check, Save, Video, CreditCard, DollarSign, AlertCircle, X, Lock, Sparkles, MessageSquare, Send, BookOpen, Clock, Pill, Plus, Trash2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { PatientUser, Appointment, PatientNotification } from '../types';
import { dbLocal } from '../firebase';
import { SPECIALISTS, MEDICAL_SPECIALTIES } from '../doctorsData';
import TelehealthWaitingRoom from './TelehealthWaitingRoom';

const vitalsHistoryData = [
  { date: 'Jun 05', heartRate: 72, systolic: 115, diastolic: 74, spo2: 98, weight: 168.0, label: 'Routine assessment check' },
  { date: 'Jun 06', heartRate: 74, systolic: 116, diastolic: 75, spo2: 98, weight: 167.6, label: 'Post-walk telemetry assessment' },
  { date: 'Jun 07', heartRate: 78, systolic: 122, diastolic: 80, spo2: 97, weight: 167.5, label: 'Afternoon light exercise checkup' },
  { date: 'Jun 08', heartRate: 75, systolic: 118, diastolic: 76, spo2: 99, weight: 167.2, label: 'Resting baseline diagnostics' },
  { date: 'Jun 09', heartRate: 73, systolic: 117, diastolic: 75, spo2: 99, weight: 167.0, label: 'Standard daily clinic checkup' },
  { date: 'Jun 10', heartRate: 71, systolic: 118, diastolic: 76, spo2: 98, weight: 166.8, label: 'Resting baseline diagnostics' },
  { date: 'Jun 11', heartRate: 74, systolic: 118, diastolic: 76, spo2: 99, weight: 166.7, label: 'Today (Secure Verification)' },
];

const CustomChartTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl p-3.5 shadow-xl font-sans text-xs space-y-1.5 min-w-[200px]">
        <p className="font-bold text-slate-300 border-b border-slate-800/80 pb-1 mb-1">Telemetry: {label}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => {
            let unit = 'BPM';
            if (entry.name.includes('Pressure')) unit = 'mmHg';
            if (entry.name.includes('Oxygen')) unit = '%';
            return (
              <div key={index} className="flex items-center justify-between gap-4" style={{ color: entry.stroke || '#22d3ee' }}>
                <span className="font-medium text-slate-400">{entry.name}:</span>
                <span className="font-mono font-bold text-right">{entry.value} {unit}</span>
              </div>
            );
          })}
        </div>
        {payload[0]?.payload?.label && (
          <p className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-800/40 mt-1">
            Status: {payload[0].payload.label}
          </p>
        )}
      </div>
    );
  }
  return null;
};

interface PatientDashboardProps {
  user: PatientUser;
  appointments: Appointment[];
  notifications: PatientNotification[];
  onUpdateProfile: (updated: PatientUser) => void;
  onRefreshData: () => void;
}

export default function PatientDashboard({
  user,
  appointments,
  notifications,
  onUpdateProfile,
  onRefreshData
}: PatientDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<'overview' | 'appointments' | 'profile' | 'alerts' | 'guides' | 'medications'>('overview');
  const [activeTelehealthAppt, setActiveTelehealthAppt] = React.useState<Appointment | null>(null);
  const [chartMetric, setChartMetric] = React.useState<'combined' | 'heartRate' | 'bloodPressure' | 'spo2'>('combined');

  // Medication Management States
  const [medications, setMedications] = React.useState<any[]>([]);
  const [loadingMedications, setLoadingMedications] = React.useState(true);
  const [medName, setMedName] = React.useState('');
  const [medDosage, setMedDosage] = React.useState('');
  const [medFrequency, setMedFrequency] = React.useState('Once daily');
  const [medTimeOfDay, setMedTimeOfDay] = React.useState('Morning');
  const [medInstructions, setMedInstructions] = React.useState('');
  const [medReminderEnabled, setMedReminderEnabled] = React.useState(true);
  const [medReminderTime, setMedReminderTime] = React.useState('08:00 AM');
  const [medStartDate, setMedStartDate] = React.useState(new Date().toISOString().split('T')[0]);
  const [addingMed, setAddingMed] = React.useState(false);

  const loadMedications = async () => {
    try {
      setLoadingMedications(true);
      const res = await dbLocal.getCollectionDocs("medications", user.uid);
      let meds = res.docs.map(doc => doc.data() as any);
      
      // Filter out archived
      meds = meds.filter(m => !m.archived);

      if (meds.length === 0) {
        // Seed default medications so user starts with delightful realistic interactive data!
        const defaultMeds = [
          {
            id: 'med_lisinopril',
            userId: user.uid,
            name: 'Lisinopril (Zestril)',
            dosage: '10 mg',
            frequency: 'Once daily',
            timeOfDay: 'Morning',
            instructions: 'Take in the morning with or without food. Prevents blood pressure elevations.',
            reminderEnabled: true,
            reminderTime: '08:00 AM',
            startDate: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
            history: [
              { date: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split('T')[0], taken: true, takenAt: '08:05 AM' },
              { date: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0], taken: true, takenAt: '08:12 AM' }
            ],
            createdAt: Date.now() - 7 * 24 * 3600 * 1000
          },
          {
            id: 'med_atorvastatin',
            userId: user.uid,
            name: 'Atorvastatin (Lipitor)',
            dosage: '20 mg',
            frequency: 'Once daily',
            timeOfDay: 'Evening',
            instructions: 'Take before bedtime to manage cholesterol levels.',
            reminderEnabled: true,
            reminderTime: '09:00 PM',
            startDate: new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
            history: [
              { date: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString().split('T')[0], taken: true, takenAt: '09:02 PM' },
              { date: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString().split('T')[0], taken: false }
            ],
            createdAt: Date.now() - 6 * 24 * 3600 * 1000
          }
        ];
        
        // Write to DB for persistence
        for (const m of defaultMeds) {
          await dbLocal.setDoc("medications", m.id, m);
        }
        meds = defaultMeds;
      }
      
      // Sort by createdAt desc
      meds.sort((a, b) => b.createdAt - a.createdAt);
      setMedications(meds);
    } catch (err) {
      console.error("Error loading medications:", err);
    } finally {
      setLoadingMedications(false);
    }
  };

  React.useEffect(() => {
    loadMedications();
  }, [user.uid]);

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName || !medDosage) return;
    
    const newMed = {
      id: `med_${Math.random().toString(36).substr(2, 9)}`,
      userId: user.uid,
      name: medName,
      dosage: medDosage,
      frequency: medFrequency,
      timeOfDay: medTimeOfDay,
      instructions: medInstructions,
      reminderEnabled: medReminderEnabled,
      reminderTime: medReminderTime,
      startDate: medStartDate,
      history: [],
      createdAt: Date.now()
    };
    
    try {
      await dbLocal.setDoc("medications", newMed.id, newMed);
      setMedications(prev => [newMed, ...prev]);
      
      // Reset form states
      setMedName('');
      setMedDosage('');
      setMedFrequency('Once daily');
      setMedTimeOfDay('Morning');
      setMedInstructions('');
      setMedReminderEnabled(true);
      setMedReminderTime('08:00 AM');
      setMedStartDate(new Date().toISOString().split('T')[0]);
      setAddingMed(false);
    } catch (err) {
      console.error("Error adding medication:", err);
    }
  };

  const handleToggleDose = async (medId: string, dateStr: string) => {
    const medIdx = medications.findIndex(m => m.id === medId);
    if (medIdx === -1) return;
    
    const med = medications[medIdx];
    const existingHistoryIdx = med.history.findIndex((h: any) => h.date === dateStr);
    
    let updatedHistory = [...med.history];
    if (existingHistoryIdx > -1) {
      const currentStatus = updatedHistory[existingHistoryIdx].taken;
      if (currentStatus) {
        // Clear history entry
        updatedHistory.splice(existingHistoryIdx, 1);
      } else {
        // Toggle taken
        updatedHistory[existingHistoryIdx] = {
          date: dateStr,
          taken: true,
          takenAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
      }
    } else {
      updatedHistory.push({
        date: dateStr,
        taken: true,
        takenAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    }
    
    const updatedMed = {
      ...med,
      history: updatedHistory
    };
    
    const updatedMeds = [...medications];
    updatedMeds[medIdx] = updatedMed;
    setMedications(updatedMeds);
    
    try {
      await dbLocal.setDoc("medications", medId, updatedMed);
    } catch (err) {
      console.error("Error updating medication intake:", err);
      loadMedications();
    }
  };

  const handleDeleteMedication = async (medId: string) => {
    if (!window.confirm("Are you sure you want to discontinue this medication?")) return;
    
    const medIdx = medications.findIndex(m => m.id === medId);
    if (medIdx === -1) return;
    
    const updatedMed = {
      ...medications[medIdx],
      archived: true
    };
    
    // Optimistic filter
    setMedications(prev => prev.filter(m => m.id !== medId));
    
    try {
      await dbLocal.setDoc("medications", medId, updatedMed);
    } catch (err) {
      console.error("Error archiving medication:", err);
      loadMedications();
    }
  };

  // Premium health advisory guides states
  const [guides, setGuides] = React.useState<any[]>([]);
  const [loadingGuides, setLoadingGuides] = React.useState(false);
  const [creatingGuide, setCreatingGuide] = React.useState(false);

  // Form states for requesting a customized clinical guide
  const [guideDoctor, setGuideDoctor] = React.useState<string>('');
  const [guideTier, setGuideTier] = React.useState<string>('Elite Prevention & Lifestyle Plan');
  const [guidePrice, setGuidePrice] = React.useState<number>(350);
  const [guideSickness, setGuideSickness] = React.useState('');
  const [guideNutrition, setGuideNutrition] = React.useState('');
  const [guideLifestyle, setGuideLifestyle] = React.useState('');
  const [guideHospital, setGuideHospital] = React.useState('');
  const [selectedGuide, setSelectedGuide] = React.useState<any | null>(null);

  // Customer Care Forwarder Modal States
  const [showForwardModal, setShowForwardModal] = React.useState(false);
  const [forwardCategory, setForwardCategory] = React.useState<'appointment' | 'guide' | 'general'>('appointment');
  const [selectedForwardItemId, setSelectedForwardItemId] = React.useState<string>('');
  const [copiedMessage, setCopiedMessage] = React.useState(false);

  // Auto-sync selected item when forwardCategory shifts
  React.useEffect(() => {
    if (forwardCategory === 'appointment') {
      if (appointments && appointments.length > 0) {
        setSelectedForwardItemId(appointments[0].id);
      } else {
        setSelectedForwardItemId('');
      }
    } else if (forwardCategory === 'guide') {
      if (guides && guides.length > 0) {
        setSelectedForwardItemId(guides[0].id);
      } else {
        setSelectedForwardItemId('');
      }
    } else {
      setSelectedForwardItemId('');
    }
  }, [forwardCategory, appointments, guides]);

  // Auto set fallback values
  React.useEffect(() => {
    if (SPECIALISTS && SPECIALISTS.length > 0) {
      setGuideDoctor(SPECIALISTS[0].name);
    }
  }, []);

  const handleTierChange = (tier: string) => {
    setGuideTier(tier);
    if (tier === 'Basic Disease & Prevention Guide') {
      setGuidePrice(150);
    } else if (tier === 'Elite Prevention & Lifestyle Plan') {
      setGuidePrice(350);
    } else {
      setGuidePrice(850); // Premium Liaison Service
    }
  };

  const fetchGuides = React.useCallback(async () => {
    if (!user) return;
    setLoadingGuides(true);
    try {
      const response = await fetch(`/api/guides?userId=${user.uid}`);
      const data = await response.json();
      setGuides(data);
    } catch (err) {
      console.error("Error loading guides: ", err);
    } finally {
      setLoadingGuides(false);
    }
  }, [user]);

  React.useEffect(() => {
    fetchGuides();
  }, [fetchGuides]);

  const handleCreateGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreatingGuide(true);
    try {
      const activeDoc = SPECIALISTS.find(d => d.name === guideDoctor) || SPECIALISTS[0];
      const response = await fetch("/api/guides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          patientName: user.displayName || "Patient User",
          doctorName: activeDoc.name,
          specialty: activeDoc.specialty,
          price: guidePrice,
          tierName: guideTier,
          sicknessConcern: guideSickness,
          nutritionFocus: guideNutrition,
          lifestyleConcern: guideLifestyle,
          hospitalConcern: guideHospital
        })
      });

      if (response.ok) {
        const fresh = await response.json();
        setGuideSickness('');
        setGuideNutrition('');
        setGuideLifestyle('');
        setGuideHospital('');

        // Notify patient in real-time
        const notifId = 'notif_guide_' + Math.random().toString(36).substr(2, 9);
        await dbLocal.setDoc("notifications", notifId, {
          id: notifId,
          userId: user.uid,
          title: "Advisory Dossier Generated",
          message: `Your premium diagnostic guide with ${activeDoc.name} is drafted. Connect via WhatsApp to activate access.`,
          type: "billing",
          read: false,
          createdAt: Date.now()
        });

        await fetchGuides();
        setSelectedGuide(fresh);
      } else {
        alert("Unable to generate the tailored guideline. Please try again.");
      }
    } catch (err) {
      console.error("Advisory creation failure:", err);
      alert("Error handshaking with guides generation server.");
    } finally {
      setCreatingGuide(false);
    }
  };

  // profile edit form
  const [displayName, setDisplayName] = React.useState(user.displayName || '');
  const [phone, setPhone] = React.useState(user.phone || '');
  const [dob, setDob] = React.useState(user.dateOfBirth || '');
  const [gender, setGender] = React.useState(user.gender || 'Prefer not to say');
  const [insurance, setInsurance] = React.useState(user.insuranceProvider || 'No Insurance Specified');
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  const generateForwardPayload = () => {
    const header = `📋 ACADIAN VERIFIED CUSTOMER CARE PASS\n==========================================\n`;
    const patientInfo = `👤 PATIENT DETAILS:\n• Name: ${user.displayName || 'Participant'}\n• Registered Email: ${user.email}\n• DOB: ${dob || 'Not specified'}\n• Insurance Plan: ${insurance || 'No Plan Configured'}\n• Phone: ${phone || 'Not specified'}\n\n`;
    
    if (forwardCategory === 'appointment') {
      const appt = appointments.find(a => a.id === selectedForwardItemId);
      if (appt) {
        return `${header}${patientInfo}🏥 BOOKING CATEGORY: Specialized Clinical Consultation\n• Doctor Name: ${appt.doctorName}\n• Specialty Domain: ${appt.specialty}\n• Scheduled Date: ${appt.date}\n• Time Slot: ${appt.timeSlot}\n• Reference ID: ${appt.id}\n• Co-pay Amount: $${appt.paymentAmount}\n• Payment Verification state: ${appt.paymentStatus === 'paid' ? 'SUCCESSFULLY SETTLED' : appt.paymentStatus === 'verified' ? 'VERIFIED PENDING CLEARANCE' : appt.paymentStatus === 'pending_whatsapp' ? 'PENDING PROOF VALIDATION' : 'UNPAID / WAITING TRANSACTION'}\n\n------------------------------------------\nVerification Instruction: Dear Support, please review my medical booking and verify my scheduling clearance for the listed consultation slot.`;
      }
      return `${header}${patientInfo}🏥 BOOKING CATEGORY: Specialized Clinical Consultation\n• Details: No individual consultation slot selected.\n\n------------------------------------------\nInstruction: Dear support, please verify my active folder schedules and configure a new clinical booking session.`;
    } else if (forwardCategory === 'guide') {
      const guide = guides.find(g => g.id === selectedForwardItemId);
      if (guide) {
        return `${header}${patientInfo}📚 BOOKING CATEGORY: Personal Care & Advisory Guide\n• Category Tier: ${guide.tierName}\n• Doctor formulation by: ${guide.doctorName}\n• Specialty Area: ${guide.specialty}\n• Sickness Profile: "${guide.sicknessConcern || 'Routine wellness review'}"\n• Guide reference: ${guide.id}\n• Advisory Cost: $${guide.price}\n• Payment Status: ${guide.paymentStatus === 'paid' ? 'FULLY PAID & FORMULATED' : guide.paymentStatus === 'verified' ? 'SETTLED & PENDING' : guide.paymentStatus === 'pending_whatsapp' ? 'PENDING MANUAL VERIFICATION' : 'UNPAID'}\n\n------------------------------------------\nVerification Instruction: Dear Support, please approve my custom guideline compilation and coordinate with the chief clinician to unlock the diagnostic dossier.`;
      }
      return `${header}${patientInfo}📚 BOOKING CATEGORY: Personal Care & Advisory Guide\n• Details: No individual advisory care plan selected.\n\n------------------------------------------\nInstruction: Dear support, please verify my active advisory requests and approve the custom guideline compilation with the clinician team.`;
    } else {
      return `${header}${patientInfo}❓ BOOKING CATEGORY: General Sickness Consultation / Inquiry\n• Details: General user assistance query\n\n------------------------------------------\nInstruction: Dear Acadian Medical Care, I would like to enquire about clinical bookings, consultant specialties, or custom care guides for my active patient file. Please reach out to me to coordinate a session.`;
    }
  };

  const handleCopyToClipboard = () => {
    const payload = generateForwardPayload();
    navigator.clipboard.writeText(payload);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 3000);
  };

  React.useEffect(() => {
    setDisplayName(user.displayName);
    setPhone(user.phone || '');
    setDob(user.dateOfBirth || '');
    setGender(user.gender || 'Prefer not to say');
    setInsurance(user.insuranceProvider || 'No Insurance Specified');
  }, [user]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(false);

    const updatedUser: PatientUser = {
      ...user,
      displayName,
      phone,
      dateOfBirth: dob,
      gender,
      insuranceProvider: insurance,
      updatedAt: Date.now()
    };

    // Save locally
    await dbLocal.setDoc("users", user.uid, updatedUser);
    onUpdateProfile(updatedUser);

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleCancelAppointment = async (apptId: string) => {
    const confirmation = window.confirm("Are you sure you want to cancel this care session? Relational guidelines enforce archival.");
    if (!confirmation) return;

    try {
      const targetAppt = appointments.find(a => a.id === apptId);
      if (targetAppt) {
        const collectionName = targetAppt.isVet ? "veterinary_appointments" : "appointments";
        const dbPayload = {
          ...targetAppt,
          status: 'cancelled' as any,
          updatedAt: Date.now()
        };
        // Remove helper helper field before saving
        delete (dbPayload as any).isVet;

        await dbLocal.setDoc(collectionName, apptId, dbPayload);
        
        // Add cancel notification
        const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
        await dbLocal.setDoc("notifications", alertId, {
          id: alertId,
          userId: user.uid,
          title: "Care Session Cancelled",
          message: `The medical appointment scheduled for ${targetAppt.date} was archived as cancelled as requested.`,
          type: "security",
          read: false,
          createdAt: Date.now()
        });

        onRefreshData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const parseTimeSlot = (timeSlotStr: string) => {
    // e.g. "10:30 AM" or "01:00 PM"
    const match = timeSlotStr.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
    if (!match) return { hours: 9, minutes: 0 };
    let hours = parseInt(match[1]);
    const minutes = parseInt(match[2]);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && hours < 12) {
      hours += 12;
    } else if (ampm === 'AM' && hours === 12) {
      hours = 0;
    }
    return { hours, minutes };
  };

  const formatDateToICS = (date: Date) => {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const h = String(date.getUTCHours()).padStart(2, '0');
    const min = String(date.getUTCMinutes()).padStart(2, '0');
    const s = String(date.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}T${h}${min}${s}Z`;
  };

  const downloadICS = (appt: Appointment) => {
    try {
      const [year, month, day] = appt.date.split('-').map(Number);
      const { hours, minutes } = parseTimeSlot(appt.timeSlot);
      
      const startDate = new Date(year, month - 1, day, hours, minutes);
      const endDate = new Date(startDate.getTime() + 45 * 60 * 1000); // 45 minute duration

      const dtStart = formatDateToICS(startDate);
      const dtEnd = formatDateToICS(endDate);
      const dtStamp = formatDateToICS(new Date());

      const summary = `Consultation with ${appt.doctorName} (${appt.specialty})`;
      const description = `Acadian Telehealth Consultation Session.\nDoctor: ${appt.doctorName}\nSpecialty: ${appt.specialty}\nReason: ${appt.symptoms || "Regular Medical Follow-up"}\nPayment Status: Paid`;
      const location = `Acadian Telehealth Portal (https://ai.studio/build)`;

      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Acadian Clinic//NONSGML Consultation Schedule//EN',
        'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `UID:${appt.id || Math.random().toString(36).substr(2, 9)}@acadianclinical.org`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
        `LOCATION:${location}`,
        'END:VEVENT',
        'END:VCALENDAR'
      ];

      const icsContent = icsLines.join('\r\n');
      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Acadian_Appointment_${appt.date}.ics`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to generate ICS file", error);
    }
  };



  return (
    <div className="grid gap-6 md:grid-cols-4 items-start max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Sidebar Navigation */}
      <div className="md:col-span-1 rounded-2xl bg-white border border-slate-100 p-4 space-y-2 shadow-sm">
        <div className="p-3 bg-cyan-50 rounded-xl mb-4 text-center">
          <div className="h-12 w-12 rounded-full bg-cyan-600 text-white flex items-center justify-center font-sans font-bold text-lg mx-auto shadow-sm">
            {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'P'}
          </div>
          <h3 className="font-sans text-sm font-bold text-slate-800 mt-2 truncate">{user.displayName}</h3>
          <p className="text-[10px] uppercase tracking-wider font-bold text-cyan-800 font-mono">Verified Card Folder</p>
        </div>

        <button
          onClick={() => setActiveTab('overview')}
          className={`w-full flex items-center space-x-2.5 p-2.5 rounded-xl text-left text-xs font-semibold font-sans transition ${
            activeTab === 'overview' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>Vitals & Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('appointments')}
          className={`w-full flex items-center space-x-2.5 p-2.5 rounded-xl text-left text-xs font-semibold font-sans transition ${
            activeTab === 'appointments' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Booked Appointments</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`w-full flex items-center space-x-2.5 p-2.5 rounded-xl text-left text-xs font-semibold font-sans transition ${
            activeTab === 'profile' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UserIcon className="h-4 w-4" />
          <span>Edit Medical Profile</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`relative w-full flex items-center space-x-2.5 p-2.5 rounded-xl text-left text-xs font-semibold font-sans transition ${
            activeTab === 'alerts' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Bell className="h-4 w-4" />
          <span>Alert Reminders</span>
          {notifications.filter(n => !n.read).length > 0 && (
            <span className="absolute right-3.5 bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              {notifications.filter(n => !n.read).length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('guides')}
          className={`w-full flex items-center space-x-2.5 p-2.5 rounded-xl text-left text-xs font-semibold font-sans transition ${
            activeTab === 'guides' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Personal Advisory Guides</span>
        </button>

        <button
          onClick={() => setActiveTab('medications')}
          className={`w-full flex items-center space-x-2.5 p-2.5 rounded-xl text-left text-xs font-semibold font-sans transition ${
            activeTab === 'medications' ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Pill className="h-4 w-4" />
          <span>Medication Tracker</span>
        </button>

        <div className="pt-2 border-t border-slate-100">
          <button
            onClick={() => setShowForwardModal(true)}
            className="w-full flex items-center space-x-2.5 p-2.5 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-100 rounded-xl text-left text-xs font-bold text-emerald-800 transition shadow-sm cursor-pointer"
          >
            <MessageSquare className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="truncate">Forward to Support</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse ml-auto shrink-0"></span>
          </button>
        </div>
      </div>

      {/* Main Content Pane */}
      <div className="md:col-span-3 rounded-2xl bg-white border border-slate-100 p-6 shadow-sm min-h-[400px]">

        {/* PENDING APPROVAL WARNING BANNER */}
        {(() => {
          const pendingAppts = appointments.filter(a => a.status === 'pending_approval');
          const pendingGds = guides.filter(g => g.status === 'pending_approval' || (g.paymentStatus !== 'paid' && g.status !== 'approved'));
          const totalPending = pendingAppts.length + pendingGds.length;
          if (totalPending === 0) return null;

          return (
            <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 md:p-5 mb-6 space-y-3 animate-in slide-in-from-top-3 duration-250 font-sans">
              <div className="flex items-center justify-between border-b border-amber-100 pb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  <span>Awaiting Administrative & Clinical Board Clearance ({totalPending})</span>
                </span>
                <span className="bg-amber-100/80 text-amber-900 border border-amber-250 font-mono text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider leading-none">
                  Pending Board Approval
                </span>
              </div>
              <p className="text-slate-650 text-xs leading-normal">
                💻 No clinical appointment or customized care advisory consultation is active or successful until verified and approved by the core Administrative Board. Feel free to click below to message your reference codes directly to Customer Care on WhatsApp to confirm manual co-payment.
              </p>
              <div className="flex flex-col gap-2.5">
                {pendingAppts.map(appt => (
                  <div key={appt.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white border border-amber-100 rounded-xl p-3 gap-2.5 shadow-sm text-xs">
                    <div>
                      <p className="font-semibold text-slate-850">Consultation with {appt.doctorName} ({appt.specialty})</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">Reference: {appt.id} • Slot: {appt.date} at {appt.timeSlot}</p>
                    </div>
                    <a
                      href={`https://wa.me/15795660479?text=${encodeURIComponent(
                        `Hi Acadian Medical Center Customer Care! I am booking a consultation and my request is pending administrative and clinician confirmation. Here are my details:\n- Patient: ${appt.patientName}\n- Doctor: ${appt.doctorName}\n- Date: ${appt.date}\n- Slot: ${appt.timeSlot}\n- Price: $${appt.paymentAmount || 150}\nPlease assist me with verifying my payment credentials and approving my booking.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-sm transition hover:scale-[1.01] cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                      Speed up approval on WhatsApp
                    </a>
                  </div>
                ))}
                {pendingGds.map(gd => (
                  <div key={gd.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white border border-amber-100 rounded-xl p-3 gap-2.5 shadow-sm text-xs">
                    <div>
                      <p className="font-semibold text-slate-850">Advisory Care Guide: {gd.sicknessConcern}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">Reference: {gd.id} • Specialty: {gd.specialty || 'General Wellness'}</p>
                    </div>
                    <a
                      href={`https://wa.me/15795660479?text=${encodeURIComponent(
                        `Hi Acadian Medical Center Customer Care! I am requesting a Care Advisory guide and my request is pending administrative confirmation. Here are my details:\n- Patient: ${gd.patientName}\n- Specialist: ${gd.doctorName}\n- Concern: ${gd.sicknessConcern}\n- Tier price: $${gd.price || 250}\nPlease assist me with verifying my payment credentials and approving my custom advisory guide.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-sm transition hover:scale-[1.01] cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                      Speed up approval on WhatsApp
                    </a>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* OVERVIEW PANEL */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <h2 className="font-sans text-lg font-bold text-slate-800 border-b border-slate-50 pb-2">Medical Overview Folder</h2>

            {/* Clinician stats dashboards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-rose-50 bg-rose-50/20 p-4 relative overflow-hidden">
                <Heart className="absolute -right-2 -bottom-2 h-16 w-16 fill-rose-100/50 text-rose-100/40" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-rose-500">Cardio Vitals</span>
                <p className="font-sans text-2xl font-black text-rose-900 mt-1">74 <span className="text-xs font-medium">BPM</span></p>
                <div className="mt-2 text-[10px] font-semibold text-cyan-600 bg-cyan-50 rounded px-1.5 py-0.5 w-max">★ Standard Rhythm</div>
              </div>

              <div className="rounded-xl border border-cyan-50 bg-cyan-50/20 p-4 relative overflow-hidden">
                <Activity className="absolute -right-2 -bottom-2 h-16 w-16 text-cyan-100/30" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-600">Blood Pressure</span>
                <p className="font-sans text-2xl font-black text-cyan-900 mt-1">118/76 <span className="text-xs font-medium">mmHg</span></p>
                <div className="mt-2 text-[10px] font-semibold text-cyan-600 bg-cyan-50 rounded px-1.5 py-0.5 w-max">✓ Highly Healthy</div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/30 p-4 relative overflow-hidden">
                <FileText className="absolute -right-2 -bottom-2 h-16 w-16 text-slate-100/40" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Patient Demographics</span>
                <p className="font-sans text-sm font-bold text-slate-800 mt-1.5 truncate">DOB: {user.dateOfBirth || "Click to add"}</p>
                <p className="font-sans text-xs text-slate-500">Insurance: {user.insuranceProvider || "Click to configure"}</p>
              </div>
            </div>

            {/* Customer Care Forwarder Banner (Interactive WhatsApp Forwarding Station) */}
            <div className="bg-gradient-to-br from-emerald-50/50 via-cyan-50/20 to-white border border-emerald-100/80 rounded-2xl p-5 md:p-6 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute right-0 top-0 translate-x-3 -translate-y-3 opacity-[0.06]">
                <Send className="h-32 w-32 text-emerald-800" />
              </div>
              
              <div className="flex items-center space-x-2">
                <span className="p-1.5 bg-emerald-600 text-white rounded-lg">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-emerald-850">Interactive WhatsApp Auto-Forwarding Desk</h3>
              </div>
              <p className="text-xs text-slate-650 font-sans max-w-2xl leading-relaxed">
                Expedite your clinical clearance! Select your booking category and registered checkup or advisory below. Our system will dynamically compile your profile info, manual payment specs, and ledger reference into a secure, verifiable Care Pass. Clicking below instantly copies and auto-pastes it to the Customer Care WhatsApp.
              </p>

              {/* Segmented Category Toggles */}
              <div className="grid grid-cols-3 gap-1 px-1 py-1 bg-slate-100 rounded-xl max-w-md">
                <button
                  type="button"
                  onClick={() => setForwardCategory('appointment')}
                  className={`py-2 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest rounded-lg transition-all cursor-pointer ${
                    forwardCategory === 'appointment'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Consultations
                </button>
                <button
                  type="button"
                  onClick={() => setForwardCategory('guide')}
                  className={`py-2 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest rounded-lg transition-all cursor-pointer ${
                    forwardCategory === 'guide'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Care Guides
                </button>
                <button
                  type="button"
                  onClick={() => setForwardCategory('general')}
                  className={`py-2 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest rounded-lg transition-all cursor-pointer ${
                    forwardCategory === 'general'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  General Help
                </button>
              </div>

              {/* Grid Layout containing Selectors and Live Preview */}
              <div className="grid md:grid-cols-2 gap-4">
                
                {/* Selectors Column */}
                <div className="space-y-3.5 flex flex-col justify-center">
                  {forwardCategory === 'appointment' && (
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-sans">
                        Select Consultation to Verify:
                      </label>
                      {appointments.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 font-sans">
                          No active appointments found. Schedule a checkup first.
                        </div>
                      ) : (
                        <select
                          value={selectedForwardItemId}
                          onChange={(e) => setSelectedForwardItemId(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-2.5 px-3 text-xs bg-white text-slate-700 font-semibold font-sans focus:outline-none focus:border-emerald-600 cursor-pointer"
                        >
                          {appointments.map((appt) => (
                            <option key={appt.id} value={appt.id}>
                              {appt.doctorName} ({appt.specialty}) — Paid: ${appt.paymentAmount || 150} ({appt.date})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {forwardCategory === 'guide' && (
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-sans">
                        Select Custom Advisory Guide to Verify:
                      </label>
                      {guides.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400 font-sans">
                          No advisory guides created yet. Go to Advisory tab to compile one.
                        </div>
                      ) : (
                        <select
                          value={selectedForwardItemId}
                          onChange={(e) => setSelectedForwardItemId(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-2.5 px-3 text-xs bg-white text-slate-700 font-semibold font-sans focus:outline-none focus:border-emerald-600 cursor-pointer"
                        >
                          {guides.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.tierName} formulated by {g.doctorName} — ${g.price}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  {forwardCategory === 'general' && (
                    <div className="bg-slate-55 flex flex-col justify-center rounded-xl p-3 border border-slate-100 text-xs text-slate-500 leading-normal">
                      <span className="font-bold text-slate-700 mb-0.5">📌 General Handoff Pass:</span>
                      Will copy and forward your core registered medical profiles (DOB, Email, Phone, Insurance provider etc.) to automatically fast-track your patient onboarding with a care assistant.
                    </div>
                  )}

                  <div className="text-[11px] text-slate-500 bg-emerald-50/50 border border-emerald-100/65 rounded-xl p-3 space-y-1 font-sans">
                    <p className="font-bold text-slate-800">🔒 Manual Payment Co-pay Guarantee:</p>
                    <p className="leading-relaxed">All checkups and dossier clearances operate securely via this manual desk. Speed up approval by sending your receipt of payment to Customer Care on WhatsApp.</p>
                  </div>
                </div>

                {/* Real-time Compiled Live Preview Column */}
                <div className="flex flex-col">
                  <span className="block text-[10px] font-bold text-slate-550 uppercase tracking-widest font-sans mb-1.5">
                    Live Digital Pass Preview:
                  </span>
                  <div className="flex-1 border border-slate-200 rounded-xl overflow-hidden bg-slate-950 font-mono text-[10px] text-emerald-400 leading-relaxed shadow-inner min-h-[140px] flex flex-col">
                    <div className="bg-slate-900 border-b border-slate-850 px-3 py-1.5 text-[8px] font-bold text-slate-500 uppercase tracking-widest flex justify-between items-center shrink-0">
                      <span>Live Verifiable Care Pass</span>
                      <span className="text-emerald-500 animate-pulse flex items-center gap-1">
                        <span className="h-1 w-1 bg-emerald-400 rounded-full"></span> Ready
                      </span>
                    </div>
                    <div className="p-3 overflow-y-auto max-h-[150px] whitespace-pre-wrap select-all flex-1 scrollbar-thin">
                      {generateForwardPayload()}
                    </div>
                  </div>
                </div>

              </div>

              {/* One-Click Action Trigger bar */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <a
                  href={`https://wa.me/15795660479?text=${encodeURIComponent(generateForwardPayload())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-[10px] font-extrabold uppercase tracking-widest py-3 px-5 rounded-xl transition shadow-md shadow-emerald-50 flex items-center justify-center gap-1.5 cursor-pointer font-sans"
                >
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span>One-Click Forward to WhatsApp Care</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const tawk = (window as any).Tawk_API;
                    if (tawk && tawk.maximize) {
                      tawk.maximize();
                    } else {
                      const widget = document.getElementById('tawkchat-iframe-container') || document.querySelector('iframe[src*="tawk.to"]');
                      if (widget) {
                        (widget as any).click();
                      } else {
                        console.log("No widget active");
                      }
                    }
                  }}
                  className="bg-cyan-600 hover:bg-cyan-700 active:scale-[0.98] text-white text-[10px] font-extrabold uppercase tracking-widest py-3 px-5 rounded-xl transition shadow-md shadow-cyan-50 flex items-center justify-center gap-1.5 cursor-pointer font-sans"
                >
                  <MessageSquare className="h-4 w-4 shrink-0 animate-bounce" />
                  <span>Live Web Chat Support</span>
                </button>
                
                <button
                  type="button"
                  onClick={() => setShowForwardModal(true)}
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-650 text-[10px] font-extrabold uppercase tracking-widest py-3 px-5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer font-sans"
                >
                  <Sparkles className="h-4 w-4 text-cyan-600 animate-pulse" />
                  <span>Open Advanced Dispatcher</span>
                </button>
              </div>
            </div>

            {/* Physiological Vitals Trends */}
            <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-cyan-600" />
                  <h3 className="font-sans text-sm font-bold text-slate-800">Historical Health Trends & Vitals Logs</h3>
                </div>
                <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                  ● Real-Time Syncing
                </span>
              </div>
              <p className="text-xs text-slate-500 font-sans">
                Active telemetry tracks your medical parameters automatically across telemedicine and outpatient consultations.
              </p>

              {/* Vitals Telemetry Selector Toggles */}
              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100/70 border border-slate-100 rounded-xl max-w-lg">
                <button
                  type="button"
                  onClick={() => setChartMetric('combined')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer text-center ${
                    chartMetric === 'combined'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  All Trends
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('heartRate')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer text-center ${
                    chartMetric === 'heartRate'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  Heart Rate
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('bloodPressure')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer text-center ${
                    chartMetric === 'bloodPressure'
                      ? 'bg-cyan-800 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  Pressure
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric('spo2')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer text-center ${
                    chartMetric === 'spo2'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  SpO2
                </button>
              </div>

              {/* Responsive Recharts Container */}
              <div className="w-full h-[260px] bg-slate-50/40 border border-slate-100 rounded-2xl p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={vitalsHistoryData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="#94a3b8"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      dy={5}
                    />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      domain={['auto', 'auto']}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend
                      verticalAlign="top"
                      height={24}
                      iconType="circle"
                      iconSize={6}
                      wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    />
                    
                    {(chartMetric === 'combined' || chartMetric === 'heartRate') && (
                      <Line
                        name="Heart Rate"
                        type="monotone"
                        dataKey="heartRate"
                        stroke="#f43f5e"
                        strokeWidth={2.5}
                        dot={{ r: 3, strokeWidth: 1 }}
                        activeDot={{ r: 5 }}
                      />
                    )}
                    
                    {(chartMetric === 'combined' || chartMetric === 'bloodPressure') && (
                      <Line
                        name="Systolic Pressure"
                        type="monotone"
                        dataKey="systolic"
                        stroke="#155e75"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    )}
                    
                    {(chartMetric === 'combined' || chartMetric === 'bloodPressure') && (
                      <Line
                        name="Diastolic Pressure"
                        type="monotone"
                        dataKey="diastolic"
                        stroke="#06b6d4"
                        strokeWidth={1.5}
                        dot={{ r: 3 }}
                      />
                    )}
                    
                    {(chartMetric === 'combined' || chartMetric === 'spo2') && (
                      <Line
                        name="Oxygen Saturation"
                        type="monotone"
                        dataKey="spo2"
                        stroke="#0d9488"
                        strokeWidth={2.5}
                        dot={{ r: 3, strokeWidth: 1 }}
                        activeDot={{ r: 5 }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              
              <div className="grid gap-4 sm:grid-cols-3 pt-2">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Heart Rate</span>
                    <Heart className="h-4 w-4 text-rose-500" />
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-slate-800 font-mono">72</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">BPM</span>
                  </div>
                  <div className="mt-1 text-[10px] text-emerald-600 font-medium font-sans">✓ Normal resting baseline</div>
                </div>

                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Oxygen Saturation</span>
                    <Activity className="h-4 w-4 text-cyan-500" />
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-slate-800 font-mono">99%</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">SpO2</span>
                  </div>
                  <div className="mt-1 text-[10px] text-emerald-600 font-medium font-sans">✓ Optimal lung compliance</div>
                </div>

                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-wider font-mono">Systolic Ratio</span>
                    <ShieldAlert className="h-4 w-4 text-cyan-500" />
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-black text-slate-800 font-mono">118/76</span>
                    <span className="text-xs text-slate-400 font-medium ml-1">mmHg</span>
                  </div>
                  <div className="mt-1 text-[10px] text-emerald-600 font-medium font-sans">✓ Highly healthy pressure</div>
                </div>
              </div>
            </div>

            {/* Recent Schedule records list */}
            <div>
              <h3 className="font-sans text-sm font-bold text-slate-800 mb-3">Upcoming Schedules Care Sessions</h3>
              {appointments.filter(appt => appt.paymentStatus === 'paid' && appt.status === 'scheduled').length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-450 text-xs font-sans">
                  No confirmed medical sessions yet. Complete your WhatsApp payment and consult approval to activate your schedules.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-slate-50/80 font-bold text-slate-500 tracking-wider uppercase border-b border-slate-150">
                      <tr>
                        <th className="p-3">Session Date</th>
                        <th className="p-3">Specialist Doctor</th>
                        <th className="p-3">Clinical Dept</th>
                        <th className="p-3">Payment Status</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {appointments.filter(appt => appt.paymentStatus === 'paid' && appt.status === 'scheduled').slice(0, 3).map((appt) => (
                        <tr key={appt.id} className="hover:bg-slate-50/60">
                          <td className="p-3 font-semibold text-slate-800">{appt.date} <span className="text-slate-400">({appt.timeSlot})</span></td>
                          <td className="p-3 font-medium">{appt.doctorName}</td>
                          <td className="p-3">{appt.specialty}</td>
                          <td className="p-3">
                            <span className="inline-flex rounded-full px-2 py-0.5 font-bold text-[10px] bg-cyan-50 text-cyan-700">Paid (${appt.paymentAmount})</span>
                          </td>
                          <td className="p-3">
                            <span className={`inline-flex rounded-full px-2 py-0.5 font-bold text-[10px] ${
                              appt.status === 'scheduled' ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-400'
                            }`}>{appt.status}</span>
                          </td>
                          <td className="p-3 text-right">
                            {appt.status === 'scheduled' ? (
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => setActiveTelehealthAppt(appt)}
                                  className="inline-flex items-center gap-1 bg-cyan-600 hover:bg-cyan-700 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md transition duration-150 shadow-sm cursor-pointer"
                                >
                                  <Video className="h-3 w-3" />
                                  <span>Join Telehealth</span>
                                </button>
                                <button
                                  onClick={() => downloadICS(appt)}
                                  className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md transition duration-150 shadow-sm cursor-pointer"
                                  title="Sync to Calendar"
                                >
                                  <Calendar className="h-3 w-3" />
                                  <span>Sync</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">No Actions</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* BOOKED APPOINTMENTS PANEL */}
        {activeTab === 'appointments' && (
          <div className="space-y-6">
            <h2 className="font-sans text-lg font-bold text-slate-800 border-b border-slate-50 pb-2">Active Care Appointments Archive</h2>

            <div className="space-y-4">
              {appointments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-slate-400 text-sm">
                  No consultation records registered.
                </div>
              ) : (
                appointments.map((appt) => (
                  <div key={appt.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center rounded-xl p-4 border border-slate-100 shadow-sm relative overflow-hidden bg-white hover:border-slate-305 transition">
                    <span className={`absolute top-0 left-0 bottom-0 w-1.5 ${appt.isVet ? 'bg-violet-600' : 'bg-cyan-600'}`}></span>
                    <div className="pl-2.5">
                      <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                        <h4 className="font-sans text-sm font-bold text-slate-800">{appt.doctorName}</h4>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${appt.isVet ? 'bg-violet-50 text-violet-750 border border-violet-150' : 'bg-slate-100 text-slate-600'}`}>
                          {appt.specialty}
                        </span>
                      </div>
                      <p className="font-sans text-xs text-cyan-700 font-semibold mt-1 flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" /> Date: {appt.date} • {appt.timeSlot}
                      </p>
                      {appt.symptoms && (
                        <p className="text-slate-500 text-xs mt-1 bg-slate-50 p-2 rounded border border-slate-50/60 font-sans max-w-lg truncate">
                          <strong>Reason / Symptoms:</strong> {appt.symptoms}
                        </p>
                      )}

                      {appt.photoUrl && (
                        <div className="mt-2.5 flex items-center gap-2">
                          <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-slate-400 block">Attachment Photo:</span>
                          <img 
                            src={appt.photoUrl} 
                            alt="diagnostic patient or pet card" 
                            referrerPolicy="no-referrer"
                            className="h-14 w-14 rounded-xl object-cover border border-slate-200 bg-white shadow-sm hover:scale-105 transition cursor-zoom-in"
                            onClick={() => window.open(appt.photoUrl!, '_blank')}
                          />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex flex-col sm:items-end justify-between sm:justify-center w-full sm:w-auto mt-3 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 gap-3">
                      <div className="text-right flex flex-col sm:items-end gap-1 w-full">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 font-mono">Copay Amount: ${appt.paymentAmount}</span>
                        
                        {appt.paymentStatus === 'paid' && (
                          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-100 shadow-sm shadow-emerald-50">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                            Successful Payment
                          </span>
                        )}

                        {appt.paymentStatus === 'verified' && (
                          <div className="flex flex-col sm:items-end gap-0.5">
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-extrabold text-[11px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse shadow-sm shadow-emerald-100">
                              <Check className="h-3 w-3 stroke-[3px]" />
                              Payment Successfully
                            </span>
                            <span className="text-[9px] font-mono font-bold text-emerald-500 block">Verification cleared</span>
                          </div>
                        )}

                        {appt.paymentStatus === 'pending_whatsapp' && (
                          <div className="flex flex-col sm:items-end gap-0.5">
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold text-[11px] bg-amber-50 text-amber-700 border border-amber-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-ping"></span>
                              Pending
                            </span>
                            <span className="text-[9px] text-slate-400 font-sans block text-right">Awaiting secure administrator validation</span>
                          </div>
                        )}

                        {(!appt.paymentStatus || appt.paymentStatus === 'pending') && (
                          <div className="flex flex-col sm:items-end gap-1.5 w-full">
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold text-[11px] bg-rose-50 text-rose-700 border border-rose-100">
                              Unpaid / Waiting Settle
                            </span>
                            
                            <button
                              onClick={async () => {
                                try {
                                  const collectionName = appt.isVet ? "veterinary_appointments" : "appointments";
                                  const updatedAppt = {
                                    ...appt,
                                    paymentStatus: 'pending_whatsapp',
                                    updatedAt: Date.now()
                                  };
                                  // Clean isVet helper before database transmit
                                  delete (updatedAppt as any).isVet;

                                  await dbLocal.setDoc(collectionName, appt.id, updatedAppt);
                                  
                                  const prefixMsg = appt.isVet ? `🐾 Pet Veterinary (${appt.animalType || 'Companion'})` : `Regular human clinical`;
                                  const doctorLabel = appt.isVet ? `Veterinarian` : `Specialist Doctor`;
                                  const textMsg = `Hi Acadian Care! From my patient folder, I initiated the WhatsApp copay settle for my ${prefixMsg} appointment of $${appt.paymentAmount} with ${doctorLabel} ${appt.doctorName} on ${appt.date} at ${appt.timeSlot}. Ref: ${appt.id}. Please verify my payment.`;
                                  window.open(`https://wa.me/15795660479?text=${encodeURIComponent(textMsg)}`, '_blank');
                                  
                                  onRefreshData();
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                              className="w-full text-center px-3 py-1.5 bg-emerald-650 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider rounded-lg transition duration-150 cursor-pointer shadow-md shadow-emerald-50 flex items-center justify-center gap-1"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Pay on WhatsApp
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {appt.status === 'scheduled' ? (
                        <div className="flex flex-row sm:flex-col gap-2 items-end w-full">
                          <div className="mb-1 text-right w-full">
                            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-cyan-50 text-cyan-800 border border-cyan-200 shadow-sm shadow-cyan-50">
                              <CheckCircle2 className="h-3 w-3 text-cyan-600 stroke-[3px]" />
                              Approved & Confirmed
                            </span>
                          </div>

                          {/* LIVE CHAT TRIGGERS WITH DOCTORS */}
                          <button
                            onClick={() => {
                              const tawk = (window as any).Tawk_API;
                              if (tawk) {
                                if (tawk.setAttributes) {
                                  tawk.setAttributes({
                                    name: user.displayName || 'Patient Participant',
                                    email: user.email || '',
                                    phone: user.phone || 'Not Specified',
                                    chat_ref: appt.id,
                                    attending_name: appt.doctorName,
                                    department: appt.isVet ? `Pet Care (${appt.animalType || 'Animal'})` : `Clinical Area`
                                  }, (err: any) => {
                                    if (err) console.log('Tawk sync:', err);
                                  });
                                }
                                if (tawk.maximize) {
                                  tawk.maximize();
                                }
                              } else {
                                alert("Our live doctor-patient consultation and care chat is initializing. Please wait a visual moment or click the help widget symbol at the bottom right corner of the screen.");
                              }
                            }}
                            className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-blue-600 via-indigo-650 to-cyan-600 hover:from-blue-700 hover:via-indigo-750 hover:to-cyan-705 text-white text-xs font-black uppercase tracking-wider px-3.5 py-2.5 rounded-lg transition duration-150 shadow-md hover:scale-[1.01] w-full cursor-pointer animate-pulse"
                          >
                            <MessageSquare className="h-4 w-4" />
                            <span>💬 Start Live Consultation</span>
                          </button>
                          
                          <button
                            onClick={() => setActiveTelehealthAppt(appt)}
                            className="inline-flex items-center justify-center gap-1.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg transition duration-150 shadow-sm hover:scale-[1.01] cursor-pointer w-full"
                          >
                            <Video className="h-4 w-4" />
                            <span>Join Telehealth Session</span>
                          </button>
                          
                          {/* Speak via WhatsApp */}
                          <a
                            href={`https://wa.me/15795660479?text=${encodeURIComponent(
                              `Hi, ${appt.doctorName}! My medical session is scheduled on ${appt.date} at ${appt.timeSlot} (Ref: ${appt.id}). I would like to do a direct custom follow-up consultation regarding my diagnostic symptoms.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg transition duration-150 shadow-sm hover:scale-[1.01] w-full cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>WhatsApp Doctor</span>
                          </a>

                          {/* Correspond via Email */}
                          <a
                            href={`mailto:acadianmc@gmail.com?subject=${encodeURIComponent(
                              `For ${appt.doctorName}: Scheduled Medical Session — Ref: ${appt.id}`
                            )}&body=${encodeURIComponent(
                              `Hello Dr. ${appt.doctorName.replace("Dr. ", "")},\n\nMy consultation session is successfully booked for ${appt.date} at ${appt.timeSlot} (Ref: ${appt.id}).\n\nI would like to supply additional diagnostic symptom details...`
                            )}`}
                            className="inline-flex items-center justify-center gap-1.5 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg transition duration-150 shadow-sm hover:scale-[1.01] w-full cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Email Doctor</span>
                          </a>

                          <button
                            onClick={() => downloadICS(appt)}
                            className="inline-flex items-center justify-center gap-1.5 bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg transition duration-150 shadow-sm hover:scale-[1.01] cursor-pointer w-full"
                          >
                            <Calendar className="h-4 w-4" />
                            <span>Sync to Calendar</span>
                          </button>

                          <button
                            onClick={() => handleCancelAppointment(appt.id)}
                            className="text-xs text-rose-650 hover:text-white hover:bg-rose-500 border border-rose-200 rounded-lg px-2.5 py-1.5 font-sans font-medium transition cursor-pointer w-full"
                          >
                            Archive Cancellation
                          </button>
                        </div>
                      ) : appt.status === 'pending_approval' ? (
                        <div className="flex flex-col sm:items-end gap-1.5 w-full">
                          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold text-[11px] bg-amber-50 text-amber-800 border border-amber-250 animate-pulse">
                            <Clock className="h-3 w-3 animate-spin" />
                            Awaiting Consultation Approval
                          </span>
                          <span className="text-[10px] text-slate-400 font-sans block text-center sm:text-right max-w-[240px]">
                            {appt.paymentStatus === 'paid' 
                              ? "Payment cleared successfully! Administrative review for scheduling is in progress."
                              : "Please complete WhatsApp payment validation above to unlock consult schedule."
                            }
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400 capitalize bg-slate-50 px-2 py-1 rounded">Archived ({appt.status})</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* EDIT PROFILE PANEL */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <h2 className="font-sans text-lg font-bold text-slate-800 border-b border-slate-50 pb-2">Modify Patient Folder Credentials</h2>

            {saveSuccess && (
              <div className="rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-800 p-3 text-xs font-semibold flex items-center gap-1.5 animate-bounce">
                <Check className="h-4 w-4" /> Credentials saved securely inside HIPAA compliant archive.
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                    User Full Legal Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                    Mobile Alert Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                    Gender Identity
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm bg-white focus:outline-none focus:border-cyan-600 cursor-pointer"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                  Insurance Carrier / Plan Number
                </label>
                <input
                  type="text"
                  required
                  value={insurance}
                  onChange={(e) => setInsurance(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:outline-none focus:border-cyan-600"
                />
              </div>

              <button
                type="submit"
                className="flex items-center gap-1 bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-lg transition active:translate-y-0.5 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Save Securely</span>
              </button>
            </form>
          </div>
        )}

        {/* ALERTS AND COMMUNICATIONS PANEL */}
        {activeTab === 'alerts' && (
          <div className="space-y-6">
            <h2 className="font-sans text-lg font-bold text-slate-800 border-b border-slate-50 pb-2">Patient Warnings & Alerts Center</h2>

            <div className="space-y-4">
              {notifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400 text-xs">
                  No health alerts logged.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div key={notif.id} className={`p-4 rounded-xl border transition flex items-start gap-3 justify-between ${
                    notif.read ? 'bg-slate-50/50 border-slate-100 text-slate-600' : 'bg-cyan-50/20 border-cyan-100 text-slate-800 font-medium'
                  }`}>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2.5 w-2.5 rounded-full ${notif.read ? 'bg-slate-300' : 'bg-cyan-600 animate-pulse'}`}></span>
                        <h4 className="font-sans text-sm font-bold text-slate-800">{notif.title}</h4>
                      </div>
                      <p className="font-sans text-xs text-slate-600 mt-1.5 leading-relaxed">{notif.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ONLINE CLINICAL ADVISOR & PERSONAL CARE GUIDES PANEL */}
        {activeTab === 'guides' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-3">
              <div>
                <h2 className="font-sans text-lg font-bold text-slate-800 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-cyan-600" />
                  Online Health & Consultation Concierge
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Custom sickness trackers, personal disease, lifestyle & premium nutrition guides</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                className="bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-xs font-bold py-2 px-4 rounded-xl shadow-sm transition cursor-pointer"
              >
                + Request Custom Advisory Guide
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* Left Column: List of Generated Guides */}
              <div className="md:col-span-1 space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Care Dossiers</h3>
                {loadingGuides ? (
                  <div className="flex justify-center p-8">
                    <div className="animate-spin h-5 w-5 border-2 border-cyan-600 border-t-transparent rounded-full"></div>
                  </div>
                ) : guides.length === 0 ? (
                  <div className="p-4 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                    No custom health dossiers created yet. Select a clinician to compile one.
                  </div>
                ) : (
                  guides.map((g) => (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => setSelectedGuide(g)}
                      className={`w-full text-left p-3.5 rounded-xl border transition flex flex-col space-y-1.5 cursor-pointer ${
                        selectedGuide?.id === g.id
                          ? 'border-cyan-600 bg-cyan-50/20'
                          : 'border-slate-150 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-start w-full gap-2">
                        <span className="font-sans text-xs font-bold text-slate-800 line-clamp-1">{g.tierName}</span>
                        {g.status === 'approved' ? (
                          <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-emerald-800 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-md shrink-0">
                            Approved
                          </span>
                        ) : g.paymentStatus === 'paid' ? (
                          <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-cyan-800 bg-cyan-50 border border-cyan-100 px-1.5 py-0.5 rounded-md shrink-0">
                            Paid
                          </span>
                        ) : g.paymentStatus === 'verified' ? (
                          <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-md shrink-0 animate-pulse">
                            verified
                          </span>
                        ) : g.paymentStatus === 'pending_whatsapp' ? (
                          <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md shrink-0 animate-pulse">
                            PENDING PROOF
                          </span>
                        ) : (
                          <span className="text-[9px] uppercase font-bold font-mono tracking-wider text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-md shrink-0">
                            Unpaid
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 font-sans">Clinician: {g.doctorName}</p>
                      <p className="text-[9px] text-slate-400 font-mono">Date: {new Date(g.createdAt).toLocaleDateString()}</p>
                    </button>
                  ))
                )}
              </div>

              {/* Right Column: Active Document Viewer OR Creation Form */}
              <div className="md:col-span-2 border border-slate-100 rounded-2xl bg-white p-5 shadow-sm">
                {selectedGuide ? (
                  <div className="space-y-6">
                    {/* Header of Dossier */}
                    <div className="border-b border-slate-100 pb-4 space-y-1.5 relative">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-600 font-mono">Acadian Clinical Directive</span>
                        <button
                          type="button"
                          onClick={() => setSelectedGuide(null)}
                          className="text-slate-400 hover:text-slate-600 text-xs shrink-0 font-semibold cursor-pointer"
                        >
                          Close Plan
                        </button>
                      </div>
                      <h3 className="font-sans text-base font-bold text-slate-900">{selectedGuide.tierName}</h3>
                      <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                        <div>
                          <p className="text-slate-500 font-sans mt-0.5"><strong>Patient Name:</strong> {selectedGuide.patientName}</p>
                          <p className="text-slate-500 font-sans mt-0.5"><strong>Assigned Clinician:</strong> {selectedGuide.doctorName}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 font-sans mt-0.5"><strong>Specialty Domain:</strong> {selectedGuide.specialty}</p>
                          <p className="text-slate-500 font-sans mt-0.5"><strong>Issued Date:</strong> {new Date(selectedGuide.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                                  {/* Content Section block */}
                    {selectedGuide.status === 'approved' ? (
                      selectedGuide.guidelineDocument ? (
                        <div className="space-y-6">
                          <div className="space-y-5 text-xs text-slate-700 leading-relaxed font-sans">
                            <div className="space-y-1 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 shadow-sm">
                              <h4 className="font-bold text-slate-950 uppercase tracking-wide text-[11px] text-cyan-800">1. Sickness Profiling & Pathophysiology</h4>
                              <p className="italic text-slate-500 mb-1">Stated Concern: "{selectedGuide.sicknessConcern || 'Routine disease prevention study'}"</p>
                              <p className="text-slate-650">{selectedGuide.guidelineDocument.clinicalBackground}</p>
                            </div>

                            <div className="space-y-1 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 shadow-sm">
                              <h4 className="font-bold text-slate-950 uppercase tracking-wide text-[11px] text-cyan-800">2. Tailored Dietetics & Nutritional Architecture</h4>
                              <p className="italic text-slate-500 mb-1">Stated Focus: "{selectedGuide.nutritionFocus || 'General preventative support'}"</p>
                              <p className="text-slate-650">{selectedGuide.guidelineDocument.nutritionPlan}</p>
                            </div>

                            <div className="space-y-1 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 shadow-sm">
                              <h4 className="font-bold text-slate-955 uppercase tracking-wide text-[11px] text-cyan-800">3. Lifestyle Restructuring & Aerobic Regimen</h4>
                              <p className="italic text-slate-500 mb-1">Stated Target: "{selectedGuide.lifestyleConcern || 'Active recovery & stress modulation'}"</p>
                              <p className="text-slate-650">{selectedGuide.guidelineDocument.lifestyleInterventions}</p>
                            </div>

                            <div className="space-y-1 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 shadow-sm">
                              <h4 className="font-bold text-slate-955 uppercase tracking-wide text-[11px] text-cyan-800">4. Outpatient Clinical Liaison Support</h4>
                              <p className="italic text-slate-500 mb-1">Hospital Consultation Concern: "{selectedGuide.hospitalConcern || 'In-clinic support guidelines'}"</p>
                              <p className="text-slate-655">{selectedGuide.guidelineDocument.hospitalIntegration}</p>
                            </div>

                            <div className="space-y-1 bg-slate-50/50 p-3.5 rounded-xl border border-slate-100 shadow-sm">
                              <h4 className="font-bold text-slate-955 uppercase tracking-wide text-[11px] text-cyan-800">5. Safe Preventive Home Remedies</h4>
                              <p className="text-slate-655">{selectedGuide.guidelineDocument.recommendedRemedies}</p>
                            </div>

                            {/* Inspirational Sign-off Quote */}
                            <div className="bg-cyan-50/30 p-4 rounded-xl border border-cyan-100/60 relative overflow-hidden mt-6 font-sans">
                              <span className="absolute right-3.5 top-0 text-7xl font-sans text-cyan-200/50 leading-none select-none">“</span>
                              <p className="italic font-medium text-cyan-900 relative z-10 font-sans">
                                {selectedGuide.guidelineDocument.clinicianQuote}
                              </p>
                              <p className="text-[10px] font-bold text-cyan-800 tracking-wider text-right uppercase mt-2 font-sans">
                                — {selectedGuide.doctorName}
                              </p>
                            </div>
                          </div>

                          {/* DIRECT TELEHEALTH COMMUNICATION CORRIDOR */}
                          <div className="p-5 bg-gradient-to-r from-emerald-58/40 to-cyan-50/40 rounded-2xl border border-emerald-150/70 space-y-4 shadow-md mt-8 font-sans">
                            <div className="flex items-center gap-2">
                              <span className="flex h-2 w-2 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                              </span>
                              <h4 className="font-sans font-extrabold text-slate-850 text-[13px] uppercase tracking-wider">
                                Acadian Specialist Telehealth Communication Corridor
                              </h4>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              This premium advice dossier has been approved and unlocked! You are granted priority telehealth clearance to correspond directly with <strong>{selectedGuide.doctorName}</strong> regarding your preventative care regime.
                            </p>

                            <div className="grid gap-3 sm:grid-cols-2 pt-1">
                              {/* WhatsApp Contact option */}
                              <a
                                href={`https://wa.me/15795660479?text=${encodeURIComponent(
                                  `Hi, ${selectedGuide.doctorName}! I have reviewed my personalized premium preventative dossier (Ref: ${selectedGuide.id}). I would like to consult on my custom nutrition schedule and sickness concerns.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-2 p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition font-bold text-xs uppercase tracking-wider text-center cursor-pointer"
                              >
                                <MessageSquare className="h-4 w-4" />
                                Speak via WhatsApp
                              </a>

                              {/* Email Direct Option */}
                              <a
                                href={`mailto:acadianmc@gmail.com?subject=${encodeURIComponent(
                                  `For ${selectedGuide.doctorName}: Follow-up Clinical Advice — Ref: ${selectedGuide.id}`
                                )}&body=${encodeURIComponent(
                                  `Hello Dr. ${selectedGuide.doctorName.replace("Dr. ", "")},\n\nI have read through the personalized clinical advisory directive (Ref: ${selectedGuide.id}) you formulated for my concern regarding "${selectedGuide.sicknessConcern || "Routine Prevention"}".\n\nI would like to do a clinical follow-up regarding the specific dietetics and recommended home remedies...`
                                )}`}
                                className="flex items-center justify-center gap-2 p-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl shadow-md transition font-bold text-xs uppercase tracking-wider text-center cursor-pointer"
                              >
                                <Send className="h-4 w-4" />
                                Correspond via Email
                              </a>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic text-center py-6">Formulating complete medical advisory guideline dossier...</p>
                      )
                    ) : (
                      // LOCKED DOSSIER / STAGE FLOW REPRESENTATION
                      <div className="space-y-6">
                        {/* Status Checker Alert Panel */}
                        <div className="animate-in zoom-in-95 duration-200">
                          {selectedGuide.paymentStatus === 'verified' ? (
                            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-emerald-900 space-y-3.5">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-5 w-5 text-emerald-550 shrink-0 stroke-[3px]" />
                                <h4 className="font-sans font-extrabold text-[13px] uppercase tracking-wide">
                                  STAGE 1 PASS: Payment Verification Successful!
                                </h4>
                              </div>
                              <p className="text-xs text-emerald-800 leading-relaxed">
                                Your WhatsApp co-pay receipt has been **Successfully Verified** with a green pass by our admin board! Our administration team is now releasing the final billing ledger to clear this slot for clinical release.
                              </p>
                              <div className="flex gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-lg">
                                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                                  Verified Pending Settle
                                </span>
                              </div>
                            </div>
                          ) : selectedGuide.paymentStatus === 'paid' ? (
                            <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-5 text-cyan-900 space-y-3.5">
                              <div className="flex items-center gap-2">
                                <Sparkles className="h-5 w-5 text-cyan-600 shrink-0 animate-pulse" />
                                <h4 className="font-sans font-extrabold text-[13px] uppercase tracking-wide">
                                  STAGE 2 PASS: Co-payment Cleared & Approved!
                                </h4>
                              </div>
                              <p className="text-xs text-cyan-800 leading-relaxed">
                                Your co-payment has been fully settled and cleared. <strong>{selectedGuide.doctorName}</strong> is currently reviewing your clinical profile and sickness concern to generate the diagnostic dossier and unlock priority telehealth credentials.
                              </p>
                              <div className="flex gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-cyan-800 bg-cyan-100 border border-cyan-200 px-3 py-1 rounded-lg animate-pulse">
                                  Specialist Quote Formulating...
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-amber-50 border border-amber-250/70 rounded-2xl p-5 text-amber-900 space-y-3.5">
                              <div className="flex items-center gap-2">
                                <Clock className="h-5 w-5 text-amber-600 shrink-0 animate-pulse" />
                                <h4 className="font-sans font-extrabold text-[13px] uppercase tracking-wide">
                                  STAGE 1: Co-payment Escrow Pending
                                </h4>
                              </div>
                              <p className="text-xs text-amber-805 leading-relaxed">
                                Real-time clinical directives prepared by our chief specialists are activated immediately following co-payment clearance. Send your screenshot confirmation proof via WhatsApp to release this dossier.
                              </p>
                              <div className="flex gap-3 pt-1">
                                <a
                                  href={`https://wa.me/15795660479?text=${encodeURIComponent(
                                    `Hi Acadian Medical Center! I requested a premium advice guide ($${selectedGuide.price}) with ${selectedGuide.doctorName}. Ref: ${selectedGuide.id}. I would like to verify my co-payment.`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-xs font-bold py-2.5 px-4 rounded-xl shadow-md transition cursor-pointer"
                                >
                                  <MessageSquare className="h-4 w-4" />
                                  Verify Receipt via WhatsApp
                                </a>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Blurred Preview Card Backdrop */}
                        <div className="relative rounded-2xl border border-slate-100 p-5 bg-slate-50/45 saturate-50 select-none overflow-hidden space-y-5">
                          {/* Secure Access Lock Box Overlay */}
                          <div className="absolute inset-0 z-20 bg-white/70 backdrop-blur-[3.5px] flex flex-col items-center justify-center text-center p-6 space-y-4">
                            <div className="p-3 bg-cyan-50 border border-cyan-100 rounded-2xl text-cyan-600 shadow-sm">
                              <Lock className="h-6 w-6 stroke-[2.5px]" />
                            </div>
                            <div>
                              <h5 className="font-sans font-bold text-slate-800 text-sm">Dossier Access Encrypted</h5>
                              <p className="text-xs text-slate-500 max-w-sm mt-1 leading-normal font-sans">
                                Clinical advice guidelines under formulation by {selectedGuide.doctorName}. Unlocked automatically following final verified administrator credentials.
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2 opacity-50 relative z-10">
                            <div className="h-3.5 bg-slate-200 rounded-md w-1/3 animate-pulse"></div>
                            <div className="h-3 bg-slate-150 rounded-md w-full animate-pulse"></div>
                            <div className="h-3 bg-slate-150 rounded-md w-5/6 animate-pulse"></div>
                          </div>

                          <div className="space-y-2 opacity-50 relative z-10 border-t border-slate-100 pt-3">
                            <div className="h-3.5 bg-slate-200 rounded-md w-1/4 animate-pulse"></div>
                            <div className="h-3 bg-slate-150 rounded-md w-full animate-pulse"></div>
                            <div className="h-3 bg-slate-150 rounded-md w-3/4 animate-pulse"></div>
                          </div>
                        </div>
                      </div>
                    )}            </div>
                  </div>
                ) : (
                  /* Form to Create a Customized Advisory Directive */
                  <form onSubmit={handleCreateGuide} className="space-y-4">
                    <div>
                      <h3 className="font-sans text-sm font-bold text-slate-800">Formulate Personalized Clinical Advisory Plan</h3>
                      <p className="text-[11px] text-slate-400">Describe your parameters to generate a custom dossier by an Acadian Doctor using Advanced Medical Intelligence</p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 font-sans">
                          1. Select Acadian Specialist Doctor
                        </label>
                        <select
                          required
                          value={guideDoctor}
                          onChange={(e) => setGuideDoctor(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-1.5 px-3 focus:border-cyan-500 focus:outline-none bg-white text-slate-700 font-sans"
                        >
                          {SPECIALISTS.map((doc) => (
                            <option key={doc.id} value={doc.name}>
                              {doc.name} ({doc.specialty})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 font-sans">
                          2. Consultation Tier & Budget
                        </label>
                        <select
                          required
                          value={guideTier}
                          onChange={(e) => handleTierChange(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-1.5 px-3 focus:border-cyan-500 focus:outline-none bg-white text-slate-700 font-sans"
                        >
                          <option value="Basic Disease & Prevention Guide">Basic Disease & Prevention ($150)</option>
                          <option value="Elite Prevention & Lifestyle Plan">Elite Prevention & Lifestyle ($350)</option>
                          <option value="Premier Hospital Consult & Liaison Package">Premier Hospital Consult Liaison ($850)</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-3.5 text-xs">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 font-sans">
                          3. Active Sickness, Illness or Physical Symptoms
                        </label>
                        <textarea
                          rows={2}
                          required
                          placeholder="Describe details regarding hypertension, cardiovascular anomalies, asthma, neurological symptoms..."
                          value={guideSickness}
                          onChange={(e) => setGuideSickness(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans"
                        ></textarea>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 font-sans">
                          4. Nutrition & Eating Preferences
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. low-sodium DASH diet, high fiber, plant protein only, calorie deficits..."
                          value={guideNutrition}
                          onChange={(e) => setGuideNutrition(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-1.5 px-3 focus:border-cyan-500 focus:outline-none font-sans"
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 font-sans">
                            5. Lifestyle Habits & Limitations
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. sedentary job, high work tension, low-impact training..."
                            value={guideLifestyle}
                            onChange={(e) => setGuideLifestyle(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 py-1.5 px-3 focus:border-cyan-500 focus:outline-none font-sans"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 font-sans">
                            6. Hospital Consultation Focus
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. navigate clinic diagnostic tests, specialist prep questions..."
                            value={guideHospital}
                            onChange={(e) => setGuideHospital(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 py-1.5 px-3 focus:border-cyan-500 focus:outline-none font-sans"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl space-y-1 text-[11px] text-slate-500 leading-relaxed font-sans">
                      <p className="font-bold text-slate-700 flex items-center gap-1 font-sans">
                        <Lock className="h-3.5 w-3.5 text-cyan-600 shrink-0" /> Secure Manual copay checkout:
                      </p>
                      <p>
                        Once requested, your Acadian personal care dossier is formulated. Since billing integrates via manual settlement to prevent automatic credit leaks, please finalize your budget of <strong>${guidePrice}</strong> with support on WhatsApp to gain approved clearance tags.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={creatingGuide}
                      className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-75 cursor-pointer shadow-sm shadow-cyan-100"
                    >
                      {creatingGuide ? (
                        <>
                          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full font-sans"></div>
                          <span>Formulating custom clinical advice...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Request & Generate Care Dossier (${guidePrice})</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MEDICATION MANAGEMENT TAB VIEW */}
        {activeTab === 'medications' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 gap-3">
              <div>
                <h2 className="font-sans text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Pill className="h-5 w-5 text-cyan-600" />
                  Prescription & Medication Trackers
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Log daily intake schedules, authorize pill reminders, and review active clinician guidance logs</p>
              </div>
              <button
                type="button"
                onClick={() => setAddingMed(!addingMed)}
                className="bg-cyan-600 hover:bg-cyan-700 active:scale-[0.98] text-white text-xs font-semibold py-2 px-4 rounded-xl transition flex items-center gap-1.5 cursor-pointer font-sans shadow-sm"
              >
                {addingMed ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                <span>{addingMed ? "Cancel" : "Add Medication"}</span>
              </button>
            </div>

            {/* ADHERENCE STATS BANNER */}
            {!addingMed && (
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-3.5 w-full md:w-auto">
                  <div className="h-12 w-12 rounded-2xl bg-cyan-50 border border-cyan-100 flex items-center justify-center shrink-0">
                    <Activity className="h-6 w-6 text-cyan-600 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-bold text-slate-800">Your Daily Adherence Tracker</h3>
                    <p className="text-xs text-slate-500 mt-0.5 font-sans">
                      {medications.length > 0 
                        ? `You have taken ${medications.filter(m => m.history?.some((h: any) => h.date === new Date().toISOString().split('T')[0] && h.taken)).length} of ${medications.length} doses scheduled for today.`
                        : "No medications logged yet. Add your first prescription to begin tracking."}
                    </p>
                  </div>
                </div>

                {medications.length > 0 && (
                  <div className="w-full md:w-60 shrink-0 space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-slate-500 font-mono">
                      <span>ADHERENCE LEVEL</span>
                      <span>
                        {Math.round(
                          (medications.filter(m => m.history?.some((h: any) => h.date === new Date().toISOString().split('T')[0] && h.taken)).length / 
                          medications.length) * 100
                        )}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-cyan-600 h-2 rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${(medications.filter(m => m.history?.some((h: any) => h.date === new Date().toISOString().split('T')[0] && h.taken)).length / medications.length) * 100}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ADD MEDICATION FORM EXPANDER */}
            {addingMed && (
              <form onSubmit={handleAddMedication} className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-4 animate-in slide-in-from-top-4 duration-200">
                <div className="border-b border-slate-200/60 pb-2">
                  <h3 className="font-sans text-sm font-bold text-slate-800 flex items-center gap-1.5 font-sans">
                    <Pill className="h-4 w-4 text-cyan-600" />
                    Record Active Prescription Details
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-sans">Declare details as set by your consulting clinician</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1 font-mono">
                      Medication Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Metformin, Lisinopril, Lipitor"
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1 font-mono">
                      Dosage Strength *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 500 mg, 1 tablet, 5 ml"
                      value={medDosage}
                      onChange={(e) => setMedDosage(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1 font-mono">
                      Frequency Schedule
                    </label>
                    <select
                      value={medFrequency}
                      onChange={(e) => setMedFrequency(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    >
                      <option value="Once daily">Once daily</option>
                      <option value="Twice daily">Twice daily</option>
                      <option value="Three times daily">Three times daily</option>
                      <option value="Four times daily">Four times daily</option>
                      <option value="As needed (PRN)">As needed (PRN)</option>
                      <option value="Every other day">Every other day</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1 font-mono">
                      Target Time of Day
                    </label>
                    <select
                      value={medTimeOfDay}
                      onChange={(e) => setMedTimeOfDay(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Afternoon">Afternoon</option>
                      <option value="Evening">Evening</option>
                      <option value="Bedtime">Bedtime</option>
                      <option value="With Meals">With Meals</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1 font-mono">
                      Special Intake Instructions
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Take with a large glass of water, do not crush, take with dinners..."
                      value={medInstructions}
                      onChange={(e) => setMedInstructions(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-widest mb-1 font-mono">
                      Schedule Start Date
                    </label>
                    <input
                      type="date"
                      value={medStartDate}
                      onChange={(e) => setMedStartDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-550 uppercase tracking-widest mb-1 font-mono">
                      Reminder Alarm Time
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 08:00 AM, 09:00 PM"
                      value={medReminderTime}
                      onChange={(e) => setMedReminderTime(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 px-3 focus:border-cyan-500 focus:outline-none font-sans text-xs text-slate-800 bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center space-x-2 bg-white/60 p-3 rounded-xl border border-slate-200/50">
                    <input
                      type="checkbox"
                      id="medReminderEnabled"
                      checked={medReminderEnabled}
                      onChange={(e) => setMedReminderEnabled(e.target.checked)}
                      className="h-4 w-4 rounded text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                    />
                    <label htmlFor="medReminderEnabled" className="text-xs font-semibold text-slate-700 cursor-pointer font-sans select-none">
                      Enable push alerts for this dose schedule (Synchronized to digital care portal)
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/40">
                  <button
                    type="button"
                    onClick={() => setAddingMed(false)}
                    className="py-2 px-4 bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-300 transition cursor-pointer font-sans"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2 px-5 bg-cyan-600 text-white rounded-xl text-xs font-semibold hover:bg-cyan-700 active:scale-95 transition cursor-pointer font-sans shadow-sm"
                  >
                    Save Prescription Plan
                  </button>
                </div>
              </form>
            )}

            {/* TWIN COLUMNS FOR LOGGING AND PRESCRIBED CATALOG */}
            <div className="grid gap-6 lg:grid-cols-12">
              
              {/* LEFT COLUMN: TODAY'S DOSE CHECKLIST */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex justify-between items-center bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <h3 className="font-sans text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-cyan-600" />
                      Today's Dose Planner
                    </h3>
                    <p className="text-[10px] text-slate-400">Mark capsules as taken dynamically to sync with health charts</p>
                  </div>
                  <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full uppercase">
                    {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', weekday: 'short' })}
                  </span>
                </div>

                {loadingMedications ? (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <div className="animate-spin h-6 w-6 border-2 border-cyan-600 border-t-transparent rounded-full mx-auto"></div>
                    <span className="text-xs">Synchronizing medicine files...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {medications.length === 0 ? (
                      <div className="border border-dashed border-slate-200 rounded-2xl py-12 px-4 text-center">
                        <Pill className="h-8 w-8 text-slate-300 mx-auto stroke-[1.5] mb-2" />
                        <p className="font-sans text-xs font-bold text-slate-500">No active prescriptions</p>
                        <p className="text-[10px] text-slate-400 mt-1 max-w-[280px] mx-auto">Please add your active medicine prescriptions using the scheduler button.</p>
                      </div>
                    ) : (
                      medications.map((med) => {
                        const todayDateStr = new Date().toISOString().split('T')[0];
                        const historyEntry = med.history?.find((h: any) => h.date === todayDateStr);
                        const isTaken = !!historyEntry?.taken;

                        return (
                          <div 
                            key={med.id} 
                            className={`border rounded-2xl p-4 transition-all duration-300 relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                              isTaken 
                                ? 'bg-emerald-50/40 border-emerald-100 shadow-sm' 
                                : 'bg-white border-slate-155 hover:border-slate-300'
                            }`}
                          >
                            <div className="space-y-1 max-w-sm">
                              <div className="flex items-center gap-2">
                                <span className={`p-1.5 rounded-lg shrink-0 ${isTaken ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                                  <Pill className="h-4 w-4" />
                                </span>
                                <div>
                                  <h4 className="font-sans text-sm font-bold text-slate-800 leading-tight">{med.name}</h4>
                                  <p className="font-mono text-[10px] font-bold text-slate-500">{med.dosage} &bull; {med.frequency}</p>
                                </div>
                              </div>
                              
                              {med.instructions && (
                                <p className="text-[11px] text-slate-505 leading-relaxed font-sans pl-1 border-l-2 border-slate-200 mt-1.5">
                                  {med.instructions}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-3 pt-1">
                                <span className="font-sans text-[10px] font-bold text-slate-500 flex items-center gap-1 bg-slate-50 border border-slate-105 px-2 py-0.5 rounded-lg">
                                  <Clock className="h-3 w-3 text-cyan-600" />
                                  <span>{med.timeOfDay} schedule ({med.reminderTime})</span>
                                </span>
                                {med.reminderEnabled && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" title="Push Alerts Active"></span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleDose(med.id, todayDateStr)}
                              className={`w-full sm:w-auto py-2 px-4 rounded-xl text-xs font-bold font-sans transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 border shadow-xs select-none min-w-[130px] ${
                                isTaken
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {isTaken ? (
                                <>
                                  <Check className="h-4 w-4 stroke-[3px]" />
                                  <span>Taken at {historyEntry.takenAt || "08:00 AM"}</span>
                                </>
                              ) : (
                                <>
                                  <Check className="h-4 w-4 text-slate-400" />
                                  <span>Mark as Taken</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Past 5-day History Compliance Matrix */}
                {!loadingMedications && medications.length > 0 && (
                  <div className="bg-slate-50/40 border border-slate-100 rounded-2xl p-4 space-y-3">
                    <div>
                      <h4 className="font-sans text-xs font-bold text-slate-700 uppercase tracking-wider">Weekly Compliance Audit Log</h4>
                      <p className="text-[10px] text-slate-400">Verifiably track clinical drug compliance for doctor reporting</p>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-150">
                            <th className="pb-2 font-sans text-[10px] font-bold text-slate-400 uppercase tracking-widest">Medication Name</th>
                            {[4, 3, 2, 1, 0].map((offset) => {
                              const d = new Date(Date.now() - offset * 24 * 3600 * 1000);
                              return (
                                <th key={offset} className="pb-2 text-center font-sans text-[10px] font-bold text-slate-400 capitalize">
                                  {d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {medications.map((med) => (
                            <tr key={med.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/40">
                              <td className="py-2.5 font-sans text-xs font-bold text-slate-700">{med.name}</td>
                              {[4, 3, 2, 1, 0].map((offset) => {
                                const dayStr = new Date(Date.now() - offset * 24 * 3600 * 1000).toISOString().split('T')[0];
                                const hasRecord = med.history?.some((h: any) => h.date === dayStr && h.taken);
                                return (
                                  <td key={offset} className="py-2.5 text-center">
                                    <span 
                                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold font-mono ${
                                        hasRecord 
                                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                                          : 'bg-slate-100 text-slate-400 border border-slate-200'
                                      }`}
                                    >
                                      {hasRecord ? "✓" : "-"}
                                    </span>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT COLUMN: REVIEWS */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-slate-50 border border-slate-150 rounded-2xl p-4">
                  <h3 className="font-sans text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-cyan-600" />
                    Clinician Medication Log Summary
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Summary of prescriptions authorized dynamically</p>
                </div>

                <div className="space-y-3">
                  {loadingMedications ? (
                    <div className="py-6 text-center text-slate-400">Loading prescription plans...</div>
                  ) : medications.length === 0 ? (
                    <div className="text-center p-6 bg-slate-50 rounded-2xl text-xs text-slate-400 font-sans border border-slate-100">
                      No active medical logs. Click add above to record prescriptions.
                    </div>
                  ) : (
                    medications.map((med) => (
                      <div key={med.id} className="bg-white border border-slate-150 rounded-2xl p-4 hover:border-slate-300 transition relative">
                        <button
                          type="button"
                          onClick={() => handleDeleteMedication(med.id)}
                          className="absolute top-3.5 right-3.5 text-slate-400 hover:text-rose-600 transition p-1 hover:bg-slate-50 rounded-lg cursor-pointer"
                          title="Discontinue Medication prescription"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                        <div className="space-y-1 pr-6">
                          <h4 className="font-sans text-xs font-bold text-slate-800">{med.name}</h4>
                          <table className="w-full text-left border-collapse text-[11px] text-slate-500 font-sans mt-2 space-y-1">
                            <tbody>
                              <tr>
                                <td className="py-0.5 font-bold text-slate-400 pr-2 font-mono text-[9px] tracking-wider">DOSAGE:</td>
                                <td className="py-0.5 font-mono text-slate-700">{med.dosage}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 font-bold text-slate-400 pr-2 font-mono text-[9px] tracking-wider">FREQUENCY:</td>
                                <td className="py-0.5 text-slate-700">{med.frequency}</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 font-bold text-slate-400 pr-2 font-mono text-[9px] tracking-wider">TIMING:</td>
                                <td className="py-0.5 text-slate-700">{med.timeOfDay} ({med.reminderTime})</td>
                              </tr>
                              <tr>
                                <td className="py-0.5 font-bold text-slate-400 pr-2 font-mono text-[9px] tracking-wider">START DATE:</td>
                                <td className="py-0.5 font-mono text-slate-700">{med.startDate}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="bg-cyan-50/40 border border-cyan-100 rounded-2xl p-4 space-y-2.5">
                  <h4 className="font-sans text-xs font-bold text-cyan-800 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-cyan-600 shrink-0" /> Smart Integration Notice
                  </h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed font-sans">
                    Your dynamic compliance stats are shared directly with Acadian hospital physicians during remote consultations. Make sure to log any PRN doses to allow accurate medicine adjustments.
                  </p>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
      
      {activeTelehealthAppt && (
        <TelehealthWaitingRoom
          appointment={activeTelehealthAppt}
          onClose={() => setActiveTelehealthAppt(null)}
        />
      )}

      {showForwardModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-150 shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            <button
              onClick={() => setShowForwardModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition p-1 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <span className="p-2 bg-emerald-55 border border-emerald-100 rounded-xl">
                <MessageSquare className="h-5 w-5 text-emerald-600 animate-pulse" />
              </span>
              <div>
                <h3 className="font-sans text-base font-extrabold text-slate-850">Acadian Customer Support Forwarder</h3>
                <p className="text-xs text-slate-400">Generate and forward automatic verification care passes containing your category and payment details</p>
              </div>
            </div>

            {/* Category selection */}
            <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-xl mb-4 text-center">
              <button
                type="button"
                onClick={() => setForwardCategory('appointment')}
                className={`py-2 px-1 text-[11px] font-bold font-sans rounded-lg transition-all cursor-pointer ${
                  forwardCategory === 'appointment'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-850'
                }`}
              >
                Consultations
              </button>
              <button
                type="button"
                onClick={() => setForwardCategory('guide')}
                className={`py-2 px-1 text-[11px] font-bold font-sans rounded-lg transition-all cursor-pointer ${
                  forwardCategory === 'guide'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-850'
                }`}
              >
                Care Guides
              </button>
              <button
                type="button"
                onClick={() => setForwardCategory('general')}
                className={`py-2 px-1 text-[11px] font-bold font-sans rounded-lg transition-all cursor-pointer ${
                  forwardCategory === 'general'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-850'
                }`}
              >
                General Assist
              </button>
            </div>

            {/* Dropdown item checklist selection depending on category */}
            <div className="mb-4">
              {forwardCategory === 'appointment' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-sans">
                    Select Your Specific Consultation Block:
                  </label>
                  {appointments.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                      No registered appointments found. Switch tabs above to make general queries.
                    </div>
                  ) : (
                    <select
                      value={selectedForwardItemId}
                      onChange={(e) => setSelectedForwardItemId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 px-3 text-xs bg-white focus:outline-none focus:border-emerald-600 cursor-pointer font-sans text-slate-700 font-medium"
                    >
                      {appointments.map((appt) => (
                        <option key={appt.id} value={appt.id}>
                          {appt.doctorName} ({appt.specialty}) — {appt.date} ({appt.timeSlot}) [Paid: ${appt.paymentAmount}] ({appt.paymentStatus || 'unpaid'})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {forwardCategory === 'guide' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 font-sans">
                    Select Your Personal Advisory Guide Dossier:
                  </label>
                  {guides.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">
                      No custom health guides compiled yet. Visit "Personal Advisory Guides" tab to formulate one.
                    </div>
                  ) : (
                    <select
                      value={selectedForwardItemId}
                      onChange={(e) => setSelectedForwardItemId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 px-3 text-xs bg-white focus:outline-none focus:border-emerald-600 cursor-pointer font-sans text-slate-700 font-medium"
                    >
                      {guides.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.tierName} formulated by {g.doctorName} — ${g.price} ({g.paymentStatus || 'unpaid'})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {forwardCategory === 'general' && (
                <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 text-[11px] text-slate-500 leading-normal">
                  📌 <strong>Overview Dispatch:</strong> Automatically exports your generic patient file characteristics, DOB, and registered insurance details to expedite handoff with a live customer care assistant.
                </div>
              )}
            </div>

            {/* Compiled pass pre-formatted block */}
            <div className="flex-1 overflow-y-auto mb-4 bg-slate-950 text-emerald-400 rounded-xl p-4 font-mono text-[10px] space-y-1.5 leading-relaxed tracking-wide shadow-inner max-h-[220px] border border-slate-800">
              <div className="flex justify-between items-center text-[9px] text-slate-500 border-b border-slate-800/80 pb-1.5 mb-2 font-sans font-bold">
                <span>DIGITAL VERIFIABLE PAYLOAD PASS</span>
                <span className="text-emerald-500 animate-pulse flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                  READY TO FORWARD
                </span>
              </div>
              <pre className="whitespace-pre-wrap font-mono select-all">{generateForwardPayload()}</pre>
            </div>

            {/* Actions for forwarding */}
            <div className="space-y-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyToClipboard}
                className="w-full py-2 px-3 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer font-sans"
              >
                {copiedMessage ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600 stroke-[3px]" />
                    <span className="text-emerald-700">Digital Pass Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4 text-slate-500" />
                    <span>Copy Care Pass Details</span>
                  </>
                )}
              </button>

              <div className="grid gap-3 sm:grid-cols-2">
                <a
                  href={`https://wa.me/15795660479?text=${encodeURIComponent(generateForwardPayload())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 p-3 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white rounded-xl shadow-md transition font-bold text-xs uppercase tracking-wider text-center cursor-pointer font-sans"
                >
                  <MessageSquare className="h-4 w-4" />
                  Forward via WhatsApp
                </a>

                <a
                  href={`mailto:acadianmc@gmail.com?subject=${encodeURIComponent(
                    `Acadian Support Pass: ${user.displayName || 'Patient'}`
                  )}&body=${encodeURIComponent(generateForwardPayload())}`}
                  className="flex items-center justify-center gap-2 p-3 bg-cyan-600 hover:bg-cyan-700 active:scale-[0.99] text-white rounded-xl shadow-md transition font-bold text-xs uppercase tracking-wider text-center cursor-pointer font-sans"
                >
                  <Send className="h-4 w-4" />
                  Forward via Email
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
