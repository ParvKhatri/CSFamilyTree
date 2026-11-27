import React, { useState, useEffect } from 'react';
import { useLanguage } from '../LanguageContext';
import { t } from '../i18n';
import { 
  Cloud, Lock, Mail, Phone, KeyRound, CheckCircle2, 
  AlertCircle, ShieldCheck, ArrowRight, RefreshCw, LogOut, X 
} from 'lucide-react';
import type { Node, Edge } from 'reactflow';
import type { PersonData } from '../types';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: Node<PersonData>[];
  edges: Edge[];
  primaryNodeId: string | null;
}

const SERVER_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const SyncModal: React.FC<SyncModalProps> = ({ isOpen, onClose, nodes, edges, primaryNodeId }) => {
  const { language } = useLanguage();

  // Sync Status
  const [syncEnabled, setSyncEnabled] = useState<boolean | null>(null);

  // Auth state
  const [email, setEmail] = useState<string>(() => localStorage.getItem('synced_user_email') || '');
  const [mobile, setMobile] = useState<string>(() => localStorage.getItem('synced_user_mobile') || '');
  const [otp, setOtp] = useState<string>('');
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => localStorage.getItem('synced_user_verified') === 'true');
  const [mockOtpHint, setMockOtpHint] = useState<string | null>(null);

  // Process / Feedback states
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Check sync status on open
  useEffect(() => {
    if (isOpen) {
      checkSyncStatus();
      setStatusMessage(null);
    }
  }, [isOpen]);

  const checkSyncStatus = async () => {
    try {
      const res = await fetch(`${SERVER_BASE}/api/sync/status`);
      const data = await res.json();
      setSyncEnabled(data.syncEnabled);
    } catch (err) {
      console.error('Failed to reach backend sync server:', err);
      setSyncEnabled(false);
      setStatusMessage({
        text: language === 'hi' ? 'सर्वर से संपर्क नहीं हो सका। कृपया सर्वर चालू होने की पुष्टि करें।' : 'Could not connect to sync server. Ensure backend is running.',
        type: 'error'
      });
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !mobile) {
      setStatusMessage({
        text: language === 'hi' ? 'कृपया ईमेल और मोबाइल नंबर दोनों भरें।' : 'Please enter both Email and Mobile Number.',
        type: 'error'
      });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch(`${SERVER_BASE}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, mobile }),
      });
      const data = await res.json();

      if (data.success) {
        setOtpSent(true);
        if (data.mockOtp) {
          setMockOtpHint(data.mockOtp);
          setStatusMessage({
            text: language === 'hi' 
              ? `OTP भेजा गया! (परीक्षण कोड: ${data.mockOtp})` 
              : `OTP Sent! (Development Mock Code: ${data.mockOtp})`,
            type: 'info'
          });
        } else {
          setStatusMessage({
            text: language === 'hi' ? 'OTP आपके ईमेल पर भेज दिया गया है।' : 'OTP has been dispatched to your email.',
            type: 'success'
          });
        }
      } else {
        setStatusMessage({ text: data.error || 'Failed to send OTP', type: 'error' });
      }
    } catch (err: any) {
      setStatusMessage({ text: 'Error connecting to server to send OTP.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      setStatusMessage({
        text: language === 'hi' ? 'कृपया OTP दर्ज करें।' : 'Please enter the received OTP.',
        type: 'error'
      });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch(`${SERVER_BASE}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();

      if (data.success) {
        setIsLoggedIn(true);
        setOtpSent(false);
        setOtp('');
        setMockOtpHint(null);
        if (data.sessionToken) {
          localStorage.setItem('synced_user_token', data.sessionToken);
        }
        localStorage.setItem('synced_user_email', email);
        localStorage.setItem('synced_user_mobile', mobile);
        localStorage.setItem('synced_user_verified', 'true');
        setStatusMessage({
          text: language === 'hi' ? 'लॉगिन सफल हुआ!' : 'Successfully authenticated!',
          type: 'success'
        });
      } else {
        setStatusMessage({ text: data.error || 'Invalid OTP', type: 'error' });
      }
    } catch (err) {
      setStatusMessage({ text: 'Error verifying OTP with server.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setOtpSent(false);
    setOtp('');
    setMockOtpHint(null);
    localStorage.removeItem('synced_user_verified');
    localStorage.removeItem('synced_user_token');
    setStatusMessage(null);
  };

  const handleSyncData = async () => {
    if (!syncEnabled) {
      setStatusMessage({
        text: language === 'hi' ? t('syncDisabledMsg', language) : t('syncDisabledMsg', 'en'),
        type: 'error'
      });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      const sessionToken = localStorage.getItem('synced_user_token') || '';
      const payload = {
        email,
        sessionToken,
        primaryNodeId,
        nodes,
        edges,
      };

      const res = await fetch(`${SERVER_BASE}/api/sync/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        setStatusMessage({
          text: `${t('syncSuccess', language)} (${data.fileName})`,
          type: 'success'
        });
      } else {
        if (data.code === 'SYNC_DISABLED') {
          setSyncEnabled(false);
          setStatusMessage({
            text: language === 'hi' ? (data.errorHi || data.error) : data.error,
            type: 'error'
          });
        } else {
          setStatusMessage({ text: data.error || 'Sync failed.', type: 'error' });
        }
      }
    } catch (err) {
      setStatusMessage({ text: 'Failed to upload sync payload to server.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 overflow-y-auto">
      <div className="parchment-card w-full max-w-md flex flex-col relative animate-pop-in border-4 border-[#8b5a2b] shadow-2xl p-6 max-h-[90vh] overflow-y-auto no-scrollbar text-[#4a2e12]">
        
        {/* Decorative corners */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>

        {/* Header */}
        <div className="flex justify-between items-center mb-4 border-b border-[#8b5a2b] pb-2">
          <div className="flex items-center gap-2">
            <Cloud className="text-[#8b5a2b]" size={24} />
            <h2 className="text-xl font-bold uppercase tracking-wider">
              {t('syncData', language)}
            </h2>
          </div>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-[#8b5a2b]/20 rounded transition-colors"
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sync Server Status Banner */}
        <div className="mb-4">
          {syncEnabled === true && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-600/40 rounded text-green-900 text-xs font-semibold shadow-sm">
              <CheckCircle2 size={18} className="text-green-600 flex-shrink-0" />
              <div className="flex-1">
                <span className="font-bold uppercase tracking-wider block text-[11px] text-green-700">
                  {t('syncEnabledMark', language)}
                </span>
                <span>{t('syncEnabledMsg', language)}</span>
              </div>
            </div>
          )}

          {syncEnabled === false && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-600/40 rounded text-red-900 text-xs font-semibold shadow-sm">
              <AlertCircle size={18} className="text-red-600 flex-shrink-0" />
              <div className="flex-1">
                <span className="font-bold uppercase tracking-wider block text-[11px] text-red-700">
                  {t('syncDisabledMark', language)}
                </span>
                <span>{t('syncDisabledMsg', language)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Status / Alert Feedback Message */}
        {statusMessage && (
          <div className={`mb-4 p-2.5 rounded text-xs font-semibold border flex items-center gap-2 ${
            statusMessage.type === 'success' 
              ? 'bg-green-100/70 border-green-500 text-green-900' 
              : statusMessage.type === 'error'
              ? 'bg-red-100/70 border-red-500 text-red-900'
              : 'bg-amber-100/70 border-amber-500 text-amber-900'
          }`}>
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Body Flow */}
        <div className="flex flex-col gap-4">

          {/* If NOT Logged in -> Show Email & Mobile Verification Form */}
          {!isLoggedIn ? (
            <div className="flex flex-col gap-3 bg-[#f4ecd8] p-4 rounded border border-[#8b5a2b]/30">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-1.5 text-[#8b5a2b]">
                <Lock size={16} />
                <span>{t('loginToSync', language)}</span>
              </h3>

              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold uppercase text-[#7c4d1e] flex items-center gap-1">
                      <Mail size={13} /> Email
                    </label>
                    <input 
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('emailPlaceholder', language)}
                      className="px-3 py-2 bg-[#fdf5e6] border-2 border-[#8b5a2b]/60 rounded focus:border-[#8b5a2b] text-sm outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold uppercase text-[#7c4d1e] flex items-center gap-1">
                      <Phone size={13} /> Mobile Number
                    </label>
                    <input 
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder={t('mobilePlaceholder', language)}
                      className="px-3 py-2 bg-[#fdf5e6] border-2 border-[#8b5a2b]/60 rounded focus:border-[#8b5a2b] text-sm outline-none"
                    />
                  </div>

                  <button 
                    type="submit"
                    disabled={loading || syncEnabled === false}
                    className="mt-1 w-full py-2.5 bg-[#8b5a2b] hover:bg-[#6c421b] disabled:opacity-50 text-[#fdf5e6] font-bold rounded shadow transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    {loading ? <RefreshCw className="animate-spin" size={16} /> : <ArrowRight size={16} />}
                    <span>{t('sendOtp', language)}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
                  <div className="text-xs text-[#7c4d1e]">
                    Code sent to <strong>{email}</strong>
                  </div>

                  {mockOtpHint && (
                    <div className="bg-amber-100 p-2 border border-amber-400 rounded text-xs font-mono font-bold text-amber-900">
                      Mock OTP: {mockOtpHint}
                    </div>
                  )}

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-bold uppercase text-[#7c4d1e] flex items-center gap-1">
                      <KeyRound size={13} /> {t('enterOtp', language)}
                    </label>
                    <input 
                      type="text"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="••••••"
                      className="px-3 py-2 bg-[#fdf5e6] border-2 border-[#8b5a2b]/60 rounded focus:border-[#8b5a2b] text-center tracking-widest text-lg font-bold outline-none"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="w-1/3 py-2 bg-transparent border-2 border-[#8b5a2b] text-[#8b5a2b] hover:bg-[#8b5a2b]/10 font-bold rounded text-xs transition-colors"
                    >
                      {t('back', language)}
                    </button>
                    <button 
                      type="submit"
                      disabled={loading}
                      className="w-2/3 py-2 bg-[#8b5a2b] hover:bg-[#6c421b] text-[#fdf5e6] font-bold rounded shadow transition-colors text-sm flex items-center justify-center gap-1.5"
                    >
                      {loading ? <RefreshCw className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                      <span>{t('verifyAndLogin', language)}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            /* Logged in state -> Can trigger Sync */
            <div className="flex flex-col gap-4 bg-[#f4ecd8] p-4 rounded border border-[#8b5a2b]/30">
              <div className="flex justify-between items-center border-b border-[#8b5a2b]/20 pb-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#7c4d1e]">
                    {t('loggedInAs', language)}
                  </span>
                  <span className="text-sm font-black text-[#4a2e12]">{email}</span>
                  <span className="text-xs text-[#7c4d1e]">{mobile}</span>
                </div>
                <button 
                  onClick={handleLogout}
                  className="p-1.5 text-xs text-[#8b5a2b] hover:bg-[#8b5a2b]/10 rounded flex items-center gap-1 font-bold transition-colors"
                  title="Logout"
                >
                  <LogOut size={14} />
                  <span>{t('logout', language)}</span>
                </button>
              </div>

              <div className="text-xs text-[#7c4d1e]">
                Will sync <strong>{nodes.length}</strong> family members and <strong>{edges.length}</strong> relationships to server.
              </div>

              <button 
                onClick={handleSyncData}
                disabled={loading || syncEnabled === false}
                className={`w-full py-3 font-bold rounded shadow-md text-sm transition-all flex items-center justify-center gap-2 ${
                  syncEnabled === false
                    ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    : 'bg-[#8b5a2b] hover:bg-[#6c421b] text-[#fdf5e6] hover:scale-[1.01]'
                }`}
              >
                {loading ? <RefreshCw className="animate-spin" size={18} /> : <Cloud size={18} />}
                <span>{t('syncNow', language)}</span>
              </button>
            </div>
          )}

          {/* Admin Link */}
          <div className="border-t border-[#8b5a2b]/30 pt-3 flex justify-center">
            <a 
              href="/chhimpasmaajadminlogin"
              className="text-[11px] text-[#8b5a2b] font-bold uppercase tracking-wider flex items-center gap-1 hover:underline opacity-80 hover:opacity-100"
            >
              <ShieldCheck size={13} />
              <span>Admin Portal Login</span>
            </a>
          </div>

        </div>

      </div>
    </div>
  );
};

export default SyncModal;
