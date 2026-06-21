import React from 'react';
import { Calendar, Shield, Activity, Star, Award, MapPin } from 'lucide-react';

interface HeroProps {
  onNavigate: (view: 'home' | 'portal' | 'book' | 'posted-patients' | 'admin' | 'veterinary') => void;
}

export default function Hero({ onNavigate }: HeroProps) {
  const [scrollY, setScrollY] = React.useState(0);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="flex flex-col w-full">
      <div id="hero-parallax-container" className="relative overflow-hidden bg-slate-950 text-white min-h-[600px] flex items-center py-12 lg:py-16">
        
        {/* Ambient high-integrity medical background looping video with parallax physics */}
        <div 
          className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
          style={{ transform: `translateY(${scrollY * 0.35}px)` }}
        >
          <video
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover opacity-70 scale-110"
            src="https://assets.mixkit.co/videos/33219/33219-720.mp4"
          />
          {/* Subtle gradient layers for elegant readability & video spotlight highlight */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/40 to-slate-950"></div>
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950 to-transparent"></div>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 w-full text-center flex flex-col items-center">
          <div 
            className="space-y-6 flex flex-col items-center text-center"
            style={{ transform: `translateY(${scrollY * -0.04}px)` }}
          >
            <div className="inline-flex items-center space-x-1.5 rounded-full bg-cyan-500/20 px-3.5 py-1 text-xs font-bold text-cyan-300 border border-cyan-400/30 backdrop-blur-sm">
              <Award className="h-4 w-4" />
              <span>Top-Tier Hospital Rating in 2026</span>
            </div>

            <h1 className="font-sans text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight drop-shadow-md">
              Precision Medicating. <br />
              <span className="text-cyan-400 drop-shadow-sm">Uncompromising Compassion.</span>
            </h1>

            <p className="font-sans text-sm sm:text-base text-slate-100 max-w-2xl leading-relaxed font-semibold drop-shadow-lg">
              Acadian Medical Center brings together globally accomplished clinical specialists, state-of-the-art diagnostic facilities, and a secure online patient archive. Book consultations and access patient folders instantly under advanced data protection safety.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                onClick={() => onNavigate('book')}
                className="flex items-center space-x-2 rounded-xl bg-cyan-600 px-6 py-3 font-sans text-sm font-semibold text-white hover:bg-cyan-700 hover:scale-[1.02] shadow-lg shadow-cyan-950/50 transition-all cursor-pointer"
              >
                <Calendar className="h-4.5 w-4.5" />
                <span>Book Appointment Now</span>
              </button>

              <button
                onClick={() => onNavigate('portal')}
                className="flex items-center space-x-2 rounded-xl bg-slate-900/90 border border-slate-700/80 px-6 py-3 font-sans text-sm font-semibold text-white backdrop-blur-sm hover:bg-slate-800 transition cursor-pointer"
              >
                <Shield className="h-4.5 w-4.5 text-cyan-400" />
                <span>Open Patient Portal</span>
              </button>
            </div>

            {/* Value props bullets */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-800/80 pt-6 max-w-3xl w-full text-center">
              <div className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-100 drop-shadow-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-cyan-500/25 text-cyan-300 font-bold">✓</span>
                <span>HIPAA Vault Archiving</span>
              </div>
              <div className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-100 drop-shadow-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-cyan-500/25 text-cyan-300 font-bold">✓</span>
                <span>Stripe Secure Payments</span>
              </div>
              <div className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-100 drop-shadow-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-cyan-500/25 text-cyan-300 font-bold">✓</span>
                <span>AI Support Concierge</span>
              </div>
              <div className="flex items-center justify-center space-x-2 text-xs font-bold text-slate-100 drop-shadow-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-cyan-500/25 text-cyan-300 font-bold">✓</span>
                <span>Twilio SMS Reminders</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* EMERGENCY UNIT 24/7 BAR PLACED DIRECTLY BELOW THE VIDEO */}
      <div className="relative z-20 w-full bg-red-650 border-y border-red-700/80 text-white shadow-xl bg-gradient-to-r from-red-700 via-red-650 to-red-800">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-red-100 font-mono">EMERGENCY UNIT ACTIVE</p>
              <h3 className="text-sm font-black tracking-wide text-white">Full-Scale Trauma & Resuscitation Center on Standby 24/7</h3>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="text-center sm:text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-red-200">TRAUMA CAPABILITY</p>
              <p className="text-xs font-semibold text-white">Level 1 Emergency Physician Staffed</p>
            </div>
            <div className="h-8 w-px bg-red-500/40 hidden sm:block" />
            <a 
              href="tel:+15795660479" 
              className="flex items-center space-x-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 hover:scale-[1.02] transition-all shadow-md cursor-pointer"
            >
              <Activity className="h-4 w-4 text-red-600" />
              <span>CALL +15795660479</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
