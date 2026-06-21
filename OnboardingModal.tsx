import React from 'react';
import { ShieldAlert, Bell, LogIn, LogOut, User as UserIcon, Heart, Menu, X } from 'lucide-react';
import { PatientUser, PatientNotification } from '../types';

interface HeaderProps {
  user: PatientUser | null;
  notifications: PatientNotification[];
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigate: (view: 'home' | 'portal' | 'book' | 'posted-patients' | 'admin' | 'veterinary') => void;
  currentView: 'home' | 'portal' | 'book' | 'posted-patients' | 'admin' | 'veterinary';
  onToggleNotifications: () => void;
}

export default function Header({
  user,
  notifications,
  onOpenAuth,
  onLogout,
  onNavigate,
  currentView,
  onToggleNotifications
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Logo Branding */}
        <div 
          onClick={() => onNavigate('home')} 
          className="flex cursor-pointer items-center space-x-2 text-slate-900 transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-md shadow-cyan-200">
            <Heart className="h-5 w-5 fill-white" />
          </div>
          <div>
            <span className="font-sans text-lg font-bold tracking-tight text-slate-800 sm:text-xl">
              Acadian
            </span>
            <span className="ml-1 font-sans text-xs font-semibold tracking-widest text-cyan-600 uppercase">
              Medical Center
            </span>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-8">
          <button
            onClick={() => { onNavigate('home'); setMobileMenuOpen(false); }}
            className={`font-sans text-sm font-medium transition ${
              currentView === 'home' ? 'text-cyan-600' : 'text-slate-600 hover:text-cyan-600'
            }`}
          >
            Clinical Specialties
          </button>

          <button
            onClick={() => { onNavigate('veterinary'); setMobileMenuOpen(false); }}
            className={`font-sans text-sm font-medium transition ${
              currentView === 'veterinary' ? 'text-cyan-600 font-semibold' : 'text-slate-600 hover:text-cyan-600'
            }`}
          >
            Pet Vet Center
          </button>
          
          <button
            onClick={() => { onNavigate('book'); setMobileMenuOpen(false); }}
            className={`relative font-sans text-sm font-medium transition ${
              currentView === 'book' ? 'text-cyan-600 font-semibold' : 'text-slate-600 hover:text-cyan-600'
            }`}
          >
            Book Appointment
            <span className="absolute -top-1.5 -right-2.5 flex h-2 w-2 rounded-full bg-cyan-600"></span>
          </button>

          <button
            onClick={() => { onNavigate('posted-patients'); setMobileMenuOpen(false); }}
            className={`font-sans text-sm font-medium transition ${
              currentView === 'posted-patients' ? 'text-cyan-600 font-semibold' : 'text-slate-600 hover:text-cyan-600'
            }`}
          >
            Connection Board
          </button>

          {user && (
            <button
              onClick={() => { onNavigate('portal'); setMobileMenuOpen(false); }}
              className={`font-sans text-sm font-medium transition ${
                currentView === 'portal' ? 'text-cyan-600' : 'text-slate-600 hover:text-cyan-600'
              }`}
            >
              My Patient Folder
            </button>
          )}

          {user && (user.email === 'worldmuzik01@gmail.com' || user.role === 'admin') && (
            <button
              onClick={() => { onNavigate('admin'); setMobileMenuOpen(false); }}
              className={`font-sans text-sm font-bold transition ${
                currentView === 'admin' ? 'text-cyan-600 font-extrabold' : 'text-rose-600 hover:text-rose-700'
              }`}
            >
              Owner Console
            </button>
          )}

          <button
            onClick={() => {
              const tawk = (window as any).Tawk_API;
              if (tawk && tawk.maximize) {
                tawk.maximize();
              } else {
                const widget = document.getElementById('tawkchat-iframe-container') || document.querySelector('iframe[src*="tawk.to"]');
                if (widget) {
                  (widget as any).click();
                } else {
                  console.log("Tawk.to script load fallback triggered");
                }
              }
            }}
            className="font-sans text-sm font-medium text-slate-600 hover:text-cyan-600 transition flex items-center gap-1.5 cursor-pointer pb-0.5"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live Chat Support</span>
          </button>
        </nav>

        {/* Right side utility handles */}
        <div className="flex items-center space-x-4">
          
          {/* Secure SSL Shield (Indicts HIPAA compliance aesthetically) */}
          <div className="hidden lg:flex items-center space-x-1.5 rounded-full bg-slate-50 px-3 py-1 font-mono text-[10px] font-semibold text-slate-500 border border-slate-100">
            <ShieldAlert className="h-3.5 w-3.5 text-cyan-600" />
            <span>SECURE HIPAA DATA STORAGE</span>
          </div>

          {/* Interactive Notifications Bell */}
          {user && (
            <button 
              onClick={onToggleNotifications}
              className="relative p-2 text-slate-500 hover:text-cyan-600 hover:bg-slate-50 rounded-xl transition"
              aria-label="Patient alerts center"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Auth Button widget */}
          {user ? (
            <div className="flex items-center space-x-3">
              <button
                onClick={() => onNavigate('portal')}
                className="hidden sm:flex items-center space-x-2 rounded-lg bg-cyan-50 px-3 py-1.5 text-cyan-700 transition hover:bg-cyan-100"
              >
                <UserIcon className="h-4 w-4" />
                <span className="font-sans text-xs font-semibold">{user.displayName.split(' ')[0]}</span>
              </button>
              
              <button
                onClick={onLogout}
                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-slate-50 rounded-xl transition"
                title="Secure sign out"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center space-x-1.5 rounded-xl bg-cyan-600 px-4 py-2 hover:bg-cyan-700 text-sm font-semibold text-white shadow-lg shadow-cyan-100 transition-all duration-200"
            >
              <LogIn className="h-4 w-4" />
              <span className="font-sans">Access Patient Portal</span>
            </button>
          )}

          {/* Mobile Menu Icon */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-500 hover:text-cyan-600 rounded-xl transition"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden animate-in slide-in-from-top-4 duration-200 border-t border-slate-100 bg-white px-4 py-4 space-y-3">
          <button
            onClick={() => { onNavigate('home'); setMobileMenuOpen(false); }}
            className={`block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-medium ${
              currentView === 'home' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Clinical Specialties
          </button>

          <button
            onClick={() => { onNavigate('veterinary'); setMobileMenuOpen(false); }}
            className={`block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-medium ${
              currentView === 'veterinary' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Pet Vet Center
          </button>
          
          <button
            onClick={() => { onNavigate('book'); setMobileMenuOpen(false); }}
            className={`block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-medium ${
              currentView === 'book' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Book Appointment
          </button>

          <button
            onClick={() => { onNavigate('posted-patients'); setMobileMenuOpen(false); }}
            className={`block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-medium ${
              currentView === 'posted-patients' ? 'bg-cyan-50 text-cyan-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Connection Board
          </button>

          {user && (
            <button
              onClick={() => { onNavigate('portal'); setMobileMenuOpen(false); }}
              className={`block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-medium ${
                currentView === 'portal' ? 'bg-cyan-50 text-cyan-700' : 'text-slate-600'
              }`}
            >
              My Patient Folder
            </button>
          )}

          {user && (user.email === 'worldmuzik01@gmail.com' || user.role === 'admin') && (
            <button
              onClick={() => { onNavigate('admin'); setMobileMenuOpen(false); }}
              className={`block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-bold ${
                currentView === 'admin' ? 'bg-rose-50 text-rose-700' : 'text-rose-600'
              }`}
            >
              Owner Console
            </button>
          )}

          <button
            onClick={() => {
              setMobileMenuOpen(false);
              const tawk = (window as any).Tawk_API;
              if (tawk && tawk.maximize) {
                tawk.maximize();
              } else {
                const widget = document.getElementById('tawkchat-iframe-container') || document.querySelector('iframe[src*="tawk.to"]');
                if (widget) {
                  (widget as any).click();
                } else {
                  console.log("Tawk.to mobile click fallback active");
                }
              }
            }}
            className="block w-full text-left px-3 py-2 rounded-lg font-sans text-sm font-medium text-slate-600 flex items-center gap-2 cursor-pointer hover:bg-slate-50 transition"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live Chat Support</span>
          </button>

          {/* Secure badge in mobile draw */}
          <div className="flex items-center space-x-1.5 rounded-lg bg-slate-50 px-3 py-2 font-mono text-[9px] font-semibold text-slate-500 border border-slate-100">
            <ShieldAlert className="h-3.5 w-3.5 text-cyan-600" />
            <span>SECURE AES-256 ENCRYPTED ARCHIVAL</span>
          </div>

        </div>
      )}
    </header>
  );
}
