import React from 'react';
import { PostedPatient, PatientUser } from '../types';
import { SPECIALISTS } from '../doctorsData';
import { 
  Users, 
  UserPlus, 
  Stethoscope, 
  Mail, 
  PhoneCall, 
  Search, 
  CheckCircle, 
  Trash2, 
  PlusCircle, 
  MessageCircle, 
  Briefcase, 
  UserCheck, 
  Info,
  Calendar,
  Layers,
  Sparkles,
  Link2,
  X
} from 'lucide-react';
import { dbLocal } from '../firebase';

interface PostedPatientsDirectoryProps {
  user: PatientUser | null;
  onOpenAuth: () => void;
  onBookWithDoctor?: (doctorName: string) => void;
}

export default function PostedPatientsDirectory({ user, onOpenAuth, onBookWithDoctor }: PostedPatientsDirectoryProps) {
  // Local state for loaded posted patients
  const [patients, setPatients] = React.useState<PostedPatient[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [filterMode, setFilterMode] = React.useState<'all' | 'open' | 'mine'>('all');
  const [activeTab, setActiveTab] = React.useState<'board' | 'post'>('board');
  const [selectedPatient, setSelectedPatient] = React.useState<PostedPatient | null>(null);

  const isAdmin = !!(user && (user.email === 'worldmuzik01@gmail.com' || (user as any).role === 'admin'));

  React.useEffect(() => {
    if (activeTab === 'post' && !isAdmin) {
      setActiveTab('board');
    }
  }, [user, activeTab, isAdmin]);

  // Form fields for new posted patient
  const [formName, setFormName] = React.useState<string>("");
  const [formAge, setFormAge] = React.useState<string>("");
  const [formGender, setFormGender] = React.useState<string>("Male");
  const [formCondition, setFormCondition] = React.useState<string>("");
  const [formDescription, setFormDescription] = React.useState<string>("");
  const [formDoctorId, setFormDoctorId] = React.useState<string>("doc_1");
  const [formDocEmail, setFormDocEmail] = React.useState<string>("");
  const [formDocWhatsapp, setFormDocWhatsapp] = React.useState<string>("");
  const [formStatusMessage, setFormStatusMessage] = React.useState<{type: 'success' | 'error', text: string} | null>(null);

  // Auto-fill specialist info in form when doctor draft is chosen
  React.useEffect(() => {
    const selectedDoc = SPECIALISTS.find(d => d.id === formDoctorId);
    if (selectedDoc) {
      // Auto fill standard emails to make interactive experience awesome
      setFormDocEmail("acadianmc@gmail.com");
      setFormDocWhatsapp("+15795660479");
    }
  }, [formDoctorId]);

  // Fetch all posted patients from backend API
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
      console.warn("Backend or Firestore fetch error, falling back to local storage representation:", err);
      const localData = await dbLocal.getCollectionDocs('posted_patients');
      const formatted = localData.docs.map(doc => doc.data() as PostedPatient);
      formatted.sort((a, b) => b.createdAt - a.createdAt);
      setPatients(formatted);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchPostedPatients();
  }, []);

  // Post a new patient through doctor form
  const handlePostPatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatusMessage(null);

    if (!formName.trim() || !formCondition.trim()) {
      setFormStatusMessage({type: 'error', text: 'Patient Name & Clinical Condition are mandatory.'});
      return;
    }

    const matchedDoc = SPECIALISTS.find(d => d.id === formDoctorId);
    const assignedDocName = matchedDoc ? matchedDoc.name : "Dr. Acadian Practitioner";

    const payload = {
      patientName: formName,
      age: Number(formAge) || 35,
      gender: formGender,
      condition: formCondition,
      description: formDescription,
      doctorName: assignedDocName,
      doctorEmail: formDocEmail || "acadianmc@gmail.com",
      doctorWhatsapp: formDocWhatsapp || "+15795660479"
    };

    try {
      // Post to Node Express backend API
      const response = await fetch('/api/posted-patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const createdObj = await response.json();
        
        // Also sync local backup in client indexed structures
        await dbLocal.setDoc('posted_patients', createdObj.id, createdObj);
        
        setFormStatusMessage({type: 'success', text: `Patient profiling for "${formName}" was posted cleanly! User matches will trigger alerts.`});
        
        // Flush form inputs
        setFormName("");
        setFormAge("");
        setFormDescription("");
        setFormCondition("");
        
        // Re-buffer board and switch back to view
        fetchPostedPatients();
        setTimeout(() => {
          setActiveTab('board');
          setFormStatusMessage(null);
        }, 1500);

      } else {
        setFormStatusMessage({type: 'error', text: 'Server rejected patient recording guidelines.'});
      }
    } catch (err) {
      // Fallback post directly in local db structure
      const newId = 'pat_' + Math.random().toString(36).substr(2, 9);
      const guestObj: PostedPatient = {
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
        createdAt: Date.now()
      };
      await dbLocal.setDoc('posted_patients', newId, guestObj);
      setFormStatusMessage({type: 'success', text: `Posted locally successfully (offline emulated fallback)`});
      setFormName("");
      setFormAge("");
      setFormDescription("");
      setFormCondition("");
      fetchPostedPatients();
      setTimeout(() => {
        setActiveTab('board');
        setFormStatusMessage(null);
      }, 1500);
    }
  };

  // User claims a patient (relates to them)
  const handleSelectPatient = async (patientId: string) => {
    if (!user) {
      onOpenAuth();
      return;
    }

    try {
      const response = await fetch(`/api/posted-patients/${patientId}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid, email: user.email })
      });

      if (response.ok) {
        // Force sync locally
        const target = patients.find(p => p.id === patientId);
        if (target) {
          const updated = { ...target, status: 'claimed' as const, claimedByUid: user.uid, claimedByEmail: user.email };
          await dbLocal.setDoc('posted_patients', patientId, updated);
          
          // Seed corresponding notification for premium clinical alerts experience
          const notifId = 'notif_claim_' + Math.random().toString(36).substr(2, 9);
          await dbLocal.setDoc('notifications', notifId, {
            id: notifId,
            userId: user.uid,
            title: "Posted Patient Connection Linked",
            message: `You connected your profile safely to the clinical list for patient "${target.patientName}". Dedicated consultant ${target.doctorName} was notified.`,
            type: 'security',
            read: false,
            createdAt: Date.now()
          });
        }
        fetchPostedPatients();
        
        // Update detail dialog if active
        if (selectedPatient && selectedPatient.id === patientId) {
          setSelectedPatient(prev => prev ? { ...prev, status: 'claimed', claimedByUid: user.uid, claimedByEmail: user.email } : null);
        }
      }
    } catch (err) {
      // Local fallback trigger
      const target = patients.find(p => p.id === patientId);
      if (target) {
        const updated = { ...target, status: 'claimed' as const, claimedByUid: user.uid, claimedByEmail: user.email };
        await dbLocal.setDoc('posted_patients', patientId, updated);
        fetchPostedPatients();
        if (selectedPatient && selectedPatient.id === patientId) {
          setSelectedPatient(updated);
        }
      }
    }
  };

  // User removes link/unclaims a patient
  const handleUnclaimPatient = async (patientId: string) => {
    if (!user) return;

    try {
      const response = await fetch(`/api/posted-patients/${patientId}/unclaim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.uid })
      });

      if (response.ok) {
        const target = patients.find(p => p.id === patientId);
        if (target) {
          const updated = { ...target, status: 'open' as const };
          delete updated.claimedByUid;
          delete updated.claimedByEmail;
          await dbLocal.setDoc('posted_patients', patientId, updated);
        }
        fetchPostedPatients();
        
        // Update detail dialog
        if (selectedPatient && selectedPatient.id === patientId) {
          const updatedSelected = { ...selectedPatient, status: 'open' as const };
          delete updatedSelected.claimedByUid;
          delete updatedSelected.claimedByEmail;
          setSelectedPatient(updatedSelected);
        }
      }
    } catch (err) {
      const target = patients.find(p => p.id === patientId);
      if (target) {
        const updated = { ...target, status: 'open' as const };
        delete updated.claimedByUid;
        delete updated.claimedByEmail;
        await dbLocal.setDoc('posted_patients', patientId, updated);
        fetchPostedPatients();
        if (selectedPatient && selectedPatient.id === patientId) {
          setSelectedPatient(updated);
        }
      }
    }
  };

  // Direct cleanup/deletion of a post to keep UI tidy
  const handleDeletePost = async (patientId: string) => {
    try {
      const store = localStorage.getItem('acadian_db_posted_patients');
      if (store) {
        const parsed = JSON.parse(store) as PostedPatient[];
        const filtered = parsed.filter(p => p.id !== patientId);
        localStorage.setItem('acadian_db_posted_patients', JSON.stringify(filtered));
      }
      setPatients(prev => prev.filter(p => p.id !== patientId));
      if (selectedPatient?.id === patientId) {
        setSelectedPatient(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Match corresponding doctor avatar
  const getDoctorAvatar = (docName: string) => {
    const specialtyParsed = SPECIALISTS.find(d => docName.toLowerCase().includes(d.name.replace("Dr. ", "").split(",")[0].toLowerCase()));
    return specialtyParsed?.avatar || "https://vibrahealthcare.com/wp-content/uploads/2021/10/2019-07-16-International-Nurses-1030x687.jpeg";
  };

  // Filters calculation
  const filteredPatients = patients.filter(pat => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      pat.patientName.toLowerCase().includes(query) ||
      pat.condition.toLowerCase().includes(query) ||
      pat.doctorName.toLowerCase().includes(query) ||
      (pat.description && pat.description.toLowerCase().includes(query));

    if (filterMode === 'open') {
      return matchesSearch && pat.status === 'open';
    }
    if (filterMode === 'mine') {
      return matchesSearch && pat.claimedByUid === user?.uid;
    }
    return matchesSearch;
  });

  if (!user) {
    return (
      <div id="posted-patients-section" className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 text-center space-y-6 animate-in fade-in duration-300">
        <div className="mx-auto h-16 w-16 rounded-3xl bg-cyan-50 flex items-center justify-center text-cyan-600 border border-cyan-100">
          <Layers className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <span className="text-cyan-600 font-mono text-[11px] font-bold uppercase tracking-widest bg-cyan-50 px-3 py-1 rounded-full">
            Restricted Secure Access
          </span>
          <h1 className="font-sans text-3xl font-bold tracking-tight text-slate-800 mt-2">
            Acadian Connection Board
          </h1>
          <p className="font-sans text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Doctors publish active case files. Sign in and claim cases that relate to you to instantly access direct care channels.
          </p>
        </div>
        <div className="bg-white border border-slate-100 rounded-3xl p-6 max-w-md mx-auto shadow-sm space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Due to privacy protection, patient confidentiality, and medical disclosure standards, accessing the active Case Profiles Registry requires a verified Acadian folder account.
          </p>
          <button
            onClick={onOpenAuth}
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-md shadow-cyan-100"
          >
            Authenticate / Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="posted-patients-section" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 space-y-8 animate-in fade-in duration-300">
      
      {/* Visual Header Indicator */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <span className="text-cyan-600 font-mono text-[11px] font-bold uppercase tracking-widest bg-cyan-50 px-3 py-1 rounded-full">
            Clinical Matching Portal
          </span>
          <h1 className="font-sans text-3xl font-bold tracking-tight text-slate-800 mt-2">
            Acadian Connection Board
          </h1>
          <p className="font-sans text-xs text-slate-500 mt-1">
            Doctors publish active case files. Sign in and claim cases that relate to you to instantly access direct care channels.
          </p>
        </div>

        {/* Route Selector Tabs styling */}
        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl shrink-0 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('board')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
              activeTab === 'board'
                ? 'bg-white text-cyan-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Patient Directory
          </button>
          
          {isAdmin && (
            <button
              onClick={() => setActiveTab('post')}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                activeTab === 'post'
                  ? 'bg-white text-cyan-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Doctors Registry Portal
            </button>
          )}
        </div>
      </div>

      {activeTab === 'board' ? (
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          
          {/* LEFT COLUMN: Filters + Cards Grid */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Realtime Search & Filters Row */}
            <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
              
              {/* Dynamic search bar */}
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Query condition, physician..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500/80 focus:ring-1 focus:ring-cyan-500/30 transition-all"
                />
              </div>

              {/* Filtering pills */}
              <div className="flex items-center space-x-1.5 w-full sm:w-auto">
                <button
                  onClick={() => setFilterMode('all')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 text-[11px] font-sans font-semibold rounded-lg border transition ${
                    filterMode === 'all'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Cases ({patients.length})
                </button>
                <button
                  onClick={() => setFilterMode('open')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 text-[11px] font-sans font-semibold rounded-lg border transition ${
                    filterMode === 'open'
                      ? 'bg-cyan-600 border-cyan-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Unclaimed
                </button>
                <button
                  onClick={() => {
                    if (!user) {
                      onOpenAuth();
                      return;
                    }
                    setFilterMode('mine');
                  }}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 text-[11px] font-sans font-semibold rounded-lg border transition ${
                    filterMode === 'mine'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  My Claims ({patients.filter(p => p.claimedByUid === user?.uid).length})
                </button>
              </div>

            </div>

            {/* Board Listings Render */}
            {loading ? (
              <div className="text-center py-20 bg-white border border-slate-100 rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto"></div>
                <p className="text-xs text-slate-400 mt-3 font-mono">Connecting securely to Acadian clinical directory...</p>
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-16 bg-white border border-slate-100 rounded-2xl p-6">
                <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <h3 className="font-sans text-sm font-bold text-slate-700">No fitting patient criteria</h3>
                <p className="font-sans text-xs text-slate-400 max-w-xs mx-auto mt-1">
                  We currently do not hold posted cases matching this diagnostic filter. Create one via the Doctor Terminal!
                </p>
                {filterMode === 'mine' && (
                  <button 
                    onClick={() => setFilterMode('all')}
                    className="mt-4 text-xs font-bold text-cyan-600 hover:underline"
                  >
                    View overall board directory
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredPatients.map((pat) => {
                  const isMine = pat.claimedByUid === user?.uid;
                  return (
                    <div
                      id={`patient-card-${pat.id}`}
                      key={pat.id}
                      onClick={() => setSelectedPatient(pat)}
                      className={`group cursor-pointer rounded-2xl border bg-white p-5 shadow-sm hover:shadow-md transition-all duration-200 relative overflow-hidden flex flex-col justify-between ${
                        isMine 
                          ? 'border-emerald-600/40 ring-1 ring-emerald-500/20 bg-emerald-50/5' 
                          : pat.status === 'claimed'
                            ? 'border-slate-100 opacity-65'
                            : 'border-slate-100 hover:border-cyan-500/30'
                      }`}
                    >
                      {/* Active Status Badge tag */}
                      <div className="absolute right-3.5 top-3.5">
                        {isMine ? (
                          <span className="flex items-center gap-1 text-[9px] font-bold tracking-wider font-mono text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full uppercase">
                            <UserCheck className="h-3 w-3" /> Linked to Me
                          </span>
                        ) : pat.status === 'claimed' ? (
                          <span className="text-[9px] font-bold tracking-wider font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full uppercase">
                            Claimed / Registered
                          </span>
                        ) : (
                          <span className="text-[9px] font-bold tracking-wider font-mono text-cyan-700 bg-cyan-100 px-2 py-0.5 rounded-full uppercase animate-pulse">
                            Needs Match
                          </span>
                        )}
                      </div>

                      <div className="space-y-3.5">
                        <div className="flex items-center space-x-2.5">
                          {pat.imageUrl ? (
                            <img
                              src={pat.imageUrl}
                              alt={pat.patientName}
                              referrerPolicy="no-referrer"
                              className="h-9 w-9 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center font-bold text-xs text-slate-600 shrink-0 font-sans">
                              {pat.patientName.split(' ').map(n => n[0]).join('')}
                            </div>
                          )}
                          <div>
                            <h4 className="font-sans text-xs font-bold text-slate-800">
                              Patient Profile: {pat.patientName}
                            </h4>
                            <p className="text-[10px] font-mono font-semibold text-slate-400 mt-0.5">
                              {pat.age} Yrs old • {pat.gender}
                            </p>
                          </div>
                        </div>

                        {/* Condition Header section */}
                        <div>
                          <span className="text-[9px] uppercase font-bold tracking-widest text-cyan-600 font-mono">
                            Diagnostic Case
                          </span>
                          <h5 className="font-sans text-xs sm:text-sm font-bold text-slate-800 tracking-tight leading-snug mt-0.5 group-hover:text-cyan-600 transition">
                            {pat.condition}
                          </h5>
                          <p className="font-sans text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                            {pat.description}
                          </p>
                        </div>
                      </div>

                      {/* Doctor attending row */}
                      <div className="mt-5 pt-3.5 border-t border-slate-50 flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <img 
                            src={getDoctorAvatar(pat.doctorName)}
                            alt="Physician Avatar"
                            referrerPolicy="no-referrer"
                            className="h-6 w-6 rounded-full object-cover border border-slate-100 shrink-0" 
                          />
                          <div className="text-[10px]">
                            <p className="text-slate-400 font-medium font-sans">Attending Specialist</p>
                            <p className="text-slate-700 font-bold font-sans">{pat.doctorName}</p>
                          </div>
                        </div>

                        {/* Easy Delete for management control */}
                        {isAdmin && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePost(pat.id);
                            }}
                            className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Remove posted patient lead"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Interactive Details / Action Box */}
          <div className="lg:col-span-4 bg-white border border-slate-100 shadow-xl rounded-2xl p-6 space-y-6 sticky top-24">
            
            {selectedPatient ? (
              <div className="space-y-6 animate-in fade-in duration-200">
                
                {/* Visual Header */}
                <div className="flex items-start gap-3.5 justify-between">
                  <div className="flex gap-3 items-center">
                    {selectedPatient.imageUrl ? (
                      <img
                        src={selectedPatient.imageUrl}
                        alt={selectedPatient.patientName}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 rounded-2xl object-cover border border-slate-100 shadow-sm"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center font-bold text-cyan-700 text-sm font-sans shrink-0">
                        {selectedPatient.patientName.split(' ').map(n => n[0]).join('')}
                      </div>
                    )}
                    <div>
                      <span className="text-[10px] font-bold text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded uppercase font-mono">
                        Active Board File
                      </span>
                      <h3 className="font-sans text-lg font-bold text-slate-800 tracking-tight mt-1">
                        {selectedPatient.patientName} Profile
                      </h3>
                      <p className="text-xs font-mono font-semibold text-slate-400 mt-0.5">
                        Age: {selectedPatient.age} • biological Gender: {selectedPatient.gender}
                      </p>
                    </div>
                  </div>

                  <button 
                    onClick={() => setSelectedPatient(null)}
                    className="p-1 hover:bg-slate-50 border border-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-4 text-xs font-sans text-slate-600">
                  
                  {/* Diagnosis detail block */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100/50">
                    <strong className="text-slate-800 uppercase text-[10px] tracking-wide block mb-1">
                      Target Clinical Diagnosis
                    </strong>
                    <span className="font-bold text-slate-800 text-xs sm:text-sm">{selectedPatient.condition}</span>
                    <p className="mt-2 text-slate-500 leading-relaxed text-[11px] font-medium">
                      {selectedPatient.description}
                    </p>
                  </div>

                  {/* Primary claim handler action decisions */}
                  <div className="pt-2">
                    {selectedPatient.claimedByUid === user?.uid ? (
                      <div className="space-y-4">
                        {/* Linked success status marker */}
                        <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 flex gap-2.5 text-emerald-800">
                          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <strong className="text-[11px] block text-emerald-900 font-bold">Successfully Connected!</strong>
                            <p className="text-[10px] leading-relaxed text-emerald-700">
                              Your patient folder is securely coupled with this online lead. Directly establish communication below.
                            </p>
                          </div>
                        </div>

                        {/* CLINICIAN CONTACT HELPLINES - MANDATE REQUISITE CARDS */}
                        <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-4 border border-cyan-800 shadow-md">
                          
                          <div className="flex items-center space-x-3 pb-3 border-b border-white/10">
                            <img 
                              src={getDoctorAvatar(selectedPatient.doctorName)}
                              alt="Attending physician avatar"
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 rounded-full border border-white/20 object-cover shrink-0"
                            />
                            <div>
                              <strong className="text-xs block text-cyan-300">ATTENDING CLINICIAN</strong>
                              <span className="font-sans text-xs font-bold text-white block">{selectedPatient.doctorName}</span>
                            </div>
                          </div>

                          <div className="space-y-3 font-sans text-xs">
                            
                            {/* Doctor Email CTA */}
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex gap-2">
                                <Mail className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                                <div>
                                  <span className="text-slate-400 text-[10px] block font-mono">OFFICE ELECTRONIC MAIL</span>
                                  <span className="text-[11px] font-bold tracking-tight text-white">{selectedPatient.doctorEmail}</span>
                                </div>
                              </div>
                              <a 
                                href={`mailto:${selectedPatient.doctorEmail}?subject=Acadian%20Medical%20Center%20Case%20Inquiry%20-%20${selectedPatient.patientName}`}
                                className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white font-semibold text-[10px] rounded-lg border border-white/10 transition"
                              >
                                Email
                              </a>
                            </div>

                            {/* Doctor WhatsApp CTA */}
                            {selectedPatient.doctorWhatsapp && (
                              <div className="flex items-start justify-between gap-2.5 pt-2 border-t border-white/10">
                                <div className="flex gap-2">
                                  <MessageCircle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="text-slate-400 text-[10px] block font-mono">WHATSAPP SECURED MESSAGE</span>
                                    <span className="text-[11px] font-bold tracking-tight text-white">{selectedPatient.doctorWhatsapp}</span>
                                  </div>
                                </div>
                                <a 
                                  href={`https://wa.me/${selectedPatient.doctorWhatsapp.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[10px] rounded-lg border border-emerald-500 transition-all flex items-center gap-1 shadow-sm"
                                >
                                  WhatsApp
                                </a>
                              </div>
                            )}

                          </div>

                        </div>

                        <button
                          onClick={() => handleUnclaimPatient(selectedPatient.id)}
                          className="w-full text-center py-2 text-[10px] text-slate-400 hover:text-rose-600 font-bold uppercase tracking-wider transition"
                        >
                          Revoke Patient Profile Relationship Link
                        </button>
                      </div>
                    ) : selectedPatient.status === 'claimed' ? (
                      <div className="rounded-xl bg-slate-50 text-slate-500 p-4 border border-slate-100 flex items-start gap-2.5">
                        <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-400" />
                        <p className="text-[11px] leading-relaxed">
                          This case lead is already safely linked to another active patient. If you believe this is in error, reach Acadian Reception immediately.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          If this clinical case profile relates directly to you or your dependant, click below to establish the primary caretaker link.
                        </p>
                        
                        <button
                          onClick={() => handleSelectPatient(selectedPatient.id)}
                          className="w-full py-3 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-cyan-100 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Link2 className="h-4 w-4" />
                          Choose this Patient (Relates to Me)
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ROUTE REDIRECT: FOLLOW ROUTE TO BOOK APPOINTMENT */}
                  <div className="pt-4 border-t border-slate-100/80 mt-5 space-y-2">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-cyan-600 font-mono block">
                      Connect Care Channel
                    </span>
                    <button
                      onClick={() => {
                        if (onBookWithDoctor) {
                          onBookWithDoctor(selectedPatient.doctorName);
                        }
                      }}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Calendar className="h-4.5 w-4.5 text-emerald-100" />
                      Book Consultation with Clinician
                    </button>
                  </div>

                </div>

              </div>
            ) : (
              <div className="text-center py-10 text-slate-400 space-y-3.5">
                <Briefcase className="h-10 w-10 mx-auto text-slate-300" />
                <h4 className="font-sans text-xs font-bold text-slate-600">Case Ledger Inspection</h4>
                <p className="font-sans text-[11px] text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Select any posted patient card in the directory list to examine the clinical symptoms and access direct Email or WhatsApp credentials for the physician.
                </p>
              </div>
            )}

          </div>

        </div>
      ) : (
        
        /* DOCTOR POST FORM PANEL ROUTE */
        <div className="max-w-2xl mx-auto bg-white border border-slate-100 shadow-xl rounded-2xl p-6 md:p-8">
          
          <div className="space-y-1 pb-4 border-b border-slate-100">
            <h2 className="font-sans text-xl font-bold text-slate-800 flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-cyan-600" />
              Doctor Case Publication Console
            </h2>
            <p className="font-sans text-xs text-slate-400">
              Only authorized Acadian Clinic physicians are certified to list matching patient indicators. HIPAA disclosure laws apply.
            </p>
          </div>

          <form onSubmit={handlePostPatientSubmit} className="space-y-5 pt-6 font-sans">
            
            {formStatusMessage && (
              <div className={`p-4 rounded-xl border text-xs font-semibold ${
                formStatusMessage.type === 'success' 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                  : 'bg-rose-50 border-rose-100 text-rose-800'
              }`}>
                {formStatusMessage.text}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              
              {/* Initials & Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase block">
                  Patient Initials / Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Patient L. B. or John Doe"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 transition-all"
                  required
                />
              </div>

              {/* Age */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase block">
                  Age
                </label>
                <input
                  type="number"
                  placeholder="Yrs"
                  value={formAge}
                  onChange={(e) => setFormAge(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 transition-all"
                  required
                />
              </div>

            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              
              {/* biological gender */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase block">
                  biological Gender
                </label>
                <select
                  value={formGender}
                  onChange={(e) => setFormGender(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-cyan-500 transition-all"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other / Non-disclosed</option>
                </select>
              </div>

              {/* Physician dropdown selection */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase block">
                  Assigned Attending Clinician
                </label>
                <select
                  value={formDoctorId}
                  onChange={(e) => setFormDoctorId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-cyan-500 transition-all"
                >
                  {SPECIALISTS.map(doc => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} ({doc.specialty})
                    </option>
                  ))}
                </select>
              </div>

            </div>

            {/* Diagnostic headline */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase block">
                Primary Diagnosis & Symptoms summary
              </label>
              <input
                type="text"
                placeholder="e.g. Chronic Neurological Vertigo Cluster Follow-up"
                value={formCondition}
                onChange={(e) => setFormCondition(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 transition-all"
                required
              />
            </div>

            {/* Case detailed note */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase block">
                Clinical Case Narrative Description
              </label>
              <textarea
                rows={3}
                placeholder="Disclose details regarding patient symptom history, recommended regular lifestyle diagnostics, and weekly telemetry review guidelines."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 transition-all"
              />
            </div>

            {/* Dynamic Credentials section */}
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <span className="text-[10px] uppercase font-bold tracking-wider text-rose-500 block">
                Physician Attending Helpline Routing
              </span>

              <div className="grid gap-4 sm:grid-cols-2">
                
                {/* Doctor email */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase block">
                    Doctor Secure Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="email"
                      placeholder="e.g. physician@acadianclinical.org"
                      value={formDocEmail}
                      onChange={(e) => setFormDocEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 transition-all"
                      required
                    />
                  </div>
                </div>

                {/* Doctor Whatsapp */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase block">
                    Doctor WhatsApp Number
                  </label>
                  <div className="relative">
                    <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="e.g. +15551234567"
                      value={formDocWhatsapp}
                      onChange={(e) => setFormDocWhatsapp(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 transition-all"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* Publishing Submit CTA */}
            <div className="pt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('board')}
                className="px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
              
              <button
                type="submit"
                className="px-6 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-md cursor-pointer"
              >
                Publish Case File to Website
              </button>
            </div>

          </form>

        </div>
      )}

    </div>
  );
}
