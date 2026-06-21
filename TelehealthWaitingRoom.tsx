import React from 'react';
import { 
  Heart, 
  Sparkles, 
  Baby, 
  Send, 
  Activity, 
  ShieldCheck, 
  RefreshCw, 
  Sprout, 
  User, 
  HelpCircle,
  Clock,
  CheckCircle2,
  ChevronRight,
  Bookmark
} from 'lucide-react';

interface DailyWellnessTip {
  category: string;
  title: string;
  quickSummary: string;
  tips: string[];
  categoryFocus: string;
  quote: string;
}

export default function HealthWellnessSection() {
  const [tip, setTip] = React.useState<DailyWellnessTip | null>(null);
  const [loadingTip, setLoadingTip] = React.useState(true);
  const [userQuery, setUserQuery] = React.useState("");
  const [aiAnswer, setAiAnswer] = React.useState<string | null>(null);
  const [submittingQuery, setSubmittingQuery] = React.useState(false);
  const [galleryFilter, setGalleryFilter] = React.useState<'all' | 'maternity' | 'newborns' | 'patients'>('all');

  // Load the wellness tip from our server endpoint
  const fetchDailyTip = async () => {
    setLoadingTip(true);
    try {
      const res = await fetch("/api/wellness-tips");
      if (res.ok) {
        const data = await res.json();
        setTip(data);
      }
    } catch (err) {
      console.error("Failed to load wellness tip:", err);
    } finally {
      setLoadingTip(false);
    }
  };

  React.useEffect(() => {
    fetchDailyTip();
  }, []);

  // Handle submitting custom preventative medical questions to the Gemini API
  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim()) return;

    setSubmittingQuery(true);
    setAiAnswer(null);
    try {
      const res = await fetch("/api/wellness-ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userQuery })
      });
      if (res.ok) {
        const data = await res.json();
        setAiAnswer(data.text);
      } else {
        setAiAnswer("Our preventative specialists are currently offline attending outpatient wards. Please resubmit your inquiry in a folder review session.");
      }
    } catch (err) {
      console.error(err);
      setAiAnswer("Could not reach the clinical advisory server. Please check your internet connection.");
    } finally {
      setSubmittingQuery(false);
    }
  };

  // High quality photo collections for Expecting Mothers, Newborns, and Patient Care
  const photoDataset = [
    // Pregnant mothers / Maternity
    {
      id: "img_m_1",
      category: "maternity",
      src: "https://img.freepik.com/premium-photo/house-relax-woman-sofa-pregnancy-happiness-with-smile-care-rubbing-belly-apartment-person-girl-couch-break-calm-with-maternity-stomach-prenatal-with-pregnant-lounge_590464-502657.jpg",
      alt: "Serene pregnant woman smiling in maternity lounge",
      title: "Meditative Prenatal Care",
      desc: "Promoting physical ease, hydration, and positive mental state during the late third trimester."
    },
    {
      id: "img_m_2",
      category: "maternity",
      src: "https://www.shutterstock.com/image-photo/man-embracing-his-wife-pregnant-260nw-74706994.jpg",
      alt: "Expecting mother holding belly tenderly",
      title: "Maternal Health Support",
      desc: "Comprehensive check-ups to monitor baby growth indices and regulate arterial maternal pressures."
    },
    {
      id: "img_m_3",
      category: "maternity",
      src: "https://goqii.com/blog/wp-content/uploads/shutterstock_190732922-1024x681.jpg",
      alt: "Maternity yoga stretch session",
      title: "Low-impact Maternity Fitness",
      desc: "Gentle physical therapy exercises configured safely for high-flexibility prenatal preparation."
    },
    {
      id: "img_m_4",
      category: "maternity",
      src: "https://neonest.in/wp-content/uploads/2024/01/consultation-young-pregnant-woman-with-her-doctor_186202-1854.jpg",
      alt: "Maternal clinic checkup counseling",
      title: "Prenatal Nutrition Consultation",
      desc: "Specialist consultation to structure potassium, calcium, and mineral-dense nutrition programs."
    },

    // Newborn Babies
    {
      id: "img_n_1",
      category: "newborns",
      src: "https://static.vecteezy.com/system/resources/previews/067/236/868/large_2x/sweet-baby-sleeping-peacefully-adorable-infant-in-soft-white-bedding-enjoying-a-calm-and-tranquil-rest-a-tender-image-of-innocen-free-photo.jpeg",
      alt: "Sweet sleeping newborn infant on soft sheets",
      title: "Safe Sleep Cradle Environments",
      desc: "Providing instructions and support for maintaining optimal sleeping climates to avoid early SIDS risk vectors."
    },
    {
      id: "img_n_2",
      category: "newborns",
      src: "https://media.istockphoto.com/id/1661112209/photo/baby-feet-in-parents-hands.jpg?s=612x612&w=0&k=20&c=_Q4cbL_EazfzDM2Fzyeo8neb926wf9y3w1mfZo77O0g=",
      alt: "Infant feet cradled by parental hands",
      title: "Healthy Neonatological Growth",
      desc: "Assisting parents with neonate skin protection protocols and early pediatric reflexes."
    },
    {
      id: "img_n_3",
      category: "newborns",
      src: "https://www.shutterstock.com/image-photo/female-indian-pediatrician-examining-little-260nw-2623914729.jpg",
      alt: "Newborn baby being examined by pediatric clinician",
      title: "Comprehensive Pediatric Review",
      desc: "Routine wellness monitoring including lipid skin checks and pediatric cardiovascular screening."
    },
    {
      id: "img_n_4",
      category: "newborns",
      src: "https://zarminali.com/hs-fs/hubfs/iStock-1958751199%201-min.jpg?width=1414&height=1414&name=iStock-1958751199%201-min.jpg",
      alt: "Compassionate pediatric clinician holding standard infant scale",
      title: "Sensory & Cognitive Screening",
      desc: "Early auditory and visual response diagnostics in a friendly, comfortable setting."
    },

    // Patients
    {
      id: "img_p_1",
      category: "patients",
      src: "https://www.hillsborohealth.org/sites/default/files/2025-03/Outpatient%20Nursing%20Services%20iStock-1181263076_0.jpg",
      alt: "Clinical nurse checking outpatient",
      title: "Preventative Cardiology Checks",
      desc: "Diagnostic blood pressure metrics and sound physical cardiac screening slots."
    },
    {
      id: "img_p_2",
      category: "patients",
      src: "https://www.shutterstock.com/image-photo/senior-doctor-tablet-man-patient-260nw-2305704269.jpg",
      alt: "Warm consult between clinical doctor and senior patient",
      title: "Geriatric & Longevity Planning",
      desc: "Designing low-impact cardio programs and routine vitamin profiles to secure vibrant seniors."
    },
    {
      id: "img_p_3",
      category: "patients",
      src: "https://img.freepik.com/free-photo/old-man-retirement-home_23-2147788041.jpg?semt=ais_incoming&w=740&q=80",
      alt: "Outpatient rehabilitation and analysis",
      title: "Orthopedic Rehabilitation Wards",
      desc: "Restoring range of joint motion and optimizing bone mass indexes through safe diagnostics."
    },
    {
      id: "img_p_4",
      category: "patients",
      src: "https://clinicalamed.com/storage/2025/08/blood-test-and-diagnostics.webp",
      alt: "Medical lab diagnostic test checking",
      title: "Biochemical Lab Profiles",
      desc: "Preventative blood chemistry screenings to capture lipid counts and cholesterol markers."
    }
  ];

  const filteredPhotos = galleryFilter === 'all' 
    ? photoDataset 
    : photoDataset.filter(item => item.category === galleryFilter);

  return (
    <div id="health-wellness-root" className="space-y-16 animate-in fade-in duration-500">
      
      {/* 1. INITIAL SHIELD KEYSTONE BANNER */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-4">
        <div className="bg-slate-900 overflow-hidden rounded-3xl border border-slate-800 shadow-2xl relative">
          {/* Subtle background glow effect */}
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-indigo-500/5 blur-3xl pointer-events-none" />

          <div className="relative z-10 px-6 py-12 md:p-16 lg:flex lg:items-center lg:justify-between gap-12">
            <div className="max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-widest text-cyan-400 bg-cyan-950 border border-cyan-800/60">
                <Sparkles className="h-3 w-3 animate-pulse" /> Preventative Care Initiative
              </span>
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-sans font-extrabold tracking-tight text-white leading-none">
                Preventative Clinical <span className="text-cyan-400">Department</span>
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm md:text-base leading-relaxed max-w-xl">
                We believe healthcare starts long before you reach our treatment rooms. Discover our dedicated maternal wellness portals, newborn care benchmarks, and automated clinical guidance systems designed to safeguard active families.
              </p>
              
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                  <span>Interactive AI Advisory</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                  <span>Daily Preventative Tips</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                  <span>Clinical Photo Records</span>
                </div>
              </div>
            </div>

            {/* Diagnostic Stats Panel */}
            <div className="mt-8 lg:mt-0 grid grid-cols-2 gap-4 shrink-0 max-w-sm w-full font-mono">
              <div id="stat-wellness-families" className="bg-slate-950/70 p-4 border border-slate-800 rounded-2xl">
                <span className="text-xs text-slate-500 block uppercase font-bold text-[9px] tracking-widest">Active Families</span>
                <span className="text-2xl font-black text-white mt-1 block">4,820+</span>
                <span className="text-[10px] text-cyan-400 font-semibold block mt-1">Acadian Care Area</span>
              </div>
              <div id="stat-wellness-prevention" className="bg-slate-950/70 p-4 border border-slate-800 rounded-2xl">
                <span className="text-xs text-slate-500 block uppercase font-bold text-[9px] tracking-widest">Prevention Rate</span>
                <span className="text-2xl font-black text-cyan-400 mt-1 block">94.2%</span>
                <span className="text-[10px] text-slate-400 font-semibold block mt-1">Standard Target</span>
              </div>
              <div id="stat-wellness-newborns" className="bg-slate-950/70 p-4 border border-slate-800 rounded-2xl">
                <span className="text-xs text-slate-500 block uppercase font-bold text-[9px] tracking-widest">Newborn Infants</span>
                <span className="text-2xl font-black text-white mt-1 block">1,150+</span>
                <span className="text-[10px] text-emerald-400 font-semibold block mt-1">Healthy Deliveries</span>
              </div>
              <div id="stat-wellness-moms" className="bg-slate-950/70 p-4 border border-slate-800 rounded-2xl">
                <span className="text-xs text-slate-500 block uppercase font-bold text-[9px] tracking-widest">Maternal Enrolls</span>
                <span className="text-2xl font-black text-emerald-400 mt-1 block">890+</span>
                <span className="text-[10px] text-slate-400 font-semibold block mt-1">Registered Mothers</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FIRST PARALLAX SCROLL DIVIDER (Serene Newborn Close-Up) */}
      <section className="relative h-[280px] bg-fixed bg-cover bg-center flex items-center justify-center overflow-hidden" 
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1531983412531-1f49a365ffed?auto=format&fit=crop&q=80&w=1600&h=600')` }}>
        {/* Soft elegant vignette overlay */}
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs" />
        
        <div className="relative z-10 text-center max-w-2xl px-6 space-y-3">
          <Baby className="h-8 w-8 text-cyan-300 mx-auto animate-bounce duration-1000" />
          <h3 className="text-2xl md:text-3xl font-sans font-extrabold tracking-tight text-white">
            "Every baby deserves a warm, protected beginning."
          </h3>
          <p className="text-cyan-200 text-xs font-mono font-medium tracking-wide uppercase">
            Acadian Maternal & Pediatric Care • Certified safe diagnostics
          </p>
        </div>
      </section>

      {/* 3. GEMINI AI DAILY MEDICAL TIPS DOCK */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          
          {/* Daily Tip Display Board (8 columns) */}
          <div id="daily-wellness-tip-board" className="lg:col-span-7 bg-white border border-slate-100 shadow-xl rounded-2xl p-6 md:p-8 space-y-6 relative overflow-hidden">
            <span className="absolute top-0 right-0 w-36 h-36 rounded-full bg-cyan-50/50 blur-2xl pointer-events-none" />
            
            <div className="flex items-center justify-between border-b border-slate-50 pb-4">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-cyan-50 border border-cyan-100 rounded-xl flex items-center justify-center text-cyan-600">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans text-lg font-extrabold text-slate-800">Daily Medical Advisory</h3>
                  <p className="text-[10px] font-mono font-medium text-slate-400">Generated securely by Acadian Gemini Specialist</p>
                </div>
              </div>

              <button
                id="btn-refresh-wellness-tip"
                onClick={fetchDailyTip}
                disabled={loadingTip}
                className="p-2 border border-slate-100 hover:border-cyan-200 rounded-xl hover:bg-cyan-50 text-slate-400 hover:text-cyan-600 transition duration-200"
                title="Refresh Medical Advisor Recommendations"
              >
                <RefreshCw className={`h-4 w-4 ${loadingTip ? 'animate-spin text-cyan-600' : ''}`} />
              </button>
            </div>

            {loadingTip ? (
              <div className="py-16 text-center space-y-3">
                <RefreshCw className="h-8 w-8 text-cyan-600 animate-spin mx-auto" />
                <p className="text-xs text-slate-400 font-mono">Retrieving today's clinical preventive guidelines...</p>
              </div>
            ) : tip ? (
              <div className="space-y-6 animate-in fade-in duration-300">
                {/* Category & Focus badges */}
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-100">
                    {tip.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider bg-slate-900 text-slate-100">
                    Focus: {tip.categoryFocus}
                  </span>
                </div>

                {/* Tip Main Card Header */}
                <div className="space-y-2">
                  <h4 className="text-xl md:text-2xl font-sans font-extrabold text-slate-800 tracking-tight leading-snug">
                    {tip.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-500 font-sans font-medium italic border-l-2 border-cyan-500 pl-3.5 leading-relaxed">
                    "{tip.quickSummary}"
                  </p>
                </div>

                {/* 3 Detailed Clinician Actions */}
                <div className="space-y-3 pt-2">
                  <strong className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">Preventative Action Steps:</strong>
                  
                  {tip.tips.map((bullet, idx) => (
                    <div id={`bullet-step-${idx}`} key={idx} className="flex items-start gap-3 bg-slate-50 border border-slate-100/40 p-3.5 rounded-xl transition hover:border-cyan-200">
                      <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-cyan-100 text-[10px] font-mono font-bold text-cyan-700 shrink-0 mt-0.5">
                        0{idx + 1}
                      </span>
                      <p className="text-slate-600 text-xs leading-relaxed font-medium">
                        {bullet}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Decorative Quote */}
                <div className="pt-4 border-t border-slate-50 flex items-start gap-3">
                  <Bookmark className="h-5 w-5 text-emerald-600 mt-1 shrink-0" />
                  <p className="text-[11px] font-sans font-bold text-emerald-800/90 leading-relaxed italic bg-emerald-50/70 p-3 rounded-xl border border-emerald-100">
                    "{tip.quote}"
                  </p>
                </div>

              </div>
            ) : (
              <div className="py-12 text-center text-slate-400">
                <p className="text-xs font-mono">No preventative advisory guidelines found.</p>
              </div>
            )}

          </div>

          {/* AI Interactive Specialist Column (5 columns) */}
          <div id="health-wellness-ask-terminal" className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-6 md:p-8 border border-indigo-900 shadow-xl space-y-6">
            
            <div className="space-y-1">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-cyan-400 block">24/7 Concierge Support</span>
              <h3 className="font-sans text-lg font-extrabold text-white flex items-center gap-1.5">
                <Sprout className="h-4.5 w-4.5 text-cyan-400" />
                Preventative Advising AI
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Interrogate our virtual specialist about safe prenatal nutrition, gestational levels, newborn sleep cycles, or cardiorespiratory exercises.
              </p>
            </div>

            <form onSubmit={handleAskQuestion} className="space-y-3">
              <div className="relative">
                <textarea
                  id="wellness-query-input"
                  rows={3}
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="e.g. What are daily fluid recommendations for active pregnant women during summer months?"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-3 text-xs text-white placeholder:text-slate-500 font-sans focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 transition-all resize-none"
                  disabled={submittingQuery}
                  required
                />
              </div>

              <button
                id="btn-submit-wellness-query"
                type="submit"
                disabled={submittingQuery || !userQuery.trim()}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-mono font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-md shadow-cyan-950/60 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submittingQuery ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    Analyzing Medical Corpus...
                  </>
                ) : (
                  <>
                    <Send className="h-3 w-3" />
                    Submit to Care Specialist
                  </>
                )}
              </button>
            </form>

            {/* Answer Display */}
            {aiAnswer && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 max-h-[220px] overflow-y-auto animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center gap-1.5 text-cyan-400">
                  <User className="h-3 w-3" />
                  <span className="text-[10px] font-mono uppercase tracking-widest font-bold">Acadian Advisory:</span>
                </div>
                
                <div className="text-slate-300 text-xs sm:text-xs leading-relaxed space-y-2 whitespace-pre-line font-sans">
                  {aiAnswer}
                </div>

                <div className="border-t border-slate-800 pt-2 text-[9px] text-slate-500 font-mono">
                  Educational guidance only. Always consult your attending Acadian doctor.
                </div>
              </div>
            )}

            {!aiAnswer && !submittingQuery && (
              <div className="border border-dashed border-slate-800 rounded-xl p-4 flex gap-3 text-slate-400 items-start">
                <HelpCircle className="h-4.5 w-4.5 text-slate-500 shrink-0 mt-0.5" />
                <p className="text-[10px] leading-relaxed">
                  Your requests are parsed privately using secure container layers. We do not index queries to protect patient privacy guidelines.
                </p>
              </div>
            )}

          </div>

        </div>
      </section>

      {/* 4. SECOND PARALLAX SCROLL DIVIDER (Pregnant Mother Meditation) */}
      <section className="relative h-[250px] bg-fixed bg-cover bg-center flex items-center justify-center overflow-hidden" 
        style={{ backgroundImage: `url('https://www.bfsuccess.com/wp-content/uploads/new-baby.png')` }}>
        <div className="absolute inset-0 bg-slate-900/60" />
        
        <div className="relative z-10 text-center max-w-2xl px-6 space-y-2.5">
          <Heart className="h-8 w-8 text-rose-400 mx-auto animate-pulse" />
          <h3 className="text-2xl md:text-3xl font-sans font-extrabold tracking-tight text-white">
            Nurturing Mothers, Sustaining Safe Futures
          </h3>
          <p className="text-cyan-200 text-xs font-mono font-medium tracking-wide uppercase">
            Acadian Parkway Medical Center • Proactive prevention benchmarks
          </p>
        </div>
      </section>

      {/* 5. MULTI-CATEGORY DENSE PHOTO GALLERY (Pregnancy, Babies, Patients) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-cyan-600 font-mono text-[10px] font-bold uppercase tracking-widest bg-cyan-50 px-3 py-1 rounded-full">
            Clinical Image Showcase
          </span>
          <h3 className="font-sans text-2xl md:text-3xl font-extrabold tracking-tight text-slate-850">
            Preventative Department In Action
          </h3>
          <p className="font-sans text-xs sm:text-sm text-slate-500 leading-relaxed">
            Acadian's medical staff works across multiple healthcare departments. Browse through high-quality documentation of expecting mothers, serene newborn monitoring sleep chambers, and primary patient checks.
          </p>
        </div>

        {/* Gallery Filtering Pills */}
        <div className="flex flex-wrap gap-2 justify-center">
          <button
            onClick={() => setGalleryFilter('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold font-mono transition border ${
              galleryFilter === 'all' 
                ? 'bg-slate-900 border-slate-900 text-white' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Archives ({photoDataset.length})
          </button>
          <button
            onClick={() => setGalleryFilter('maternity')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold font-mono transition border ${
              galleryFilter === 'maternity' 
                ? 'bg-cyan-600 border-cyan-600 text-white shadow-md shadow-cyan-100' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-cyan-50 hover:text-cyan-600'
            }`}
          >
            Maternity & Expectant Mothers ({photoDataset.filter(p => p.category === 'maternity').length})
          </button>
          <button
            onClick={() => setGalleryFilter('newborns')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold font-mono transition border ${
              galleryFilter === 'newborns' 
                ? 'bg-rose-600 border-rose-600 text-white shadow-md shadow-rose-100' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600'
            }`}
          >
            Newborn Infants & Babies ({photoDataset.filter(p => p.category === 'newborns').length})
          </button>
          <button
            onClick={() => setGalleryFilter('patients')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold font-mono transition border ${
              galleryFilter === 'patients' 
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-100' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-emerald-50 hover:text-emerald-600'
            }`}
          >
            Patient Care & Diagnostics ({photoDataset.filter(p => p.category === 'patients').length})
          </button>
        </div>

        {/* Gallery Image Grid */}
        <div id="wellness-showcase-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 pt-4">
          {filteredPhotos.map((item) => (
            <div 
              id={`gallery-photo-card-${item.id}`}
              key={item.id} 
              className="bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition duration-300 relative overflow-hidden group flex flex-col justify-between"
            >
              <div className="relative aspect-video sm:aspect-square overflow-hidden bg-slate-50 shrink-0">
                <img
                  src={item.src}
                  alt={item.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover select-none group-hover:scale-105 transition duration-500 ease-out"
                />
                
                {/* Overlay Badge */}
                <div className="absolute top-2.5 left-2.5">
                  <span className={`text-[8px] tracking-widest font-bold uppercase font-mono px-2 py-0.5 rounded-md ${
                    item.category === 'maternity' 
                      ? 'bg-cyan-950/80 text-cyan-300 text-cyan-50' 
                      : item.category === 'newborns'
                        ? 'bg-rose-950/80 text-rose-300 text-rose-50'
                        : 'bg-emerald-950/80 text-emerald-300 text-emerald-50'
                  }`}>
                    {item.category}
                  </span>
                </div>
              </div>

              {/* Text Area */}
              <div className="p-4 flex-grow flex flex-col justify-between space-y-1.5">
                <div>
                  <h4 className="font-sans text-xs font-extrabold text-slate-800 truncate">
                    {item.title}
                  </h4>
                  <p className="font-sans text-[11px] text-slate-400 mt-0.5 leading-relaxed line-clamp-2">
                    {item.desc}
                  </p>
                </div>
                
                <div className="pt-2 border-t border-slate-50 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-cyan-600" /> Authorized
                  </span>
                  <span className="font-mono text-[9px] tracking-tight">{item.id.toUpperCase()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

      </section>

    </div>
  );
}
