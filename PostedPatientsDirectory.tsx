import React from 'react';
import { 
  ShieldAlert, 
  Stethoscope, 
  User, 
  Trash2, 
  PlusCircle, 
  Mail, 
  MessageCircle, 
  CheckCircle,
  FileSpreadsheet,
  Image as ImageIcon,
  UserCheck,
  Calendar,
  Sparkles,
  Search,
  Upload,
  ArrowRight,
  ChevronRight,
  CreditCard,
  Clock,
  Check,
  DollarSign,
  AlertCircle
} from 'lucide-react';
import { PatientUser, PostedPatient, Appointment, AdvisoryGuide } from '../types';
import { SPECIALISTS } from '../doctorsData';
import { dbLocal } from '../firebase';

interface AdminPortalProps {
  user: PatientUser | null;
  onNavigate: (view: 'home' | 'portal' | 'book' | 'posted-patients' | 'admin') => void;
}

const SAMPLE_PATIENT_AVATARS = [
  { name: "Senior Female Care", url: "https://www.shutterstock.com/image-photo/happy-mature-middle-aged-woman-260nw-1325627858.jpg" },
  { name: "Adult Male Patient", url: "https://media.sciencephoto.com/f0/20/55/29/f0205529-800px-wm.jpg" },
  { name: "Youth Pediatric Care", url: "https://reddymedicalgroup.com/wp-content/uploads/2024/03/AdobeStock_606494893-1920w.webp" },
  { name: "Adult Female Patient", url: "https://www.shutterstock.com/image-photo/male-doctor-changing-neck-bandage-600nw-2676010977.jpg" },
  { name: "Infant Care Ward", url: "https://www.mamabamboo.com/cdn/shop/articles/nicu.png?v=1687383338" },
  { name: "Senior Male Case", url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRustTDmMBeaIy6NhEUXjfVPo_n27o1dLwEzQ&s" }
];

export default function AdminPortal({ user, onNavigate }: AdminPortalProps) {
  const isAdmin = !!(user && (user.email === 'worldmuzik01@gmail.com' || (user as any).role === 'admin'));

  // Core board lists state
  const [patients, setPatients] = React.useState<PostedPatient[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);

  // Form states matching client expectations
  const [formName, setFormName] = React.useState<string>("");
  const [formAge, setFormAge] = React.useState<string>("");
  const [formGender, setFormGender] = React.useState<string>("Male");
  const [formCondition, setFormCondition] = React.useState<string>("");
  const [formDescription, setFormDescription] = React.useState<string>("");
  const [formDoctorId, setFormDoctorId] = React.useState<string>("doc_1");
  const [formDocEmail, setFormDocEmail] = React.useState<string>("");
  const [formDocWhatsapp, setFormDocWhatsapp] = React.useState<string>("");
  
  // Patient Image Specific states
  const [uploadMethod, setUploadMethod] = React.useState<'preset' | 'file'>('preset');
  const [selectedPresetUrl, setSelectedPresetUrl] = React.useState<string>(SAMPLE_PATIENT_AVATARS[0].url);
  const [customFileBase64, setCustomFileBase64] = React.useState<string>("");
  const [fileError, setFileError] = React.useState<string>("");

  const [searchQuery, setSearchQuery] = React.useState<string>("");

  // Status message
  const [statusMessage, setStatusMessage] = React.useState<{type: 'success' | 'error', text: string} | null>(null);

  // Auto-fill physician email + whatsapp on doctor selection
  React.useEffect(() => {
    const selectedDoc = SPECIALISTS.find(d => d.id === formDoctorId);
    if (selectedDoc) {
      setFormDocEmail("acadianmc@gmail.com");
      setFormDocWhatsapp("+15795660479");
    }
  }, [formDoctorId]);

  // Fetch active posted cases
  const fetchPostedPatients = async () => {
    setLoading(true);
    try {
      let apiPatients: PostedPatient[] = [];
      const response = await fetch('/api/posted-patients');
      if (response.ok) {
        apiPatients = await response.json();
      }

      // Sync/Fetch from persistent Firestore collection
      const localData = await dbLocal.getCollectionDocs('posted_patients');
      const firestorePatients = localData.docs.map(doc => doc.data() as PostedPatient);

      // Merge both lists safely, ensuring no duplicate IDs
      const mergedMap = new Map<string, PostedPatient>();

      // Load Firestore patients first
      for (const p of firestorePatients) {
        mergedMap.set(p.id, p);
      }
      // Overwrite or append with API patients
      for (const p of apiPatients) {
        mergedMap.set(p.id, p);
      }

      const merged = Array.from(mergedMap.values());
      // Sort newest first
      merged.sort((a, b) => b.createdAt - a.createdAt);
      setPatients(merged);
    } catch (err) {
      console.warn("Standby fetching, falling back to local database mirroring", err);
      const localData = await dbLocal.getCollectionDocs('posted_patients');
      const formatted = localData.docs.map(doc => doc.data() as PostedPatient);
      formatted.sort((a, b) => b.createdAt - a.createdAt);
      setPatients(formatted);
    } finally {
      setLoading(false);
    }
  };

  // Tab control & WhatsApp Payments
  const [adminTab, setAdminTab] = React.useState<'cases' | 'payments' | 'emails'>('cases');
  const [appointments, setAppointments] = React.useState<Appointment[]>([]);
  const [loadingPayments, setLoadingPayments] = React.useState<boolean>(false);
  const [vetAppointments, setVetAppointments] = React.useState<any[]>([]);
  const [loadingVetPayments, setLoadingVetPayments] = React.useState<boolean>(false);
  
  const [guides, setGuides] = React.useState<AdvisoryGuide[]>([]);
  const [loadingGuides, setLoadingGuides] = React.useState<boolean>(false);
  const [paymentsSubTab, setPaymentsSubTab] = React.useState<'pending' | 'appointments' | 'veterinary' | 'guides'>('pending');

  const [sentEmails, setSentEmails] = React.useState<any[]>([]);
  const [loadingEmails, setLoadingEmails] = React.useState<boolean>(false);
  const [selectedEmail, setSelectedEmail] = React.useState<any | null>(null);

  // Read Firebase trigger confirmation email logs from db 
  const fetchSentEmails = async () => {
    setLoadingEmails(true);
    try {
      const localData = await dbLocal.getCollectionDocs("sent_emails");
      const formatted = localData.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          ...d
        };
      });
      // Sort newest sent email first
      formatted.sort((a, b) => (b.sentAt || 0) - (a.sentAt || 0));
      setSentEmails(formatted);
    } catch (err) {
      console.error("Failed to sync Firebase email trigger registry", err);
    } finally {
      setLoadingEmails(false);
    }
  };

  // Fetch active custom guides
  const fetchGuides = async () => {
    setLoadingGuides(true);
    try {
      const res = await fetch("/api/guides");
      if (res.ok) {
        const data = await res.json();
        setGuides(data);
      }
    } catch (e) {
      console.error("Failed to fetch custom clinical guides on admin side", e);
    } finally {
      setLoadingGuides(false);
    }
  };

  const handleVerifyGuidePayment = async (guideId: string) => {
    try {
      const res = await fetch("/api/guides/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guideId })
      });
      if (res.ok) {
        setStatusMessage({ type: 'success', text: `Clinical Guide ${guideId} payment marked as VERIFIED.` });
        fetchGuides();
      } else {
        throw new Error("Server rejected verification");
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to verify guide payment: ${err}` });
    }
  };

  const handleApproveGuidePayment = async (guideId: string) => {
    try {
      const res = await fetch("/api/guides/approve-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guideId })
      });
      if (res.ok) {
        setStatusMessage({ type: 'success', text: `Clinical Guide ${guideId} payment marked as APPROVED / PAID.` });
        fetchGuides();
      } else {
        throw new Error("Server rejected payment approval");
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to approve guide payment: ${err}` });
    }
  };

  const handleApproveGuideConsultation = async (guideId: string) => {
    try {
      const res = await fetch("/api/guides/approve-consultation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guideId })
      });
      if (res.ok) {
        setStatusMessage({ type: 'success', text: `Clinical Guide ${guideId} has been APPROVED for patient access.` });
        fetchGuides();
      } else {
        throw new Error("Server rejected guide approval");
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to approve guide: ${err}` });
    }
  };

  // Fetch active veterinary appointments to audit manual payments
  const fetchVetAppointments = async () => {
    setLoadingVetPayments(true);
    try {
      const res = await dbLocal.getCollectionDocs("veterinary_appointments");
      const list = res.docs.map(doc => doc.data());
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setVetAppointments(list);
    } catch (err) {
      console.warn("Standby fetching veterinary appointments, falling back to local database mirroring", err);
    } finally {
      setLoadingVetPayments(false);
    }
  };

  const handleVerifyVetPayment = async (apptId: string) => {
    try {
      const appt = vetAppointments.find(a => a.id === apptId);
      if (!appt) return;
      const updated = {
        ...appt,
        paymentStatus: 'verified',
        updatedAt: Date.now()
      };
      await dbLocal.setDoc("veterinary_appointments", apptId, updated);
      
      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: appt.userId,
        title: "🐾 Pet Payment Verified",
        message: `Your manual payment for treating your ${appt.animalType} has been verified by the veterinary supervisor. Approval pending.`,
        type: "billing",
        read: false,
        createdAt: Date.now()
      });

      setStatusMessage({ type: 'success', text: `Veterinary Appointment ${apptId} payment marked as VERIFIED.` });
      fetchVetAppointments();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to verify payment: ${err}` });
    }
  };

  const handleApproveVetPayment = async (apptId: string) => {
    try {
      const appt = vetAppointments.find(a => a.id === apptId);
      if (!appt) return;
      const updated = {
        ...appt,
        paymentStatus: 'paid',
        updatedAt: Date.now()
      };
      await dbLocal.setDoc("veterinary_appointments", apptId, updated);

      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: appt.userId,
        title: "🐾 Pet Payment Cleared",
        message: `Your payment has been fully approved. Your companion species checkup space is now certified and confirmed.`,
        type: "billing",
        read: false,
        createdAt: Date.now()
      });

      setStatusMessage({ type: 'success', text: `Veterinary Appointment ${apptId} payment marked as APPROVED / PAID.` });
      fetchVetAppointments();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to approve payment: ${err}` });
    }
  };

  const handleApproveVetConsultation = async (apptId: string) => {
    try {
      const appt = vetAppointments.find(a => a.id === apptId);
      if (!appt) return;
      
      const updated = {
        ...appt,
        status: 'scheduled',
        updatedAt: Date.now()
      };
      await dbLocal.setDoc("veterinary_appointments", apptId, updated);

      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: appt.userId,
        title: "🐾 Pet Consultation Approved & Booked",
        message: `Your consultation with ${appt.veterinarianName} has been officially approved. Check patient logs!`,
        type: "appointment",
        read: false,
        createdAt: Date.now()
      });

      setStatusMessage({ type: 'success', text: `Veterinary Appointment ${apptId} consultation has been APPROVED and successfully scheduled.` });
      fetchVetAppointments();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to approve consultation: ${err}` });
    }
  };

  // Fetch active appointments to audit manual payments
  const fetchAppointments = async () => {
    setLoadingPayments(true);
    try {
      const res = await dbLocal.getCollectionDocs("appointments");
      const list = res.docs.map(doc => doc.data() as Appointment);
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setAppointments(list);
    } catch (err) {
      console.warn("Standby fetching appointments, falling back to local database mirroring", err);
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleVerifyPayment = async (apptId: string) => {
    try {
      const appt = appointments.find(a => a.id === apptId);
      if (!appt) return;
      const updated: Appointment = {
        ...appt,
        paymentStatus: 'verified',
        updatedAt: Date.now()
      };
      await dbLocal.setDoc("appointments", apptId, updated);
      
      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: appt.userId,
        title: "Payment Successfully Verified",
        message: `Your WhatsApp manual payment of $${appt.paymentAmount} has been verified by the billing supervisor. Release clearance pending.`,
        type: "billing",
        read: false,
        createdAt: Date.now()
      });

      setStatusMessage({ type: 'success', text: `Appointment ${apptId} payment marked as VERIFIED.` });
      fetchAppointments();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to verify payment: ${err}` });
    }
  };

  const handleApprovePayment = async (apptId: string) => {
    try {
      const appt = appointments.find(a => a.id === apptId);
      if (!appt) return;
      const updated: Appointment = {
        ...appt,
        paymentStatus: 'paid',
        updatedAt: Date.now()
      };
      await dbLocal.setDoc("appointments", apptId, updated);

      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: appt.userId,
        title: "Payment Cleared & Approved",
        message: `Your payment has been fully approved. Your consultation slot is now certified and confirmed.`,
        type: "billing",
        read: false,
        createdAt: Date.now()
      });

      setStatusMessage({ type: 'success', text: `Appointment ${apptId} payment marked as APPROVED / PAID.` });
      fetchAppointments();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to approve payment: ${err}` });
    }
  };

  const handleApproveConsultation = async (apptId: string) => {
    try {
      const appt = appointments.find(a => a.id === apptId);
      if (!appt) return;
      
      const updated: Appointment = {
        ...appt,
        status: 'scheduled',
        updatedAt: Date.now()
      };
      await dbLocal.setDoc("appointments", apptId, updated);

      const alertId = `notif_${Math.random().toString(36).substr(2, 9)}`;
      await dbLocal.setDoc("notifications", alertId, {
        id: alertId,
        userId: appt.userId,
        title: "Consultation Approved & Booked",
        message: `Your consultation with ${appt.doctorName} has been officially approved. You can see successfully booked consultants in your medical folder!`,
        type: "appointment",
        read: false,
        createdAt: Date.now()
      });

      setStatusMessage({ type: 'success', text: `Appointment ${apptId} consultation has been APPROVED and successfully scheduled.` });
      fetchAppointments();
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: `Failed to approve consultation: ${err}` });
    }
  };

  // Real-time Live Detector: Periodically sync pending cases and booked appointments every 5 seconds
  React.useEffect(() => {
    if (!isAdmin) return;

    // Initial fetch
    if (adminTab === 'cases') {
      fetchPostedPatients();
    } else if (adminTab === 'payments') {
      fetchAppointments();
      fetchVetAppointments();
      fetchGuides();
    } else if (adminTab === 'emails') {
      fetchSentEmails();
    }

    const intervalId = setInterval(() => {
      if (adminTab === 'cases') {
        fetchPostedPatients();
      } else if (adminTab === 'payments') {
        fetchAppointments();
        fetchVetAppointments();
        // Skip guides and emails for performance, focus on booked appointments
      }
    }, 5000); // 5 seconds polling rate for live updates

    return () => clearInterval(intervalId);
  }, [isAdmin, adminTab]);

  // Handle local file uploaded and convert to Base64 string safely
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError("");
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.2 * 1024 * 1024) { // limit 1.2MB for secure emulated storage
        setFileError("File exceeds 1.2MB size limit. Please choose a smaller medical reference snapshot.");
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomFileBase64(reader.result as string);
      };
      reader.onerror = () => {
        setFileError("Failed to serialize image file properly.");
      };
      reader.readAsDataURL(file);
    }
  };

  // Submit new active physician case profile
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!formName.trim() || !formCondition.trim()) {
      setStatusMessage({ type: 'error', text: "Initials & target condition are of absolute necessity." });
      return;
    }

    const assignedDoc = SPECIALISTS.find(d => d.id === formDoctorId);
    const assignedDocName = assignedDoc ? assignedDoc.name : "Dr. Acadian Practitioner";

    // Final patient image URL (Base64 string or verified stock preset URL)
    const activePatientImageUrl = uploadMethod === 'file' && customFileBase64
      ? customFileBase64
      : selectedPresetUrl;

    const payload = {
      patientName: formName,
      age: Number(formAge) || 40,
      gender: formGender,
      condition: formCondition,
      description: formDescription,
      doctorName: assignedDocName,
      doctorEmail: formDocEmail || "acadianmc@gmail.com",
      doctorWhatsapp: formDocWhatsapp || "+15795660479",
      imageUrl: activePatientImageUrl
    };

    try {
      const response = await fetch('/api/posted-patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const createdObj = await response.json();
        
        // Save locally to fallback index structure too for extreme durability
        await dbLocal.setDoc('posted_patients', createdObj.id, createdObj);

        setStatusMessage({ 
          type: 'success', 
          text: `Clinical case profile for "${formName}" published cleanly with active biometric patient photo!` 
        });

        // Clear values
        setFormName("");
        setFormAge("");
        setFormDescription("");
        setFormCondition("");
        setCustomFileBase64("");

        fetchPostedPatients();
      } else {
        setStatusMessage({ type: 'error', text: 'Server rejected patient recording guidelines.' });
      }
    } catch (err) {
      // Offline fallback saving directly to local emulated storage structured files
      const newId = 'pat_reg_' + Math.random().toString(36).substr(2, 9);
      const offlineDoc: PostedPatient = {
        id: newId,
        patientName: payload.patientName,
        age: payload.age,
        gender: payload.gender,
        condition: payload.condition,
        description: payload.description,
        status: 'open',
        doctorName: payload.doctorName,
        doctorEmail: payload.doctorEmail,
        doctorWhatsapp: payload.doctorWhatsapp,
        imageUrl: payload.imageUrl,
        createdAt: Date.now()
      };

      await dbLocal.setDoc('posted_patients', newId, offlineDoc);
      setStatusMessage({ type: 'success', text: 'Case published locally successfully (Offline Emulated Secure Fallback)' });
      
      setFormName("");
      setFormAge("");
      setFormDescription("");
      setFormCondition("");
      setCustomFileBase64("");

      fetchPostedPatients();
    }
  };

  // Delete/Cleanup direct lead
  const handleDeletePost = async (patientId: string) => {
    try {
      // Direct, secure document deletion via our dbLocal helper
      await dbLocal.deleteDoc('posted_patients', patientId);

      setPatients(prev => prev.filter(p => p.id !== patientId));
      setStatusMessage({ type: 'success', text: "Posted patient profile was cleaned up from active servers." });
    } catch (err) {
      console.error("Wipe failed:", err);
      setStatusMessage({ type: 'error', text: "Critical: Database rejected patient profile deletion. Validate permission metrics." });
    }
  };

  if (!isAdmin) {
    return (
      <div id="admin-restrict" className="mx-auto max-w-xl px-4 py-20 text-center space-y-6 animate-in fade-in duration-300">
        <div className="mx-auto h-16 w-16 rounded-3xl bg-rose-50 flex items-center justify-center text-rose-600 border border-rose-100">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <span className="text-rose-600 font-mono text-[10px] font-bold uppercase tracking-widest bg-rose-50 px-3 py-1 rounded-full">
            Security Exception
          </span>
          <h1 className="font-sans text-3xl font-bold tracking-tight text-slate-800">
            Access Refused
          </h1>
          <p className="font-sans text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            The Acadian Parkway Management Console restricts entry exclusively to certified clinical supervisors. Your authenticated credentials are not cleared to bypass this gateway.
          </p>
        </div>
        <div className="flex gap-2 justify-center pt-2">
          <button
            onClick={() => onNavigate('home')}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-250 text-slate-700 text-xs font-bold uppercase tracking-wider rounded-xl transition"
          >
            Go Back Home
          </button>
          <button
            onClick={() => onNavigate('posted-patients')}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition shadow-md shadow-cyan-100"
          >
            Verify Connection Board
          </button>
        </div>
      </div>
    );
  }

  // Filter posted cases for quick search
  const filteredPatients = patients.filter(p => 
    p.patientName.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.condition.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.doctorName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getAdminSystemNotifications = () => {
    const list: { id: string, type: 'info' | 'warning' | 'success', text: string, time: string, actionLabel?: string, actionSubTab?: 'pending' | 'appointments' | 'veterinary' | 'guides' }[] = [];

    appointments.forEach(appt => {
      if (appt.status === 'pending_approval') {
        list.push({
          id: `na_${appt.id}_appr`,
          type: 'warning',
          text: `Consultation with ${appt.doctorName} for patient ${appt.patientName} is awaiting administrative clinical clearance.`,
          time: `${appt.date} • ${appt.timeSlot}`,
          actionLabel: "Clear Consultation",
          actionSubTab: 'appointments'
        });
      }
      if (appt.paymentStatus === 'pending_whatsapp') {
        list.push({
          id: `na_${appt.id}_pay`,
          type: 'info',
          text: `${appt.patientName} submitted booking co-pay proof of $${appt.paymentAmount} via WhatsApp.`,
          time: "Awaiting Verification",
          actionLabel: "Verify Receipt",
          actionSubTab: 'pending'
        });
      }
    });

    vetAppointments.forEach(appt => {
      if (appt.status === 'pending_approval') {
        list.push({
          id: `vet_na_${appt.id}_appr`,
          type: 'warning',
          text: `🐾 Vet slot with ${appt.veterinarianName} for pet (${appt.animalType}) owned by ${appt.patientName} is awaiting administrative clearance.`,
          time: `${appt.date} • ${appt.timeSlot}`,
          actionLabel: "Clear Vet Visit",
          actionSubTab: 'veterinary'
        });
      }
      if (appt.paymentStatus === 'pending_whatsapp') {
        list.push({
          id: `vet_na_${appt.id}_pay`,
          type: 'info',
          text: `🐾 Owns ${appt.animalType} submitted veterinary checkup fee proof of $${appt.estimatedCost || appt.paymentAmount || 150} via WhatsApp.`,
          time: "Awaiting Verification",
          actionLabel: "Verify Pet Fee",
          actionSubTab: 'pending'
        });
      }
    });

    guides.forEach(gd => {
      if (gd.paymentStatus === 'pending_whatsapp') {
        list.push({
          id: `ng_${gd.id}_pay`,
          type: 'info',
          text: `${gd.patientName} supplied Advisory Guide receipt verification request for $${gd.price}.`,
          time: "Awaiting Verification",
          actionLabel: "Verify Guide Fee",
          actionSubTab: 'pending'
        });
      }
      if (gd.paymentStatus === 'paid' && gd.status !== 'approved') {
        list.push({
          id: `ng_${gd.id}_appr`,
          type: 'warning',
          text: `Advisory Guide dossier compiled for ${gd.patientName} requires direct clinician validation & diagnostic release.`,
          time: "Awaiting approval",
          actionLabel: "Release Guide",
          actionSubTab: 'guides'
        });
      }
    });

    return list;
  };

  return (
    <div id="admin-portal-dashboard" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-10 animate-in fade-in duration-300 font-sans">
      
      {/* Title banner */}
      <div className="bg-slate-900 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden border border-slate-850 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1.5 relative z-10">
          <span className="text-[10px] uppercase tracking-widest font-mono font-bold text-cyan-400 bg-cyan-950/80 px-2.5 py-0.5 rounded border border-cyan-800/50">
            Hospital Administration Panel (Secure)
          </span>
          <h1 className="font-sans text-2xl md:text-3xl font-extrabold tracking-tight">
            Acadian Clinician Control Console
          </h1>
          <p className="font-sans text-xs text-slate-300 max-w-xl leading-relaxed">
            Register and publish ongoing specialist cases, attach audited digital patient imagery, configure physician helpline route redirects, and keep active checkups running safely.
          </p>
        </div>

        <button
          onClick={() => onNavigate('posted-patients')}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-cyan-650 hover:bg-cyan-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition shadow-md shadow-cyan-900 shrink-0 cursor-pointer text-center"
        >
          Check Connection Board
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Automated Dashboard Notification System for Admin Approval Management */}
      {getAdminSystemNotifications().length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 md:p-6 space-y-3.5 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center justify-between border-b border-amber-100 pb-3">
            <div className="flex items-center space-x-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                Live Approvals & Clearance Queue ({getAdminSystemNotifications().length})
              </h3>
            </div>
            <p className="text-[10px] font-mono text-amber-600 font-bold uppercase tracking-wider">Automated Admin Alerts</p>
          </div>
          <div className="grid gap-3.5 max-h-[220px] overflow-y-auto pr-1">
            {getAdminSystemNotifications().map((notif) => (
              <div key={notif.id} className="flex justify-between items-center bg-white border border-amber-100 p-3 rounded-xl shadow-sm hover:border-amber-250 transition-all text-xs gap-4">
                <div className="flex items-start gap-2.5">
                  <div className={`p-1 rounded-lg shrink-0 mt-0.5 ${notif.type === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-cyan-530 text-cyan-650'}`}>
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 leading-normal">{notif.text}</p>
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">{notif.time}</span>
                  </div>
                </div>
                {notif.actionLabel && (
                  <button
                    onClick={() => {
                      setAdminTab('payments');
                      if (notif.actionSubTab) {
                        setPaymentsSubTab(notif.actionSubTab);
                      }
                      setTimeout(() => {
                        const target = document.getElementById('admin-portal-dashboard');
                        if (target) target.scrollIntoView({ behavior: 'smooth' });
                      }, 100);
                    }}
                    className="shrink-0 bg-amber-550 hover:bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-all shadow-sm cursor-pointer"
                  >
                    {notif.actionLabel} →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-150 pb-px gap-6 overflow-x-auto">
        <button
          onClick={() => setAdminTab('cases')}
          className={`pb-3 text-sm font-sans font-bold transition flex items-center gap-2 relative cursor-pointer shrink-0 ${
            adminTab === 'cases' ? 'text-cyan-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Stethoscope className="h-4 w-4 text-cyan-600" />
          <span>Specialist & Case Registry</span>
          {adminTab === 'cases' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-600 rounded-full animate-in fade-in duration-200"></span>
          )}
        </button>

        <button
          onClick={() => setAdminTab('payments')}
          className={`pb-3 text-sm font-sans font-bold transition flex items-center gap-2 relative cursor-pointer shrink-0 ${
            adminTab === 'payments' ? 'text-cyan-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          <span>WhatsApp Payments Desk</span>
          {appointments.filter(a => a.paymentStatus === 'pending_whatsapp').length > 0 && (
            <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
          )}
          {adminTab === 'payments' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-600 rounded-full animate-in fade-in duration-200"></span>
          )}
        </button>

        <button
          onClick={() => setAdminTab('emails')}
          className={`pb-3 text-sm font-sans font-bold transition flex items-center gap-2 relative cursor-pointer shrink-0 ${
            adminTab === 'emails' ? 'text-cyan-600' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Mail className="h-4 w-4 text-indigo-600" />
          <span>Firebase Trigger Mail Registry</span>
          {sentEmails.length > 0 && (
            <span className="px-1.5 py-0.2 bg-indigo-50 text-[9px] text-indigo-600 border border-indigo-100 rounded-full font-bold">
              {sentEmails.length}
            </span>
          )}
          {adminTab === 'emails' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cyan-600 rounded-full animate-in fade-in duration-200"></span>
          )}
        </button>
      </div>

      {adminTab === 'cases' && (
        <div className="grid gap-8 lg:grid-cols-12 items-start">
        
        {/* LEFT COLUMN: ACTIVE CASE CREATION FORM WITH IMAGE UPLOADING */}
        <div className="lg:col-span-7 bg-white border border-slate-100 shadow-xl rounded-2xl p-6 md:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-cyan-600" />
              Register Doctor's Active Case
            </h2>
            <p className="text-xs text-slate-400 font-sans">
              Provide necessary patient credentials, diagnosis descriptions, and secure clinical medical photos.
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-5 font-sans">
            
            {statusMessage && (
              <div className={`p-4 rounded-xl border text-xs font-semibold ${
                statusMessage.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                  : 'bg-rose-50 border-rose-100 text-rose-800'
              }`}>
                {statusMessage.text}
              </div>
            )}

            {/* Demographics field */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Patient Initials or Alias name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Patient H. G. or Mary Joe"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-800 border border-slate-200 rounded-xl focus:ring-1 focus:ring-cyan-500/30 focus:border-cyan-500/80 focus:outline-none focus:bg-slate-50/10 transition-all font-sans"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Patient Biological Age
                </label>
                <input
                  type="number"
                  placeholder="Yrs"
                  value={formAge}
                  onChange={(e) => setFormAge(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-slate-800 border border-slate-200 rounded-xl focus:ring-1 focus:ring-cyan-500/30 focus:border-cyan-500/80 focus:outline-none focus:bg-slate-50/10 transition-all font-sans"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  biological Gender
                </label>
                <select
                  value={formGender}
                  onChange={(e) => setFormGender(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs text-slate-800 border border-slate-200 rounded-xl bg-white focus:ring-1 focus:ring-cyan-500/30 focus:border-cyan-500/80 focus:outline-none transition-all font-sans"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Non-disclosed / Other</option>
                </select>
              </div>

              {/* Attending doctor */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Assigned Attending Specialist
                </label>
                <select
                  value={formDoctorId}
                  onChange={(e) => setFormDoctorId(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs text-slate-800 border border-slate-200 rounded-xl bg-white focus:ring-1 focus:ring-cyan-500/30 focus:border-cyan-500/80 focus:outline-none transition-all font-sans"
                >
                  {SPECIALISTS.map(doc => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({doc.specialty})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Diagnosis headline */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Primary Diagnosis or Diagnostic Clinical Symptom headline
              </label>
              <input
                type="text"
                placeholder="e.g. Chronic Neurological Vertigo Cluster Follow-up"
                value={formCondition}
                onChange={(e) => setFormCondition(e.target.value)}
                className="w-full px-3 py-2.5 text-xs text-slate-800 border border-slate-200 rounded-xl focus:ring-1 focus:ring-cyan-500/30 focus:border-cyan-500/80 focus:outline-none transition-all font-sans"
                required
              />
            </div>

            {/* Case detailed note */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Clinical Case Narrative Description
              </label>
              <textarea
                rows={3}
                placeholder="Disclose details regarding patient symptom history, recommended regular lifestyle diagnostics, and weekly telemetry review guidelines."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs text-slate-850 border border-slate-200 rounded-xl focus:ring-1 focus:ring-cyan-500/30 focus:border-cyan-500/80 focus:outline-none transition-all font-sans"
              />
            </div>

            {/* CLINICAL PATIENT IMAGE UPLOAD BLOCK */}
            <div className="border border-slate-100 rounded-2xl bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-600 block flex items-center gap-1.5 font-mono">
                  <ImageIcon className="h-3.5 w-3.5 text-cyan-500" />
                  Add Patient Clinical Image (Required)
                </span>

                <div className="flex bg-white border border-slate-150 p-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => setUploadMethod('preset')}
                    className={`px-2 py-1 rounded transition ${uploadMethod === 'preset' ? 'bg-cyan-600 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Medical Presets
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadMethod('file')}
                    className={`px-2 py-1 rounded transition ${uploadMethod === 'file' ? 'bg-cyan-600 text-white' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Custom Upload
                  </button>
                </div>
              </div>

              {uploadMethod === 'preset' ? (
                <div className="space-y-3.5">
                  <span className="text-[11px] text-slate-500 block">Select a standard clinical stock avatar representing patient demographic:</span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {SAMPLE_PATIENT_AVATARS.map((avatar, idx) => (
                      <div 
                        key={idx}
                        onClick={() => setSelectedPresetUrl(avatar.url)}
                        className={`cursor-pointer rounded-xl border p-1 bg-white flex flex-col items-center justify-center text-center space-y-1.5 transition overflow-hidden relative ${
                          selectedPresetUrl === avatar.url 
                            ? 'border-cyan-600 bg-cyan-50/10 ring-1 ring-cyan-500' 
                            : 'border-slate-150 hover:border-cyan-300'
                        }`}
                      >
                        <img 
                          src={avatar.url} 
                          alt={avatar.name} 
                          className="h-10 w-10 rounded-full object-cover border border-slate-100"
                        />
                        <span className="text-[9px] font-mono font-medium text-slate-600 block line-clamp-1 truncate w-full">{avatar.name}</span>
                        {selectedPresetUrl === avatar.url && (
                          <div className="absolute top-1 right-1 bg-cyan-600 rounded-full p-0.5 text-white">
                            <CheckCircle className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="border border-dashed border-slate-200 bg-white rounded-xl p-4 text-center space-y-2 relative transition hover:bg-slate-50/30">
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleFileChange}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <Upload className="h-6 w-6 text-slate-400 mx-auto" />
                    <div>
                      <p className="text-xs font-semibold text-slate-700">Drag or click to choose clinical photo</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">JPEG, PNG, support up to 1.2MB sizes.</p>
                    </div>
                  </div>

                  {fileError && (
                    <p className="text-[11px] text-rose-600 font-medium">{fileError}</p>
                  )}

                  {customFileBase64 ? (
                    <div className="flex items-center space-x-3 bg-white p-2 rounded-xl border border-slate-150">
                      <img 
                        src={customFileBase64} 
                        alt="Audited upload preview" 
                        className="h-12 w-12 rounded-lg object-cover border border-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-bold text-slate-700 block truncate">Audited Patient Snapshot Selected</span>
                        <span className="text-[9px] text-emerald-600 font-mono font-semibold uppercase block tracking-wider">Ready for HIPAA vault storage</span>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setCustomFileBase64("")}
                        className="text-slate-400 hover:text-rose-600 px-2 py-1 text-xs font-semibold uppercase tracking-wider"
                      >
                        Wipe
                      </button>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400 italic text-center">No file submitted. Presets fallback will remain active unless uploaded.</p>
                  )}
                </div>
              )}
            </div>

            {/* Helpline redirection routing */}
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <span className="text-[10px] uppercase font-bold tracking-wider text-rose-500 block font-mono">
                Attending Specialist Contact credentials (Direct routing)
              </span>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                    Doctor Secure Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="email"
                      placeholder="physician@acadianclinical.org"
                      value={formDocEmail}
                      onChange={(e) => setFormDocEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs text-slate-800 border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500 transition-all font-sans"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                    Doctor WhatsApp Contact Support
                  </label>
                  <div className="relative">
                    <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. +15551234567"
                      value={formDocWhatsapp}
                      onChange={(e) => setFormDocWhatsapp(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs text-slate-800 border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500 transition-all font-sans"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('posted-patients')}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel / Exit
              </button>
              
              <button
                type="submit"
                className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-md cursor-pointer"
              >
                Publish Case File to Website
              </button>
            </div>

          </form>
        </div>

        {/* RIGHT COLUMN: ACTIVE DIRECTORY INSPECTOR AND DELETION */}
        <div className="lg:col-span-5 bg-white border border-slate-100 shadow-xl rounded-2xl p-6 space-y-6 sticky top-24">
          <div className="flex flex-col gap-2.5 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-sans text-sm font-bold text-slate-850 flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-cyan-600" />
                Active Cases Registered
              </h3>
              <p className="text-[11px] text-slate-450 mt-0.5 font-sans">
                Below shows all published active specialist files currently live on our connection board.
              </p>
            </div>

            {/* Quick search board filter */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Lookup patient or clinician..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8.5 pr-3 py-1.5 text-[11px] border border-slate-200 rounded-lg focus:outline-none text-slate-800 placeholder:text-slate-400 font-sans"
              />
            </div>
          </div>

          <div className="space-y-3.5 overflow-y-auto max-h-[500px]">
            {loading ? (
              <div className="text-center py-10 font-mono text-xs text-slate-450">
                Refreshing secure board logs...
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-slate-150 rounded-xl p-4 text-slate-450">
                <User className="h-7 w-7 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">No patient records loaded</p>
                <p className="text-[10px] mt-0.5">Use the adjacent form registry to publish the first active lead.</p>
              </div>
            ) : (
              filteredPatients.map((pat) => (
                <div 
                  key={pat.id}
                  className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-50/20 transition flex gap-3 relative items-stretch"
                >
                  <img 
                    src={pat.imageUrl || "https://www.shutterstock.com/image-photo/happy-mature-middle-aged-woman-260nw-1325627858.jpg"} 
                    alt={pat.patientName} 
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-xl object-cover border border-white shadow-sm self-start"
                  />

                  <div className="flex-1 min-w-0 flex flex-col justify-between text-xs space-y-1.5">
                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <span className="font-bold font-sans text-slate-800 block truncate leading-snug">
                          {pat.patientName} ({pat.age}y • {pat.gender})
                        </span>
                        
                        <button
                          onClick={() => handleDeletePost(pat.id)}
                          className="p-1 text-slate-300 hover:text-rose-600 hover:bg-white rounded transition absolute top-2 right-2 border border-transparent hover:border-slate-100"
                          title="Revoke posted clinical file"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-[10px] uppercase tracking-wide font-bold text-cyan-600 block leading-none mt-1 font-mono">
                        {pat.condition}
                      </span>
                      
                      <p className="text-[11px] text-slate-450 font-sans line-clamp-1 mt-1 leading-snug">
                        {pat.description}
                      </p>
                    </div>

                    <div className="border-t border-slate-100/80 pt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                      <span>Doctor: <strong>{pat.doctorName.replace("Dr. ", "")}</strong></span>
                      <span className="font-mono bg-white border border-slate-150 rounded px-1.5 py-0.5 flex items-center gap-1">
                        <Sparkles className="h-2.5 w-2.5 text-cyan-600 inline" />
                        {pat.status === 'claimed' ? 'Linked' : 'Open'}
                      </span>
                    </div>
                  </div>

                </div>
              ))
            )}
          </div>
        </div>      </div>
      )}

      {adminTab === 'payments' && (
        <div id="admin-payments-section" className="bg-white border border-slate-100 shadow-xl rounded-2xl p-6 md:p-8 space-y-6 animate-in fade-in duration-205 font-sans">
          <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-emerald-600" />
                WhatsApp Escrow Payments & Consultations Board
              </h2>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Verify and approve co-payments or release schedules for doctor checkups and premium advisory guidelines.
              </p>
            </div>

            <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-xl text-[10px] sm:text-xs font-semibold gap-2 items-center flex-wrap">
              <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-white text-slate-700 shadow-sm rounded-lg flex items-center gap-1 font-bold">
                <Clock className="h-3 w-3 text-amber-500" />
                Appts Pending: <strong className="text-amber-700 font-extrabold">{appointments.filter(a => a.paymentStatus === 'pending_whatsapp').length}</strong>
              </span>
              <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-white text-slate-700 shadow-sm rounded-lg flex items-center gap-1 font-bold">
                <Clock className="h-3 w-3 text-violet-500" />
                Vet Pending: <strong className="text-violet-700 font-extrabold">{vetAppointments.filter(v => v.paymentStatus === 'pending_whatsapp').length}</strong>
              </span>
              <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-white text-slate-700 shadow-sm rounded-lg flex items-center gap-1 font-bold">
                <Check className="h-3 w-3 text-emerald-500" />
                Guides Pending: <strong className="text-emerald-700 font-extrabold">{guides.filter(g => g.paymentStatus === 'pending_manual').length}</strong>
              </span>
            </div>
          </div>

          {statusMessage && (
            <div className={`p-3.5 rounded-xl border text-xs font-semibold ${
              statusMessage.type === 'success' 
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                : 'bg-rose-50 border-rose-100 text-rose-800'
            }`}>
              {statusMessage.text}
            </div>
          )}

          {/* Sub Navigation Tabs for split management */}
          <div className="flex border-b border-slate-100 gap-6 mt-2">
            <button
              onClick={() => setPaymentsSubTab('pending')}
              className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-all duration-200 cursor-pointer ${
                paymentsSubTab === 'pending' ? 'text-amber-600 border-b-2 border-amber-500 font-extrabold' : 'text-slate-400 hover:text-slate-650'
              }`}
            >
              ⚠️ Pending Payments ({appointments.filter(a => a.paymentStatus !== 'paid').length + vetAppointments.filter(v => v.paymentStatus !== 'paid').length + guides.filter(g => g.paymentStatus !== 'paid').length})
            </button>
            <button
              onClick={() => setPaymentsSubTab('appointments')}
              className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-all duration-200 cursor-pointer ${
                paymentsSubTab === 'appointments' ? 'text-cyan-600 border-b-2 border-cyan-500 font-extrabold' : 'text-slate-400 hover:text-slate-650'
              }`}
            >
              All Doctor Consultations ({appointments.length})
            </button>
            <button
              onClick={() => setPaymentsSubTab('veterinary')}
              className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-all duration-200 cursor-pointer ${
                paymentsSubTab === 'veterinary' ? 'text-violet-650 border-b-2 border-violet-500 font-extrabold' : 'text-slate-400 hover:text-slate-650'
              }`}
            >
              🐾 Veterinary Appointments ({vetAppointments.length})
            </button>
            <button
              onClick={() => setPaymentsSubTab('guides')}
              className={`pb-3 text-xs font-bold uppercase tracking-wider relative transition-all duration-200 cursor-pointer ${
                paymentsSubTab === 'guides' ? 'text-cyan-600 border-b-2 border-cyan-500 font-extrabold' : 'text-slate-400 hover:text-slate-650'
              }`}
            >
              All Advisory Guides ({guides.length})
            </button>
          </div>

          <div className="space-y-4">
            {paymentsSubTab === 'pending' ? (
              (loadingPayments || loadingVetPayments || loadingGuides) ? (
                <div className="text-center py-16 font-mono text-xs text-slate-400 animate-pulse">
                  Synchronizing unverified transactions ledger logs...
                </div>
              ) : (appointments.filter(a => a.paymentStatus !== 'paid').length === 0 && vetAppointments.filter(v => v.paymentStatus !== 'paid').length === 0 && guides.filter(g => g.paymentStatus !== 'paid').length === 0) ? (
                <div className="text-center py-20 border border-dashed border-slate-150 rounded-2xl p-8 max-w-md mx-auto text-slate-400 bg-slate-50/20">
                  <CheckCircle className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
                  <h4 className="font-sans font-bold text-slate-800 text-sm">All Monies Reconciled & Audited</h4>
                  <p className="text-xs mt-1 text-slate-500 leading-relaxed">
                    Splendid! No unverified appointments, companion checkups or preventative advisory guides exist in the clearance queue.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100 bg-white animate-in fade-in duration-200">
                  <table className="w-full text-left border-collapse text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="p-3">Reference / Category</th>
                        <th className="p-3">Patient Context</th>
                        <th className="p-3">Attending Specialist</th>
                        <th className="p-3">Consult Fee</th>
                        <th className="p-3">Payment Stage Status</th>
                        <th className="p-3 text-right">Actions Trigger Desk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* APPOINTMENTS NOT PAID */}
                      {appointments.filter(a => a.paymentStatus !== 'paid').map((appt) => (
                        <tr key={appt.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                          <td className="p-3">
                            <div className="space-y-1.5">
                              <span className="inline-block font-mono bg-amber-50 text-amber-800 border border-amber-200/60 px-1.5 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider leading-none">
                                Consultation Settle
                              </span>
                              <span className="font-mono text-slate-400 block text-[9px]">Ref: {appt.id}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-bold text-slate-800 block">{appt.patientName}</span>
                              <span className="text-[10px] text-slate-400 block font-mono">{appt.patientPhone}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-semibold text-slate-700">{appt.doctorName}</span>
                              <span className="text-[10px] text-cyan-600 block">{appt.specialty}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">
                            ${appt.paymentAmount || 150}
                          </td>
                          <td className="p-3">
                            {appt.paymentStatus === 'pending_whatsapp' ? (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="h-2 w-2 animate-pulse" />
                                Pending Proof (WhatsApp)
                              </span>
                            ) : appt.paymentStatus === 'verified' ? (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse">
                                <Check className="h-2 w-2 stroke-[3px]" />
                                Proof Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                                Unpaid / Pending Settle
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-1.5 flex-wrap">
                              {appt.paymentStatus !== 'verified' && (
                                <button
                                  onClick={() => handleVerifyPayment(appt.id)}
                                  className="bg-amber-500 hover:bg-amber-600 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                >
                                  Verify Payment
                                </button>
                              )}
                              <button
                                onClick={() => handleApprovePayment(appt.id)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg transition shadow-sm cursor-pointer"
                              >
                                Approve Payment
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {/* VETERINARY APPOINTMENTS NOT PAID */}
                      {vetAppointments.filter(v => v.paymentStatus !== 'paid').map((appt) => (
                        <tr key={appt.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition font-sans">
                          <td className="p-3">
                            <div className="space-y-1.5">
                              <span className="inline-block font-mono bg-violet-100 text-violet-800 border border-violet-200/60 px-1.5 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider leading-none">
                                🐾 Veterinary Care
                              </span>
                              <span className="font-mono text-slate-400 block text-[9px]">Ref: {appt.id}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-bold text-slate-800 block">{appt.patientName}</span>
                              <span className="text-[10px] text-violet-600 block">Companion Genus: <strong>{appt.animalType}</strong></span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-semibold text-slate-705">{appt.veterinarianName}</span>
                              <span className="text-[10px] text-cyan-600 block">{appt.treatmentType}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">
                            ${appt.estimatedCost || appt.paymentAmount || 150}
                          </td>
                          <td className="p-3">
                            {appt.paymentStatus === 'pending_whatsapp' ? (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="h-2 w-2 animate-pulse" />
                                Pending Proof (WhatsApp)
                              </span>
                            ) : appt.paymentStatus === 'verified' ? (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse">
                                <Check className="h-2 w-2 stroke-[3px]" />
                                Proof Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                                Unpaid / Pending Settle
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-1.5 flex-wrap">
                              {appt.paymentStatus !== 'verified' && (
                                <button
                                  onClick={() => handleVerifyVetPayment(appt.id)}
                                  className="bg-amber-500 hover:bg-amber-600 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                >
                                  Verify Payment
                                </button>
                              )}
                              <button
                                onClick={() => handleApproveVetPayment(appt.id)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg transition shadow-sm cursor-pointer"
                              >
                                Approve Payment
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {/* GUIDES NOT PAID */}
                      {guides.filter(g => g.paymentStatus !== 'paid').map((gd) => (
                        <tr key={gd.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                          <td className="p-3">
                            <div className="space-y-1.5">
                              <span className="inline-block font-mono bg-purple-50 text-purple-800 border border-purple-200/60 px-1.5 py-0.5 rounded text-[9px] uppercase font-bold tracking-wider leading-none">
                                Advisory Guideline
                              </span>
                              <span className="font-mono text-slate-400 block text-[9px]">Ref: {gd.id}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-bold text-slate-805 block">{gd.patientName}</span>
                              <span className="text-[10px] text-purple-600 block">Concern: {gd.sicknessConcern}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-semibold text-slate-705">{gd.doctorName}</span>
                              <span className="text-[10px] text-cyan-550 block">{gd.specialty}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">
                            ${gd.price || 250}
                          </td>
                          <td className="p-3">
                            {gd.paymentStatus === 'pending_whatsapp' ? (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="h-2 w-2 animate-pulse" />
                                Pending Proof (WhatsApp)
                              </span>
                            ) : gd.paymentStatus === 'verified' ? (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse">
                                <Check className="h-2 w-2 stroke-[3px]" />
                                Proof Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                                Unpaid / Pending Settle
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-1.5 flex-wrap">
                              {gd.paymentStatus !== 'verified' && (
                                <button
                                  onClick={() => handleVerifyGuidePayment(gd.id)}
                                  className="bg-amber-500 hover:bg-amber-600 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                >
                                  Verify Payment
                                </button>
                              )}
                              <button
                                onClick={() => handleApproveGuidePayment(gd.id)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg transition shadow-sm cursor-pointer"
                              >
                                Approve Payment
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : paymentsSubTab === 'appointments' ? (
              loadingPayments ? (
                <div className="text-center py-16 font-mono text-xs text-slate-440 animate-pulse">
                  Synchronizing doctor booking ledger logs...
                </div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-slate-150 rounded-2xl text-slate-400 p-8 max-w-md mx-auto">
                  <CreditCard className="h-10 w-10 text-slate-350 mx-auto mb-3" />
                  <h4 className="font-sans font-bold text-slate-800 text-sm">No Doctor Appointments Registered</h4>
                  <p className="text-xs mt-1 text-slate-500">
                    Clinic slots and checkout instances for in-person or telemedicine consults appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full text-left border-collapse text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="p-3">Reference / Patient</th>
                        <th className="p-3">Attending Doctor</th>
                        <th className="p-3">Direct Date & Slot</th>
                        <th className="p-3">Consult Fee</th>
                        <th className="p-3">Payment & Consultation Status</th>
                        <th className="p-3 text-right">Actions Trigger Desk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map((appt) => (
                        <tr key={appt.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                          <td className="p-3">
                            <div>
                              <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                                {appt.id}
                              </span>
                              <span className="font-bold text-slate-800 block mt-1">{appt.patientName}</span>
                              <span className="text-[10px] text-slate-405 block">{appt.patientPhone}</span>
                              {appt.photoUrl && (
                                <div className="mt-1.5 flex items-center gap-1.5">
                                  <img 
                                    src={appt.photoUrl} 
                                    alt="Patient symptom snapshot"
                                    referrerPolicy="no-referrer"
                                    className="h-10 w-10 rounded-lg object-cover border border-slate-205 bg-white shadow-xs cursor-zoom-in hover:scale-105 transition"
                                    onClick={() => window.open(appt.photoUrl!, '_blank')}
                                  />
                                  <a 
                                    href={appt.photoUrl} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="text-[9px] text-cyan-600 hover:text-cyan-700 underline font-sans cursor-pointer"
                                  >
                                    Enlarge Photo
                                  </a>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-semibold text-slate-700">{appt.doctorName}</span>
                              <span className="text-[10px] text-cyan-600 block">{appt.specialty}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="text-slate-600 font-medium">{appt.date}</span>
                              <span className="text-[10px] text-slate-400 block">{appt.timeSlot}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">
                            ${appt.paymentAmount || 150}
                          </td>
                          <td className="p-3">
                            <div className="space-y-1.5">
                              {/* Payment Status row */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider min-w-[75px]">Payment:</span>
                                {appt.paymentStatus === 'paid' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-100">
                                    <span className="h-1 w-1 rounded-full bg-emerald-500"></span>
                                    Paid / Confirmed
                                  </span>
                                ) : appt.paymentStatus === 'verified' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse">
                                    <Check className="h-2 w-2 stroke-[3px]" />
                                    Proof Verified
                                  </span>
                                ) : appt.paymentStatus === 'pending_whatsapp' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                                    <Clock className="h-2 w-2 animate-pulse" />
                                    Pending WhatsApp Proof
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                                    Unpaid / Pending Settle
                                  </span>
                                )}
                              </div>

                              {/* Consultation Status row */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider min-w-[75px]">Consultation:</span>
                                {appt.status === 'scheduled' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-cyan-50 text-cyan-800 border border-cyan-150">
                                    <span className="h-1 w-1 rounded-full bg-cyan-500"></span>
                                    Approved & Booked
                                  </span>
                                ) : appt.status === 'completed' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-slate-100 text-slate-600">
                                    Visit Completed
                                  </span>
                                ) : appt.status === 'cancelled' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-rose-50 text-rose-750 border border-rose-100">
                                    Cancelled
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50/70 text-amber-805 border border-amber-150 animate-pulse">
                                    Awaiting Core Review
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-2 flex-wrap max-w-[220px] ml-auto">
                              {/* Step 1: Verify / Approve Payment buttons */}
                              {appt.paymentStatus !== 'paid' && (
                                <>
                                  {appt.paymentStatus === 'pending_whatsapp' && (
                                    <button
                                      onClick={() => handleVerifyPayment(appt.id)}
                                      className="bg-amber-540 hover:bg-amber-600 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                    >
                                      Verify Proof
                                    </button>
                                  )}

                                  <button
                                    onClick={() => handleApprovePayment(appt.id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                  >
                                    {appt.paymentStatus === 'verified' ? 'Approve Payment' : 'Force Approve Payment'}
                                  </button>
                                </>
                              )}

                              {/* Step 2: Approve Consultation button - only available after payment is paid! */}
                              {appt.paymentStatus === 'paid' && appt.status === 'pending_approval' && (
                                <button
                                  onClick={() => handleApproveConsultation(appt.id)}
                                  className="bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition shadow-sm cursor-pointer animate-pulse"
                                >
                                  Approve Consultation
                                </button>
                              )}

                              {appt.paymentStatus !== 'paid' && appt.status === 'pending_approval' && (
                                <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1 select-none">
                                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                  <span>Approval Locked (Awaiting Pre-payment)</span>
                                </div>
                              )}

                              {/* Reconciled states */}
                              {appt.paymentStatus === 'paid' && appt.status === 'scheduled' && (
                                <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-mono font-bold">
                                  <Check className="h-3.5 w-3.5 stroke-[3px]" />
                                  Reconciled & Booked
                                </div>
                              )}

                              {appt.status === 'completed' && (
                                <span className="text-[10px] text-slate-400 font-mono italic">Archived</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : paymentsSubTab === 'veterinary' ? (
              loadingVetPayments ? (
                <div className="text-center py-16 font-mono text-xs text-slate-440 animate-pulse font-sans">
                  Synchronizing veterinary booking ledger logs...
                </div>
              ) : vetAppointments.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-slate-150 rounded-2xl text-slate-400 p-8 max-w-md mx-auto bg-slate-50/20 font-sans">
                  <CreditCard className="h-10 w-10 text-slate-350 mx-auto mb-3" />
                  <h4 className="font-sans font-bold text-slate-800 text-sm">No Veterinary Appointments Registered</h4>
                  <p className="text-xs mt-1 text-slate-500">
                    Animal slots and checkout instances for pet care consults appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100 bg-white font-sans">
                  <table className="w-full text-left border-collapse text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="p-3">Reference / Companion</th>
                        <th className="p-3">Veterinarian Doctor</th>
                        <th className="p-3">Direct Date & Slot</th>
                        <th className="p-3">Consult Fee</th>
                        <th className="p-3">Payment & Consultation Status</th>
                        <th className="p-3 text-right">Actions Trigger Desk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vetAppointments.map((appt) => (
                        <tr key={appt.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                          <td className="p-3">
                            <div>
                              <span className="font-mono bg-slate-100 text-slate-705 px-1.5 py-0.5 rounded text-[10px]">
                                {appt.id}
                              </span>
                              <span className="font-bold text-slate-800 block mt-1">{appt.patientName}</span>
                              <span className="text-[10px] text-violet-600 font-bold block">Type: {appt.animalType}</span>
                              {appt.photoUrl && (
                                <a 
                                  href={appt.photoUrl} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="text-[9px] text-cyan-600 block underline mt-0.5 cursor-pointer font-sans"
                                >
                                  View Pet Photo Record
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-semibold text-slate-700">{appt.veterinarianName}</span>
                              <span className="text-[10px] text-cyan-600 block">{appt.treatmentType}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="text-slate-600 font-medium">{appt.date}</span>
                              <span className="text-[10px] text-slate-400 block">{appt.timeSlot}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">
                            ${appt.estimatedCost || appt.paymentAmount || 150}
                          </td>
                          <td className="p-3">
                            <div className="space-y-1.5">
                              {/* Payment Status row */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider min-w-[75px]">Payment:</span>
                                {appt.paymentStatus === 'paid' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-100">
                                    <span className="h-1 w-1 rounded-full bg-emerald-500"></span>
                                    Paid / Confirmed
                                  </span>
                                ) : appt.paymentStatus === 'verified' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse">
                                    <Check className="h-2 w-2 stroke-[3px]" />
                                    Proof Verified
                                  </span>
                                ) : appt.paymentStatus === 'pending_whatsapp' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200 font-sans">
                                    <Clock className="h-2 w-2 animate-pulse" />
                                    Pending WhatsApp Proof
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                                    Unpaid / Pending Settle
                                  </span>
                                )}
                              </div>

                              {/* Consultation Status row */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider min-w-[75px]">Consultation:</span>
                                {appt.status === 'scheduled' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-cyan-50 text-cyan-800 border border-cyan-150">
                                    <span className="h-1 w-1 rounded-full bg-cyan-500 font-sans"></span>
                                    Approved & Booked
                                  </span>
                                ) : appt.status === 'completed' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-slate-100 text-slate-600">
                                    Visit Completed
                                  </span>
                                ) : appt.status === 'cancelled' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-rose-50 text-rose-750 border border-rose-100">
                                    Cancelled
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50/70 text-amber-805 border border-amber-150 animate-pulse">
                                    Awaiting Core Review
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-right font-sans">
                            <div className="flex justify-end gap-2 flex-wrap max-w-[220px] ml-auto">
                              {/* Step 1: Verify / Approve Payment buttons */}
                              {appt.paymentStatus !== 'paid' && (
                                <>
                                  {appt.paymentStatus === 'pending_whatsapp' && (
                                    <button
                                      onClick={() => handleVerifyVetPayment(appt.id)}
                                      className="bg-amber-540 hover:bg-amber-600 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                    >
                                      Verify Proof
                                    </button>
                                  )}

                                  <button
                                    onClick={() => handleApproveVetPayment(appt.id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                  >
                                    {appt.paymentStatus === 'verified' ? 'Approve Payment' : 'Force Approve Payment'}
                                  </button>
                                </>
                              )}

                              {/* Step 2: Approve Consultation button - only available after payment is paid! */}
                              {appt.paymentStatus === 'paid' && appt.status === 'pending_approval' && (
                                <button
                                  onClick={() => handleApproveVetConsultation(appt.id)}
                                  className="bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition shadow-sm cursor-pointer animate-pulse"
                                >
                                  Approve Consultation
                                </button>
                              )}

                              {appt.paymentStatus !== 'paid' && appt.status === 'pending_approval' && (
                                <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1 select-none">
                                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                  <span>Approval Locked (Awaiting Pre-payment)</span>
                                </div>
                              )}

                              {/* Reconciled states */}
                              {appt.paymentStatus === 'paid' && appt.status === 'scheduled' && (
                                <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-mono font-bold">
                                  <Check className="h-3.5 w-3.5 stroke-[3px]" />
                                  Reconciled & Booked
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : (
              // GUIDES MANAGEMENT TAB
              loadingGuides ? (
                <div className="text-center py-16 font-mono text-xs text-slate-440 animate-pulse">
                  Synchronizing custom advisory clinical guide ledger records...
                </div>
              ) : guides.length === 0 ? (
                <div className="text-center py-20 border border-dashed border-slate-150 rounded-2xl text-slate-400 p-8 max-w-md mx-auto">
                  <Sparkles className="h-10 w-10 text-slate-350 mx-auto mb-3 animate-pulse" />
                  <h4 className="font-sans font-bold text-slate-800 text-sm">No Advisory Guides Created</h4>
                  <p className="text-xs mt-1 text-slate-500">
                    Premium custom preventative plans requested by patients on the home dashboard will display here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full text-left border-collapse text-xs font-sans">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                        <th className="p-3">Reference / Patient</th>
                        <th className="p-3">Assigned specialist</th>
                        <th className="p-3">Plan Tier Description</th>
                        <th className="p-3">Guide Cost</th>
                        <th className="p-3">Payment & Dossier Status</th>
                        <th className="p-3 text-right">Actions Trigger Desk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {guides.map((gd) => (
                        <tr key={gd.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                          <td className="p-3">
                            <div>
                              <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                                {gd.id}
                              </span>
                              <span className="font-bold text-slate-800 block mt-1">{gd.patientName}</span>
                              <span className="text-[10px] text-slate-500">Concern: {gd.sicknessConcern}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="font-semibold text-slate-700">{gd.doctorName}</span>
                              <span className="text-[10px] text-purple-650 block">Specialty: {gd.specialty}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <span className="text-slate-700 font-medium">{gd.tierName || "Advisory Guide"}</span>
                              <span className="text-[10px] text-slate-450 block truncate max-w-[150px]">Nutrition: {gd.nutritionFocus}</span>
                            </div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">
                            ${gd.price || 250}
                          </td>
                          <td className="p-3">
                            <div className="space-y-1.5">
                              {/* Payment status */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider min-w-[75px]">Payment:</span>
                                {gd.paymentStatus === 'paid' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-emerald-55 text-emerald-800 border border-emerald-100">
                                    <span className="h-1 w-1 rounded-full bg-emerald-500"></span>
                                    Paid / Confirmed
                                  </span>
                                ) : gd.paymentStatus === 'verified' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-extrabold text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-250 animate-pulse">
                                    <Check className="h-2 w-2 stroke-[3px]" />
                                    Proof Verified
                                  </span>
                                ) : gd.paymentStatus === 'pending_whatsapp' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                                    <Clock className="h-2 w-2 animate-pulse" />
                                    Pending WhatsApp Proof
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                                    Unpaid / Pending Settle
                                  </span>
                                )}
                              </div>

                              {/* Guideline Status */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider min-w-[75px]">Dossier:</span>
                                {gd.status === 'approved' ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-cyan-50 text-cyan-800 border border-cyan-150">
                                    <span className="h-1 w-1 rounded-full bg-cyan-500"></span>
                                    Fully Approved
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold text-[10px] bg-amber-50/70 text-amber-800 border border-amber-150 animate-pulse">
                                    Awaiting Core Review
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-2 flex-wrap max-w-[220px] ml-auto">
                              {/* Step 1: Verify / Approve Guide Payment buttons */}
                              {gd.paymentStatus !== 'paid' && (
                                <>
                                  <button
                                    onClick={() => handleVerifyGuidePayment(gd.id)}
                                    className="bg-amber-500 hover:bg-amber-600 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                  >
                                    Verify Proof
                                  </button>

                                  <button
                                    onClick={() => handleApproveGuidePayment(gd.id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg transition shadow-sm cursor-pointer"
                                  >
                                    {gd.paymentStatus === 'verified' ? 'Approve Payment' : 'Force Approve'}
                                  </button>
                                </>
                              )}

                              {/* Step 2: Approve Dossier / Consultation */}
                              {gd.paymentStatus === 'paid' && gd.status !== 'approved' && (
                                <button
                                  onClick={() => handleApproveGuideConsultation(gd.id)}
                                  className="bg-cyan-600 hover:bg-cyan-700 text-white font-sans text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-lg transition shadow-sm cursor-pointer animate-pulse"
                                >
                                  Approve Guide & Telehealth
                                </button>
                              )}

                              {gd.paymentStatus === 'paid' && gd.status === 'approved' && (
                                <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-mono font-bold">
                                  <Check className="h-3.5 w-3.5 stroke-[3px]" />
                                  Reconciled & Activated
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {adminTab === 'emails' && (
        <div id="admin-emails-section" className="bg-white border border-slate-100 shadow-xl rounded-2xl p-6 md:p-8 space-y-6 animate-in fade-in duration-250 font-sans">
          
          <div className="border-b border-slate-100 pb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-sans text-base font-bold text-slate-800 flex items-center gap-2">
                <Mail className="h-5 w-5 text-indigo-600" />
                Firebase Outbound Confirmation Emails Registry
              </h2>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Examine, track, and audit system-generated confirmation HTML emails dispatched via Firestore Cloud Function trigger listeners.
              </p>
            </div>
            
            <button
              onClick={fetchSentEmails}
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 text-xs font-bold px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer border border-indigo-100"
            >
              Sync Mail Ledger
            </button>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 items-start">
            
            {/* LEFT COLUMN: SENT EMAILS RECORD LEDGER */}
            <div className="lg:col-span-12 xl:col-span-7 bg-slate-50 border border-slate-150 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Outbound Registry Logs ({sentEmails.length})
                </span>
                
                {sentEmails.length > 0 && (
                  <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 border border-emerald-100 rounded-full font-bold">
                    ● Simulator Active
                  </span>
                )}
              </div>

              {loadingEmails ? (
                <div className="text-center py-16 font-mono text-xs text-slate-400 animate-pulse">
                  Querying Firestore email trigger logs audit records...
                </div>
              ) : sentEmails.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-150 rounded-2xl text-slate-400 p-8 max-w-sm mx-auto bg-white shadow-sm">
                  <Mail className="h-10 w-10 text-slate-350 mx-auto mb-3 animate-bounce" />
                  <h4 className="font-sans font-bold text-slate-800 text-sm">No Emails Dispatched Yet</h4>
                  <p className="text-xs mt-1 text-slate-500">
                    Outbound confirmation pass emails are triggered instantly when checkups are approved on the Payments tab!
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                  {sentEmails.map((email) => (
                    <div
                      key={email.id}
                      onClick={() => setSelectedEmail(email)}
                      className={`p-4 rounded-xl border transition-all duration-200 cursor-pointer flex justify-between items-start gap-4 text-left ${
                        selectedEmail?.id === email.id
                          ? 'bg-indigo-50/55 border-indigo-200 shadow-sm'
                          : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] uppercase font-mono font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100">
                            Dispatched
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(email.sentAt).toLocaleTimeString()}
                          </span>
                        </div>
                        
                        <h4 className="font-bold text-xs text-slate-800 truncate">
                          {email.subject}
                        </h4>
                        
                        <div className="text-[11px] text-slate-500 space-y-0.5 font-sans">
                          <p>Patient Name: <strong className="text-slate-700">{email.patientName}</strong></p>
                          <p>Registered Email: <strong className="font-mono text-indigo-600">{email.patientEmail}</strong></p>
                          <p>Clinical Specialist: <strong className="text-slate-700">{email.doctorName}</strong></p>
                        </div>
                      </div>

                      <div className="text-right flex flex-col justify-between h-full space-y-3">
                        <span className="text-[9px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                          {email.id.substring(0, 10)}
                        </span>
                        
                        <span className="text-[10px] font-semibold text-indigo-600 inline-flex items-center gap-0.5">
                          View Pass →
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: RENDERED HTML INTERACTIVE MAIL PREVIEW */}
            <div className="lg:col-span-12 xl:col-span-5 border border-slate-150 rounded-2xl bg-slate-50 p-4 sm:p-5 flex flex-col h-[650px]">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Live Mail Delivery Screen Preview
              </span>

              {selectedEmail ? (
                <div className="flex-1 rounded-xl border border-slate-200 bg-slate-900 overflow-hidden flex flex-col">
                  {/* Top bar simulating browser/mail window */}
                  <div className="bg-slate-800 border-b border-slate-700 px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span>
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                    </div>
                    
                    <span className="text-[10px] font-mono text-slate-450 truncate max-w-[200px]">
                      {selectedEmail.patientEmail}
                    </span>
                    
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-950 px-2 py-0.5 border border-emerald-900 rounded">
                      DELIVERED
                    </span>
                  </div>

                  {/* Mail header panel */}
                  <div className="bg-slate-850 p-4 border-b border-indigo-950 text-[11px] text-slate-300 space-y-1 text-left">
                    <p><span className="text-slate-500 font-semibold font-mono">From:</span> Acadian Care Desk &lt;trigger@acadian-cloud-functions.gcp&gt;</p>
                    <p><span className="text-slate-500 font-semibold font-mono">To:</span> {selectedEmail.patientName} &lt;{selectedEmail.patientEmail}&gt;</p>
                    <p><span className="text-slate-500 font-semibold font-mono">Subject:</span> <strong className="text-white">{selectedEmail.subject}</strong></p>
                    <p><span className="text-slate-500 font-semibold font-mono">Date:</span> {new Date(selectedEmail.sentAt).toLocaleString()}</p>
                  </div>

                  {/* Sandbox rendering the dynamic email HTML */}
                  <div className="flex-1 bg-slate-100 p-4 overflow-y-auto antialiased">
                    <div dangerouslySetInnerHTML={{ __html: selectedEmail.htmlBody }} />
                  </div>
                </div>
              ) : (
                <div className="flex-1 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-8 text-slate-400 bg-white shadow-xs">
                  <Mail className="h-10 w-10 text-indigo-400 mb-3 animate-pulse" />
                  <h4 className="font-sans font-bold text-slate-700 text-xs uppercase tracking-wide">
                    No Message Selected
                  </h4>
                  <p className="text-[11px] text-slate-500 max-w-xs mt-1">
                    Select any delivered pass record from the trigger registry ledger on the left to review its fully rendered HTML mail-delivery payload.
                  </p>
                </div>
              )}
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
