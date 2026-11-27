import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, Lock, User, KeyRound, ArrowLeft, RefreshCw, Power } from 'lucide-react';

const SERVER_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const AdminLogin: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState<boolean | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    // Check current sync status on load
    fetch(`${SERVER_BASE}/api/sync/status`)
      .then(r => r.json())
      .then(data => setSyncEnabled(data.syncEnabled))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`${SERVER_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (data.success) {
        setIsLoggedIn(true);
        setToken(data.token);
        setSyncEnabled(data.syncEnabled);
        setMessage({ text: 'Login successful! Welcome, Administrator.', type: 'success' });
      } else {
        setMessage({ text: data.error || 'Invalid credentials.', type: 'error' });
      }
    } catch (err) {
      setMessage({ text: 'Could not connect to backend server on port 3001.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSync = async (enable: boolean) => {
    if (!token) return;
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(`${SERVER_BASE}/api/admin/toggle-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey: token, enabled: enable }),
      });
      const data = await res.json();

      if (data.success) {
        setSyncEnabled(data.syncEnabled);
        setMessage({
          text: `Sync is now ${data.syncEnabled ? 'ENABLED' : 'DISABLED'} across the entire system.`,
          type: 'success'
        });
      } else {
        setMessage({ text: data.error || 'Failed to update sync setting.', type: 'error' });
      }
    } catch (err) {
      setMessage({ text: 'Failed to contact server.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setToken(null);
    setUsername('');
    setPassword('');
    setMessage(null);
  };

  return (
    <div className="ancient-bg min-w-screen min-h-screen flex flex-col items-center justify-center p-4">
      
      {/* Back to Tree Link */}
      <a 
        href="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-[#8b5a2b] font-bold hover:underline text-sm uppercase tracking-wider"
      >
        <ArrowLeft size={18} />
        <span>Return to Family Tree</span>
      </a>

      {/* Main Admin Card */}
      <div className="parchment-card w-full max-w-md relative animate-pop-in border-4 border-[#8b5a2b] shadow-2xl p-7 sm:p-8 text-[#4a2e12]">
        
        {/* Decorative corners */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-[#8b5a2b] pointer-events-none"></div>
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#8b5a2b] pointer-events-none"></div>

        {/* Header */}
        <div className="flex flex-col items-center mb-6 border-b border-[#8b5a2b] pb-4 text-center">
          <div className="p-3 bg-[#8b5a2b] text-[#fdf5e6] rounded-full mb-2 shadow-md">
            <Lock size={28} />
          </div>
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-[#4a2e12]">
            Chhimpa Samaaj Admin
          </h1>
          <p className="text-xs text-[#7c4d1e] tracking-widest uppercase mt-0.5 font-bold">
            Portal / नियंत्रण कक्ष
          </p>
        </div>

        {/* Message Alert */}
        {message && (
          <div className={`mb-5 p-3 rounded text-xs font-semibold border flex items-center gap-2 ${
            message.type === 'success' 
              ? 'bg-green-100/80 border-green-600 text-green-900' 
              : 'bg-red-100/80 border-red-600 text-red-900'
          }`}>
            <span>{message.text}</span>
          </div>
        )}

        {!isLoggedIn ? (
          /* Login Form */
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#7c4d1e] flex items-center gap-1.5">
                <User size={14} /> Admin ID / Username
              </label>
              <input 
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin ID"
                className="px-3.5 py-2.5 bg-[#fdf5e6] border-2 border-[#8b5a2b]/70 rounded focus:border-[#8b5a2b] text-sm font-semibold outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#7c4d1e] flex items-center gap-1.5">
                <KeyRound size={14} /> Password
              </label>
              <input 
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="px-3.5 py-2.5 bg-[#fdf5e6] border-2 border-[#8b5a2b]/70 rounded focus:border-[#8b5a2b] text-sm font-semibold outline-none"
              />
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="mt-2 w-full py-3 bg-[#8b5a2b] hover:bg-[#6c421b] text-[#fdf5e6] font-bold rounded shadow-md transition-colors flex items-center justify-center gap-2 text-sm uppercase tracking-wider"
            >
              {loading ? <RefreshCw className="animate-spin" size={18} /> : <Lock size={18} />}
              <span>Admin Login</span>
            </button>
          </form>
        ) : (
          /* Admin Dashboard After Login */
          <div className="flex flex-col gap-6">
            
            {/* Status overview */}
            <div className="bg-[#f4ecd8] p-4 rounded-lg border border-[#8b5a2b]/40 shadow-inner flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#7c4d1e]">
                  Current Sync Status:
                </span>
                <span className={`px-2.5 py-0.5 rounded text-xs font-black uppercase tracking-wider ${
                  syncEnabled 
                    ? 'bg-green-700 text-white shadow-sm' 
                    : 'bg-red-700 text-white shadow-sm'
                }`}>
                  {syncEnabled ? 'ENABLED / चालू' : 'DISABLED / बंद'}
                </span>
              </div>
              <p className="text-xs text-[#4a2e12]/80 leading-relaxed">
                {syncEnabled 
                  ? 'All users can freely login with their email/mobile OTP and sync family tree data to the server.'
                  : 'Sync is locked. Any user attempting to sync will see a notification that sync has been disabled by the Administrator.'
                }
              </p>
            </div>

            {/* Toggle Actions */}
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#7c4d1e] text-center">
                Change Server Sync Setting
              </span>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => handleToggleSync(true)}
                  disabled={loading || syncEnabled === true}
                  className={`py-3 px-3 rounded font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition-all ${
                    syncEnabled === true
                      ? 'bg-green-800 text-white cursor-default ring-2 ring-green-600'
                      : 'bg-green-700 hover:bg-green-800 text-white hover:scale-105'
                  }`}
                >
                  <ShieldCheck size={16} />
                  <span>Enable Sync</span>
                </button>

                <button 
                  onClick={() => handleToggleSync(false)}
                  disabled={loading || syncEnabled === false}
                  className={`py-3 px-3 rounded font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition-all ${
                    syncEnabled === false
                      ? 'bg-red-800 text-white cursor-default ring-2 ring-red-600'
                      : 'bg-red-700 hover:bg-red-800 text-white hover:scale-105'
                  }`}
                >
                  <ShieldAlert size={16} />
                  <span>Disable Sync</span>
                </button>
              </div>
            </div>

            {/* Logout */}
            <div className="border-t border-[#8b5a2b]/30 pt-4 flex justify-between items-center">
              <span className="text-xs text-[#7c4d1e] font-medium">Logged in as Administrator</span>
              <button 
                onClick={handleLogout}
                className="px-4 py-1.5 bg-transparent border-2 border-[#8b5a2b] text-[#8b5a2b] hover:bg-[#8b5a2b]/10 rounded text-xs font-bold transition-colors flex items-center gap-1"
              >
                <Power size={13} />
                <span>Logout</span>
              </button>
            </div>

          </div>
        )}

      </div>

    </div>
  );
};

export default AdminLogin;
