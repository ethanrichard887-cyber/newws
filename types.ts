import React from 'react';
import { User as UserIcon, Phone, Calendar, ShieldCheck, Heart, LogOut, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';
import { PatientUser } from '../types';
import { dbLocal } from '../firebase';

interface OnboardingModalProps {
  user: PatientUser;
  onComplete: (updated: PatientUser) => void;
  onLogout: () => void;
}

export default function OnboardingModal({ user, onComplete, onLogout }: OnboardingModalProps) {
  const [fullName, setFullName] = React.useState(user.displayName || '');
  const [phone, setPhone] = React.useState(user.phone && user.phone !== 'Not specified' && user.phone !== '+1 (555) 789-0123' ? user.phone : '');
  const [dob, setDob] = React.useState(user.dateOfBirth && user.dateOfBirth !== 'Not specified' && user.dateOfBirth !== '1990-01-01' ? user.dateOfBirth : '');
  const [gender, setGender] = React.useState(user.gender && user.gender !== 'Not specified' && user.gender !== 'Prefer not to say' ? user.gender : 'Female');
  const [insurance, setInsurance] = React.useState(user.insuranceProvider && user.insuranceProvider !== 'No Insurance Specified' && user.insuranceProvider !== 'United Health Premium' ? user.insuranceProvider : '');
  
  const [genderType, setGenderType] = React.useState<'select' | 'custom'>(
    user.gender && !['Male', 'Female', 'Prefer not to say', 'Other', 'Not specified'].includes(user.gender) ? 'custom' : 'select'
  );
  const [customGender, setCustomGender] = React.useState(
    user.gender && !['Male', 'Female', 'Prefer not to say', 'Other', 'Not specified'].includes(user.gender) ? user.gender : ''
  );

  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Field validations
    if (!fullName.trim()) {
      setError('Please enter your full legal name.');
      return;
    }
    if (!phone.trim()) {
      setError('Please provide a mobile alert number for clinic notifications.');
      return;
    }
    if (!dob) {
      setError('Please enter your date of birth.');
      return;
    }
    
    const finalGender = genderType === 'custom' ? customGender.trim() : gender;
    if (genderType === 'custom' && !finalGender) {
      setError('Please specify your custom gender identity.');
      return;
    }

    if (!insurance.trim()) {
      setError('Please enter your insurance carrier or specify "Self-Pay / Cash Pay" if uninsured.');
      return;
    }

    // Age validation check (unlikely future date)
    const birthYear = new Date(dob).getFullYear();
    const currentYear = new Date().getFullYear();
    if (birthYear > currentYear || birthYear < 1900) {
      setError('Please enter a valid historical date of birth.');
      return;
    }

    setLoading(true);
    try {
      const updatedUser: PatientUser = {
        ...user,
        displayName: fullName.trim(),
        phone: phone.trim(),
        dateOfBirth: dob,
        gender: finalGender,
        insuranceProvider: insurance.trim(),
        onboardingCompleted: true,
        updatedAt: Date.now()
      };

      // Store securely on FireStore / DB Safe Fallback
      await dbLocal.setDoc('users', user.uid, updatedUser);
      onComplete(updatedUser);
    } catch (err: any) {
      console.error('Onboarding update failed:', err);
      setError('Unable to store configuration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="onboarding-portal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-100 flex flex-col my-8">
        
        {/* Aesthetic secure top band */}
        <div className="bg-gradient-to-r from-cyan-600 to-indigo-600 h-2 w-full"></div>

        <div className="p-6 sm:p-10 space-y-6">
          
          {/* Header section with brand mark */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600 shadow-inner">
              <ShieldCheck className="h-7 w-7 text-cyan-600 fill-cyan-100 animate-pulse" />
            </div>
            
            <h1 className="font-sans text-xl sm:text-2xl font-black text-slate-800 tracking-tight mt-3">
              Configure Patient Records
            </h1>
            <p className="font-sans text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
              Welcome to Acadian Parkway. High-integrity healthcare requires completing your HIPAA-compliant patient folder prior to utilizing clinic portal features.
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-100 p-3.5 flex items-start gap-2.5 text-xs font-semibold text-rose-600 animate-in fade-in duration-150">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Field 1: User Full Legal Name */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                User Full Legal Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Alexandra Claire Howard"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-sm font-sans focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition bg-white text-slate-800"
              />
              <p className="text-[10px] text-slate-400 mt-1">Must match photographic identity card for eligibility audits.</p>
            </div>

            {/* Grid 2x2 for Phone and DOB */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Field 2: Mobile Alert Number */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  Mobile Alert Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +1 (555) 789-0123"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-sm font-sans focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition bg-white text-slate-800"
                />
                <p className="text-[10px] text-slate-400 mt-1">Used exclusively for clinical notifications & reminders.</p>
              </div>

              {/* Field 3: Date of Birth */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Date of Birth
                </label>
                <input
                  type="date"
                  required
                  value={dob}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-sm font-sans focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition bg-white text-slate-800"
                />
                <p className="text-[10px] text-slate-400 mt-1">Used for medication formulation safety checks.</p>
              </div>

            </div>

            {/* Field 4: Gender Identity */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-slate-400" />
                  Gender Identity
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setGenderType(genderType === 'select' ? 'custom' : 'select');
                    setError('');
                  }}
                  className="text-[10px] font-bold text-cyan-600 hover:text-cyan-700 cursor-pointer"
                >
                  {genderType === 'select' ? 'Specify Custom Identity' : 'Choose Standard List'}
                </button>
              </div>

              {genderType === 'select' ? (
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-sm font-sans bg-white focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition text-slate-800"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-Binary">Non-Binary</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Describe your gender identity"
                  value={customGender}
                  onChange={(e) => setCustomGender(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-sm font-sans focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition bg-white text-slate-800"
                />
              )}
            </div>

            {/* Field 5: Insurance Carrier / Plan Number */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                Insurance Carrier / Plan Number
              </label>
              <input
                type="text"
                required
                placeholder="e.g. BCBS Louisiana #GP-67180-L3 (Or type 'Self-Pay / Uninsured')"
                value={insurance}
                onChange={(e) => setInsurance(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2.5 px-3.5 text-sm font-sans focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/20 focus:outline-none transition bg-white text-slate-800"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Enter name of provider and policy or ID number if applicable. If you do not carry health insurance, type <strong className="text-slate-600">"Self-Pay / Cache"</strong>.
              </p>
            </div>

            {/* Submission triggers */}
            <div className="pt-3 space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-700 hover:to-indigo-700 py-3 text-sm font-bold text-white shadow-lg transition duration-250 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Configuring Secure Vault Folder...</span>
                  </>
                ) : (
                  <>
                    <span>Confirm & Safe Save Patient Folder</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onLogout}
                disabled={loading}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Cancel & Disconnect Session</span>
              </button>
            </div>

          </form>

        </div>

        {/* Footer info note */}
        <div className="bg-slate-50 border-t border-slate-100 p-4 text-center">
          <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1">
            <span>🛡️ SSL Secured</span>
            <span className="text-slate-300">|</span>
            <span>AES-256 Cloud Vault</span>
            <span className="text-slate-300">|</span>
            <span>HIPAA Compliant</span>
          </p>
        </div>

      </div>
    </div>
  );
}
