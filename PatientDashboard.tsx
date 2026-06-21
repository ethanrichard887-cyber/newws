import React from 'react';
import { Mail, Lock, User as UserIcon, X, Calendar, Shield, Sparkles, LogIn, Heart } from 'lucide-react';
import { isRealFirebase, getAuthSafe, dbLocal } from '../firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail } from 'firebase/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (userData: any) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [isRegister, setIsRegister] = React.useState(false);
  const [isForgotPassword, setIsForgotPassword] = React.useState(false);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [dob, setDob] = React.useState('');
  const [gender, setGender] = React.useState('Prefer not to say');
  const [phone, setPhone] = React.useState('');
  
  const [error, setError] = React.useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  if (!isOpen) return null;

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSuccessMessage('');
    setLoading(true);

    try {
      const auth = getAuthSafe();
      if (!auth) throw new Error("Firebase auth system is initializing");

      await sendPasswordResetEmail(auth, email);
      setResetSuccessMessage("A secure recovery password reset email has been sent to your address!");
    } catch (err: any) {
      console.error("Password Reset Error: ", err);
      if (err.code === "auth/user-not-found" || err.code === "auth/invalid-email") {
        setError("This email address is not registered in our system.");
      } else {
        setError(err.message || "An error occurred while sending reset email.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const auth = getAuthSafe();
      if (!auth) throw new Error("Firebase auth system is initializing");

      if (isRegister) {
        // 1. Create real Auth credential
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: fullName });
        
        // 2. Save medical metadata
        const pData: any = {
          uid: cred.user.uid,
          email: cred.user.email || email,
          displayName: fullName,
          phone,
          dateOfBirth: dob,
          gender,
          onboardingCompleted: false,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        if (pData.email === 'worldmuzik01@gmail.com') {
          pData.role = 'admin';
        }
        await dbLocal.setDoc("users", cred.user.uid, pData);
        onAuthSuccess(pData);
      } else {
        // Sign In
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const meta = await dbLocal.getDoc("users", cred.user.uid);
        
        let retrievedData = meta && meta.exists() ? meta.data() : {
          uid: cred.user.uid,
          email: cred.user.email,
          displayName: cred.user.displayName || "Valued Patient",
          phone: "Not specified",
          dateOfBirth: "Not specified",
          gender: "Not specified",
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        if (retrievedData.email === 'worldmuzik01@gmail.com') {
          retrievedData.role = 'admin';
        }
        onAuthSuccess(retrievedData);
      }
      onClose();
    } catch (err: any) {
      console.error("Auth Failure: ", err);
      if (err.code === "auth/invalid-credential" || err.code === "auth/user-not-found" || err.code === "auth/wrong-password") {
        setError("Invalid email or password combination.");
      } else if (err.code === "auth/email-already-in-use") {
        setError("This email address is already registered.");
      } else if (err.code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else {
        setError(err.message || "An error occurred during authentication.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const auth = getAuthSafe();
      if (!auth) throw new Error("Auth system was pending");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account'
      });
      const cred = await signInWithPopup(auth, provider);
      
      const pData: any = {
        uid: cred.user.uid,
        email: cred.user.email || "google@acadian.org",
        displayName: cred.user.displayName || "Google Patient",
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
      await dbLocal.setDoc("users", cred.user.uid, pData);
      onAuthSuccess(pData);
      onClose();
    } catch (err: any) {
      console.error("Google Sign-In Error: ", err);
      setError(err.message || "Google Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-100">
        
        {/* Color stripe for secure portal header style */}
        <div className="bg-cyan-600 h-2 w-full"></div>

        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 bg-slate-50 rounded-lg transition"
          aria-label="Close portal window"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-700 mb-3 shadow-inner">
              <Heart className="h-6 w-6 fill-cyan-600 text-cyan-600" />
            </div>
            <h2 className="font-sans text-xl font-bold text-slate-800">
              {isForgotPassword ? "Reset Portal Password" : isRegister ? "Create Clinical Patient Account" : "Access Acadian Patient Portal"}
            </h2>
            <p className="mt-1.5 font-sans text-xs text-slate-500 max-w-xs">
              {isForgotPassword ? "Receive a secure recovery link to access your portal credentials safely." : "Secure AES-256 SSL Patient Portal compliant with standard data protection policies."}
            </p>
          </div>

          {error && (
            <div className="mt-4 rounded-lg bg-rose-50 border border-rose-100 p-3 text-xs font-semibold text-rose-600">
              {error}
            </div>
          )}

          {resetSuccessMessage && (
            <div className="mt-4 rounded-lg bg-emerald-50 border border-emerald-100 p-3 text-xs font-semibold text-emerald-800">
              {resetSuccessMessage}
            </div>
          )}

          {isForgotPassword ? (
            <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                  Patient Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. patient@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full flex items-center justify-center rounded-xl bg-cyan-600 py-2.5 font-sans text-sm font-semibold text-white shadow-lg shadow-cyan-100 hover:bg-cyan-700 transition duration-200 disabled:opacity-75 cursor-pointer"
              >
                {loading ? (
                  <span>Transmitting Link...</span>
                ) : (
                  <span>Send Secure Recovery Link</span>
                )}
              </button>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(false);
                    setError('');
                    setResetSuccessMessage('');
                  }}
                  className="font-sans text-xs font-semibold text-cyan-600 hover:text-cyan-700 cursor-pointer"
                >
                  Back to Portal Login
                </button>
              </div>
            </form>
          ) : (
            <>
              <form onSubmit={handleAuth} className="mt-5 space-y-4">
                
                {isRegister && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Full Legal Name
                      </label>
                      <div className="relative">
                        <UserIcon className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Alexandra Howard"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-cyan-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          Date of Birth
                        </label>
                        <div className="relative">
                          <Calendar className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                          <input
                            type="date"
                            required
                            value={dob}
                            onChange={(e) => setDob(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-cyan-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                          Gender
                        </label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-2.5 px-3 text-sm bg-white focus:border-cyan-500 focus:outline-none"
                        >
                          <option value="Female">Female</option>
                          <option value="Male">Male</option>
                          <option value="Other">Other</option>
                          <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                        Mobile Number (Notifications)
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+1 (555) 000-0000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 py-2 px-3 text-sm focus:border-cyan-500 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400">Used for automated appointment text reminders.</span>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    Patient Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. patient@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setError('');
                        setResetSuccessMessage('');
                      }}
                      className="font-sans text-[11px] font-semibold text-cyan-600 hover:text-cyan-700 cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm focus:border-cyan-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full flex items-center justify-center rounded-xl bg-cyan-600 py-2.5 font-sans text-sm font-semibold text-white shadow-lg shadow-cyan-100 hover:bg-cyan-700 transition duration-200 disabled:opacity-75 cursor-pointer"
                >
                  {loading ? (
                    <span>Securing Access...</span>
                  ) : (
                    <span>{isRegister ? "Register Secure Folder" : "Sign in to Patient Dashboard"}</span>
                  )}
                </button>
              </form>

              {/* Spacer / Divider */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 font-sans text-slate-400">or proceed with Google</span>
                </div>
              </div>

              {/* Secure Google Auth */}
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 bg-white text-sm font-sans font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.65 1.58 14.99 1 12 1 7.24 1 3.22 3.73 1.25 7.72l3.86 3C6.03 7.64 8.78 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.44c-.28 1.47-1.11 2.71-2.36 3.55l3.66 2.84c2.14-1.97 3.39-4.88 3.39-8.55z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.11 14.72c-.24-.72-.38-1.49-.38-2.28 0-.79.14-1.56.38-2.28L1.25 7.16C.45 8.76 0 10.53 0 12.42c0 1.89.45 3.66 1.25 5.26l3.86-2.96z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.66-2.84c-1.1.74-2.52 1.18-4.3 1.18-3.22 0-5.97-2.6-6.89-5.68l-3.86 3C3.22 20.27 7.24 23 12 23z"
                  />
                </svg>
                <span>Sign In with Google</span>
              </button>

              {/* Toggle Tab */}
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setIsRegister(!isRegister)}
                  className="font-sans text-xs font-semibold text-cyan-600 hover:text-cyan-700 cursor-pointer"
                >
                  {isRegister ? "Already are registered? Sign In" : "First time visiting Acadian? Register Patient Folder"}
                </button>
              </div>
            </>
          )}

          {/* Secure disclaimer */}
          <div className="mt-5 flex items-center justify-center space-x-1 text-[9px] font-mono text-slate-400 text-center">
            <Shield className="h-3 w-3 text-cyan-600" />
            <span>CONFIDENTIAL HEALTH DATA ENCRYPTED TO PATIENT PREMISES</span>
          </div>

        </div>
      </div>
    </div>
  );
}
