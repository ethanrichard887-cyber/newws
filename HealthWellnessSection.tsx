import React from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import AuthModal from './components/AuthModal';
import AppointmentPortal from './components/AppointmentPortal';
import PatientDashboard from './components/PatientDashboard';
import PostedPatientsDirectory from './components/PostedPatientsDirectory';
import HealthWellnessSection from './components/HealthWellnessSection';
import PatientTestimonials from './components/PatientTestimonials';
import AdminPortal from './components/AdminPortal';
import OnboardingModal from './components/OnboardingModal';
import VeterinaryCenter from './components/VeterinaryCenter';
import { motion, AnimatePresence } from 'motion/react';

import { PatientUser, Appointment, PatientNotification } from './types';
import { dbLocal, getAuthSafe, isRealFirebase } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { MEDICAL_SPECIALTIES, SPECIALISTS } from './doctorsData';
import { Heart, Activity, Calendar, ShieldCheck, Mail, MapPin, Phone, Clock, FileCheck, Bell } from 'lucide-react';

export default function App() {
  const [isInitializing, setIsInitializing] = React.useState(true);
  const [user, setUser] = React.useState<PatientUser | null>(null);
  const [appointments, setAppointments] = React.useState<Appointment[]>([]);
  const [notifications, setNotifications] = React.useState<PatientNotification[]>([]);
  
  // Views navigation state
  const [currentView, setCurrentView] = React.useState<'home' | 'portal' | 'book' | 'posted-patients' | 'admin' | 'veterinary'>('home');
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [initialDoctorName, setInitialDoctorName] = React.useState<string | undefined>(undefined);

  const handleBookWithDoctor = (doctorName: string) => {
    setInitialDoctorName(doctorName);
    setCurrentView('book');
  };

  // Specialties selector for facilities bento grid
  const [activeSpecialtyTab, setActiveSpecialtyTab] = React.useState(MEDICAL_SPECIALTIES[0].name);

  // Live scroll position coordinate tracking for high precision parallax aesthetics
  const [scrollY, setScrollY] = React.useState(0);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Dynamically load the Tawk.to live chat widget on launch
  React.useEffect(() => {
    const metaEnv = (import.meta as any).env || {};
    const propertyId = metaEnv.VITE_TAWKTO_PROPERTY_ID || '67a73f8a3ab8ce1f016d9a94';
    const widgetId = metaEnv.VITE_TAWKTO_WIDGET_ID || '1ijk8h5lo';
    
    if (propertyId && widgetId) {
      const s1 = document.createElement("script");
      const s0 = document.getElementsByTagName("script")[0];
      s1.async = true;
      s1.src = `https://embed.tawk.to/${propertyId}/${widgetId}`;
      s1.charset = 'UTF-8';
      s1.setAttribute('crossorigin', '*');
      
      if (s0 && s0.parentNode) {
        s0.parentNode.insertBefore(s1, s0);
      } else {
        document.head.appendChild(s1);
      }
      
      return () => {
        s1.remove();
      };
    }
  }, []);

  // Sync data on load or login change
  const refreshUserData = async () => {
    if (user) {
      const apptResult = await dbLocal.getCollectionDocs("appointments", user.uid);
      const appts = apptResult.docs.map(doc => doc.data() as Appointment);

      const vetApptResult = await dbLocal.getCollectionDocs("veterinary_appointments", user.uid);
      const vetAppts = vetApptResult.docs.map(doc => {
        const d = doc.data() as any;
        return {
          ...d,
          isVet: true,
          doctorName: d.veterinarianName || d.doctorName || "Veterinary Specialist",
          specialty: `🐾 ${d.animalType} (${d.treatmentType})`,
          paymentAmount: d.estimatedCost || d.paymentAmount || 150,
          patientGender: "N/A",
          patientPhone: d.patientPhone || "",
          patientDob: "N/A",
          updatedAt: d.updatedAt || d.createdAt || Date.now()
        } as Appointment;
      });

      // Sort combined appointments by date
      const combined = [...appts, ...vetAppts];
      combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setAppointments(combined);

      const notifResult = await dbLocal.getCollectionDocs("notifications", user.uid);
      const notifs = notifResult.docs.map(doc => doc.data() as PatientNotification);
      // Sort notifications by date
      notifs.sort((a, b) => b.createdAt - a.createdAt);
      setNotifications(notifs);
    } else {
      setAppointments([]);
      setNotifications([]);
    }
  };

  React.useEffect(() => {
    refreshUserData();

    // Synchronize current patient user credentials with Tawk.to visitor profile if available
    const windowWithTawk = window as any;
    if (user) {
      windowWithTawk.Tawk_API = windowWithTawk.Tawk_API || {};
      windowWithTawk.Tawk_API.visitor = {
        name: user.displayName || 'Authorized Patient',
        email: user.email || ''
      };

      if (windowWithTawk.Tawk_API.setAttributes) {
        windowWithTawk.Tawk_API.setAttributes({
          name: user.displayName || 'Authorized Patient',
          email: user.email || '',
          phone: user.phone || 'Not Specified',
          insurance: user.insuranceProvider || 'None'
        }, (err: any) => {
          if (err) console.log('Tawk visitor sync delay:', err);
        });
      }
    } else {
      windowWithTawk.Tawk_API = windowWithTawk.Tawk_API || {};
      windowWithTawk.Tawk_API.visitor = {
        name: 'Guest Patient',
        email: ''
      };
    }
  }, [user]);

  // Handle active Firebase Auth session sync
  React.useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    
    // Create an artificial delay to show the beautiful Acadian Medical Center spinner loading brand interface
    const brandingTimer = setTimeout(() => {
      setIsInitializing(false);
    }, 1500);

    if (isRealFirebase) {
      const auth = getAuthSafe();
      if (auth) {
        unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
          if (firebaseUser) {
            // A real active Firebase session is logged in! Load their profile from users collection
            dbLocal.getDoc("users", firebaseUser.uid).then((res) => {
              if (res && res.exists()) {
                const data = res.data() as PatientUser;
                if (data.email === 'worldmuzik01@gmail.com') {
                  data.role = 'admin';
                }
                setUser(data);
              } else {
                // Generate profile for new real user
                const pData: PatientUser = {
                  uid: firebaseUser.uid,
                  email: firebaseUser.email || "patient@acadian.org",
                  displayName: firebaseUser.displayName || "Patient Participant",
                  phone: "",
                  dateOfBirth: "",
                  gender: "Female",
                  insuranceProvider: "",
                  onboardingCompleted: false,
                  createdAt: Date.now(),
                  updatedAt: Date.now()
                };
                if (pData.email === 'worldmuzik01@gmail.com') {
                  pData.role = 'admin';
                }
                dbLocal.setDoc("users", firebaseUser.uid, pData).then(() => {
                  setUser(pData);
                });
              }
            });
          } else {
            // No authenticated user, they are a guest! Ensure state is null
            setUser(null);
          }
        });
      }
    } else {
      setUser(null);
    }

    return () => {
      clearTimeout(brandingTimer);
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    if (isRealFirebase) {
      const auth = getAuthSafe();
      if (auth) {
        try {
          await signOut(auth);
        } catch (e) {
          console.error("Firebase logout error:", e);
        }
      }
    }
    setUser(null);
    setCurrentView('home');
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    for (const notif of notifications) {
      if (!notif.read) {
        await dbLocal.setDoc("notifications", notif.id, { ...notif, read: true });
      }
    }
    refreshUserData();
  };

  const handleNavigate = (view: 'home' | 'portal' | 'book' | 'posted-patients' | 'admin' | 'veterinary') => {
    if ((view === 'portal' || view === 'book' || view === 'admin' || view === 'posted-patients') && !user) {
      setAuthModalOpen(true);
      return;
    }
    setCurrentView(view);
  };

  const toggleNotificationsDrawer = () => {
    setNotificationsOpen(!notificationsOpen);
    if (!notificationsOpen) {
      markAllNotificationsRead();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans select-text">
      
      {/* Loading Splash Spinner Overlay with Hospital Name */}
      <AnimatePresence>
        {isInitializing && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-white"
          >
            <div className="flex flex-col items-center max-w-sm px-6 text-center select-none">
              
              {/* Premium Dual-Ring Spinner Box */}
              <div className="relative flex items-center justify-center h-24 w-24">
                {/* Slow Outer Spinning Accent Ring */}
                <div className="absolute inset-0 m-auto h-20 w-20 rounded-full border-2 border-t-cyan-500 border-r-transparent border-b-cyan-500 border-l-transparent animate-spin [animation-duration:3s]"></div>
                
                {/* Speedy Inner Reverse Spinning Ring */}
                <div className="absolute inset-0 m-auto h-16 w-16 rounded-full border-[3.5px] border-t-transparent border-r-indigo-650 border-b-transparent border-l-cyan-500 animate-spin [animation-direction:reverse] [animation-duration:1s]"></div>
                
                {/* Soft Glowing Pulsing Heart/Activity Hub */}
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 shadow-md border border-slate-100 animate-pulse">
                  <Activity className="h-6 w-6 text-cyan-600" />
                </div>
              </div>

              {/* Hospital Branding */}
              <h1 className="font-sans font-black text-2xl sm:text-3xl text-slate-900 tracking-tight mt-6">
                Acadian Medical Center
              </h1>
              
              <p className="text-slate-405 text-[10px] font-bold tracking-widest uppercase font-mono mt-2.5 flex items-center justify-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                Secure Patient Portal Connection
              </p>

              {/* Glowing Pulse Progress Bar */}
              <div className="w-28 bg-slate-100/80 h-1.5 rounded-full overflow-hidden mt-6 relative shadow-inner">
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-indigo-500 to-cyan-500 animate-pulse"></div>
              </div>
              
              <span className="text-[10px] text-slate-400 font-medium font-sans mt-2 block animate-pulse">
                Initializing credentials & care channels...
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Header */}
      <Header
        user={user}
        notifications={notifications}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
        currentView={currentView}
        onToggleNotifications={toggleNotificationsDrawer}
      />

      {/* Main Core Body Views Routing */}
      <main className="flex-1 pb-16">
        
        {currentView === 'home' && (
          <div className="space-y-16 animate-in fade-in duration-300">
            
            {/* Expanded Hero Graphic with Generated Externals */}
            <Hero onNavigate={handleNavigate} />

            {/* LARGE CLICKABLE PETS CARE VETERINARY LINK BANNER */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.7, ease: [0.21, 1.02, 0.43, 1.01] }}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                onClick={() => handleNavigate('veterinary')}
                className="relative overflow-hidden rounded-3xl bg-slate-950 border border-slate-200/50 shadow-xl cursor-pointer group hover:shadow-2xl transition-all duration-300"
                id="veterinary_large_banner_link"
              >
                {/* Large Background Image of Pets Care with smooth scroll-triggered parallax depth */}
                <div className="absolute inset-0 overflow-hidden">
                  <div className="w-full h-full transition duration-700 ease-out group-hover:scale-[1.05] will-change-transform">
                    <img 
                      src="/src/assets/images/veterinary_hero_banner_1781742911520.jpg" 
                      alt="Pet Veterinary & Animal Care Center Link Banner" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-90 will-change-transform"
                      style={{
                        transform: `translateY(${scrollY * 0.12}px) scale(1.15)`
                      }}
                    />
                  </div>
                  {/* Luxury complex overlay protection */}
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/60 to-slate-950/20"></div>
                </div>

                <div className="relative z-10 px-6 py-12 sm:px-12 sm:py-20 max-w-2xl space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-xs font-mono font-bold text-cyan-300 tracking-wider">
                    🐾 ACADIAN PARKWAY VETERINARY SPECIALTY DIVISION
                  </div>
                  
                  <h3 className="font-sans text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                    Pet Veterinary & <br /> Animal Care Center
                  </h3>

                  <p className="font-sans text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md font-medium">
                    Our newly inaugurated premium clinical section caters to dogs, cats, horses, and exotic birds. Expert specialists, trauma ER wards, and custom grooming are active immediately.
                  </p>

                  <div className="pt-4 flex flex-wrap items-center gap-4">
                    <span className="font-mono text-xs font-extrabold uppercase tracking-widest text-cyan-300 bg-cyan-950/80 border border-cyan-500/50 px-4.5 py-2.5 rounded-xl shadow-lg ring-1 ring-cyan-400/30">
                      click to take care of your pers & pets
                    </span>
                    <div className="flex items-center gap-2 text-xs font-bold text-white group-hover:text-cyan-300 transition duration-150 font-sans">
                      <span>Enter Animal Wing</span>
                      <svg className="h-4.5 w-4.5 transform group-hover:translate-x-1.5 transition duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </motion.div>
            </section>

            {/* CLINICAL SPECIALTIES SERVICES & HIGH-QUALITY PICTURES BENTO */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <span className="text-cyan-600 font-mono text-[11px] font-bold uppercase tracking-widest bg-cyan-50 px-3 py-1 rounded-full">
                  Exemplary Clinical Infrastructure
                </span>
                <h2 className="font-sans text-3xl font-bold tracking-tight text-slate-800">
                  World-Class Specialized Care
                </h2>
                <p className="font-sans text-xs sm:text-sm text-slate-500">
                  Acadian Medical Center integrates state-of-the-art facilities with compasssonate diagnosis in our core clinics. Toggle each department tab below to inspect medical capabilities.
                </p>
              </div>

              {/* Department Selector Tabs */}
              <div className="mt-8 flex flex-wrap gap-2 justify-center">
                {MEDICAL_SPECIALTIES.map((spec) => (
                  <button
                    key={spec.id}
                    onClick={() => setActiveSpecialtyTab(spec.name)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wider font-sans border transition cursor-pointer ${
                      activeSpecialtyTab === spec.name
                        ? 'bg-cyan-600 text-white border-cyan-600 shadow-md shadow-cyan-100'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-cyan-300 hover:text-cyan-600'
                    }`}
                  >
                    {spec.name}
                  </button>
                ))}
              </div>

              {/* bento interactive graphics display */}
              <div className="mt-8 grid gap-8 lg:grid-cols-2 items-center rounded-2xl bg-white border border-slate-100 shadow-xl overflow-hidden p-6">
                
                {/* Left side specialty descriptions */}
                <div className="space-y-4">
                  <span className="text-xs uppercase font-bold text-cyan-600 font-mono">Specialty highlight</span>
                  <h3 className="font-sans text-2xl font-bold text-slate-800">{activeSpecialtyTab} Department</h3>
                  
                  <p className="font-sans text-sm text-slate-500 leading-relaxed">
                    Our {activeSpecialtyTab} ward is driven by boards-certified clinicians employing modern diagnostic standards. Acadian Parkway maintains top rating standards in comprehensive therapeutic care, ensuring patient wellness and data security remains strictly preserved.
                  </p>

                  <div className="space-y-2 pt-2 text-slate-700">
                    <div className="flex items-center space-x-2 text-xs font-semibold">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">✓</span>
                      <span>Complete HIPAA physical & digital safety vaulting.</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs font-semibold">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">✓</span>
                      <span>Real-time test notifications transmitted to your phone.</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs font-semibold">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-100 text-cyan-700">✓</span>
                      <span>Direct-access consulting specialists.</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleNavigate('book')}
                    className="mt-4 flex items-center space-x-2 rounded-xl bg-cyan-600 px-5 py-2.5 font-sans text-xs font-bold uppercase tracking-wider text-white hover:bg-cyan-700 hover:scale-[1.01] transition shadow-md cursor-pointer"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Reserve Session here</span>
                  </button>
                </div>

                {/* Right side hospital pictures display */}
                <div className="grid gap-3 grid-cols-2">
                  <div className="overflow-hidden rounded-xl border border-slate-100 shadow-md aspect-square bg-slate-50">
                    <img
                      src="/src/assets/images/medical_consultation_1781365568284.jpg"
                      alt="Clinical Consultation Care"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover select-none hover:scale-105 transition duration-300"
                    />
                  </div>
                  <div className="overflow-hidden rounded-xl border border-slate-100 shadow-md aspect-square bg-slate-50">
                    <img
                      src="/src/assets/images/diagnostics_room_1781365582593.jpg"
                      alt="State of the art diagnostics MRI scanner room"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover select-none hover:scale-105 transition duration-300"
                    />
                  </div>
                </div>

              </div>

            </section>

            {/* ACADIAN PHYSICIANS PROFILE CARDS AND RATINGS */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              
              <div className="text-center max-w-xl mx-auto mb-10 space-y-1.5">
                <span className="text-rose-500 font-mono text-[10px] font-bold uppercase tracking-widest">
                  Boards-Certified Clinicians
                </span>
                <h3 className="font-sans text-2xl font-bold tracking-tight text-slate-800">
                  Specialized Primary Doctors
                </h3>
              </div>

              <div className="grid gap-6 sm:grid-cols-3">
                {SPECIALISTS.slice(0, 3).map((doc) => (
                  <div key={doc.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
                    <div className="flex items-start gap-4">
                      <img
                        src={doc.avatar}
                        alt={doc.name}
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 rounded-full object-cover bg-slate-50 border border-slate-150"
                      />
                      <div>
                        <h4 className="font-sans text-sm font-bold text-slate-800">{doc.name}</h4>
                        <span className="inline-block mt-0.5 text-[10px] font-bold bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded uppercase font-mono">
                          {doc.specialty} Specialist
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-amber-500 font-bold mt-2">
                          <span>★ {doc.rating}</span>
                          <span className="text-slate-400 font-medium font-sans">| 100% Patient Rating</span>
                        </div>
                      </div>
                    </div>
                    <div className="border-t border-slate-100/70 mt-4 pt-3 flex justify-between items-center text-xs">
                      <div>
                        <span className="text-slate-400 block font-medium">Standard Fee:</span>
                        <span className="font-black text-slate-850">${doc.consultationFee}.00</span>
                      </div>
                      <button
                        onClick={() => handleNavigate('book')}
                        className="bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-extrabold px-3 py-1.5 rounded-lg transition"
                      >
                        Book slot
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </section>

            {/* PATIENT SECURITY & ACCESSIBLE COVENANT INFO BANNER */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl bg-gradient-to-r from-cyan-950 to-slate-900 border border-cyan-900 p-6 md:p-10 text-white relative overflow-hidden shadow-xl">
                {/* Parallax moving background Activity pulse wave form */}
                <div 
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-1/3 opacity-15 select-none pointer-events-none hidden md:block transition-transform duration-100 ease-out"
                  style={{ transform: `translateY(${((scrollY - 1000) * 0.12)}px)` }}
                >
                  <Activity className="h-48 w-48 text-cyan-400 stroke-[1.5]" />
                </div>
                <div className="max-w-xl space-y-4 relative z-10">
                  <span className="text-xs uppercase font-bold tracking-widest text-cyan-400 font-mono">HIPAA PATIENT RIGHTS PROTECTED</span>
                  <h3 className="font-sans text-2xl md:text-3xl font-bold tracking-tight">Advanced Care Cryptography</h3>
                  <p className="font-sans text-xs md:text-sm text-slate-300 leading-relaxed">
                    Acadian Parkway utilizes standard advanced AES-256 data security envelopes to archive personal patient documents, clinical history grids, and checkout credit records. Only verified primary care handlers are authorized credentials to access file slots matching user directory keys.
                  </p>
                  <div className="flex items-center space-x-2 text-xs font-bold text-cyan-300">
                    <ShieldCheck className="h-4.5 w-4.5 fill-cyan-500 text-cyan-950" />
                    <span>Certified Secure Patient Care System</span>
                  </div>
                </div>
              </div>
            </section>

            {/* DYNAMIC HOSPITAL VISIT ADDRESS MAP COMPASS */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-8 md:grid-cols-12 items-center">
              
              <div className="md:col-span-4 space-y-4">
                <span className="text-cyan-600 text-xs font-mono font-bold uppercase tracking-widest bg-cyan-50 px-3 py-1 rounded-full">
                  Contact Center
                </span>
                <h3 className="font-sans text-2xl font-bold text-slate-850">Acadian Clinic Central Campus</h3>
                <p className="font-sans text-xs text-slate-500">
                  Feel free to visit coordinates or consult clinical support line on standby for details.
                </p>

                <div className="space-y-3 font-sans text-xs text-slate-700">
                  <div className="flex items-start space-x-2">
                    <MapPin className="h-4.5 w-4.5 text-cyan-600 shrink-0" />
                    <div>
                      <strong>Address:</strong>
                      <p className="text-slate-500 mt-0.5">1200 Acadian Parkway, Main Campus Tower, LA 70808</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2">
                    <Phone className="h-4.5 w-4.5 text-cyan-600 shrink-0" />
                    <div>
                      <strong>Maincare Helpline:</strong>
                      <p className="text-slate-500 mt-0.5">+15795660479</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2">
                    <Mail className="h-4.5 w-4.5 text-cyan-600 shrink-0" />
                    <div>
                      <strong>Official Email:</strong>
                      <p className="text-slate-500 mt-0.5">acadianmc@gmail.com</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2">
                    <Clock className="h-4.5 w-4.5 text-cyan-600 shrink-0" />
                    <div>
                      <strong>Advisory hours:</strong>
                      <p className="text-slate-500 mt-0.5">Emergency ER: 24/7 Standby</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mock map visual aesthetics and departments cards */}
              <div className="md:col-span-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-md grid gap-4 grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50 flex flex-col justify-between p-4 h-40">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Cardiology Ward</span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Acadian Heart Center</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Building C, Penthouse Suite</p>
                  </div>
                </div>
                
                <div className="rounded-xl border border-slate-100 bg-slate-50 flex flex-col justify-between p-4 h-40">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Pediatrics Unit</span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Nurture Kids Ward</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">Building A, Ground Level</p>
                  </div>
                </div>
              </div>

            </section>

            {/* Patient Testimonials Section */}
            <section className="border-t border-slate-100 pt-16">
              <PatientTestimonials user={user} onOpenAuth={() => setAuthModalOpen(true)} />
            </section>

            {/* AI-Powered Health & Wellness and Preventative Care Section */}
            <section className="border-t border-slate-100 pt-16">
              <HealthWellnessSection />
            </section>

          </div>
        )}

        {currentView === 'portal' && user && (
          <div className="mt-8 animate-in fade-in duration-300">
            <PatientDashboard
              user={user}
              appointments={appointments}
              notifications={notifications}
              onUpdateProfile={setUser}
              onRefreshData={refreshUserData}
            />
          </div>
        )}

        {currentView === 'book' && (
          <div className="mt-8 px-4 sm:px-6 lg:px-8">
            <AppointmentPortal
              user={user}
              onOpenAuth={() => setAuthModalOpen(true)}
              onBookingComplete={(newAppt) => {
                // Instantly update local table
                setAppointments(prev => [newAppt, ...prev]);
                refreshUserData();
              }}
              initialDoctorName={initialDoctorName}
              onClearInitialDoctor={() => setInitialDoctorName(undefined)}
            />
          </div>
        )}

        {currentView === 'posted-patients' && (
          <div className="mt-8">
            <PostedPatientsDirectory
              user={user}
              onOpenAuth={() => setAuthModalOpen(true)}
              onBookWithDoctor={handleBookWithDoctor}
            />
          </div>
        )}

        {currentView === 'admin' && (
          <div className="mt-8 px-4 sm:px-6 lg:px-8">
            <AdminPortal
              user={user}
              onNavigate={(view) => setCurrentView(view)}
            />
          </div>
        )}

        {currentView === 'veterinary' && (
          <div className="mt-8 px-4 sm:px-6 lg:px-8 pb-12">
            <VeterinaryCenter
              user={user}
              onOpenAuth={() => setAuthModalOpen(true)}
              onBookingSuccess={refreshUserData}
            />
          </div>
        )}

      </main>

      {/* Live Tawk.to widget handles the chat support directly and dynamically */}

      {/* Secure Notifications Slide Drawer */}
      {notificationsOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-80 sm:w-96 bg-white shadow-2xl border-l border-slate-100 flex flex-col animate-in slide-in-from-right duration-300">
          <div className="bg-cyan-600 p-4 text-white flex items-center justify-between">
            <h3 className="font-sans text-sm font-bold flex items-center gap-1.5">
              <Bell className="h-4 w-4" /> Patient Alerts
            </h3>
            <button 
              onClick={() => setNotificationsOpen(false)}
              className="text-white hover:bg-white/10 p-1 rounded-lg text-xs font-semibold px-2 border border-white/20 transition cursor-pointer"
            >
              Close
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {notifications.length === 0 ? (
              <p className="text-center text-xs text-slate-400 mt-8">No clinical alert remiders recorded.</p>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id}
                  className={`p-3 rounded-xl border text-xs ${
                    notif.read ? 'bg-slate-50 border-slate-100 text-slate-500' : 'bg-cyan-50/10 border-cyan-100 text-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-center font-bold">
                    <span>{notif.title}</span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1.5 font-sans leading-relaxed">{notif.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Login and Register Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(userData) => {
          setUser(userData);
          setAuthModalOpen(false);
          // Directly navigate to patient portal once signed in
          setCurrentView('portal');
        }}
      />

      {/* Mandatory Patient Profile Onboarding Verification */}
      {user && !user.onboardingCompleted && user.role !== 'admin' && (
        <OnboardingModal
          user={user}
          onComplete={(updatedUser) => setUser(updatedUser)}
          onLogout={handleLogout}
        />
      )}

      {/* Visual Footer */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 mt-20">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-sans font-black text-sm">
              A
            </div>
            <span className="text-sm font-sans font-bold text-white tracking-tight">Acadian Medical Center</span>
          </div>

          <p className="text-xs font-sans text-slate-500">
            © 2026 Acadian Medical Center. Secure Patient Portal. Certified HIPAA AES-256 Cloud Infrastructure. All rights reserved.
          </p>

          <div className="flex items-center space-x-1 font-mono text-[9px] text-slate-500">
            <span>SSL Secured Connection</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
