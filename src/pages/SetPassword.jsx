import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
const SUPABASE_URL = String(import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export default function SetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [done, setDone] = useState(false);
  async function submit(e) {
    e.preventDefault(); setError('');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return setError('Frontend Supabase URL/key are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const token = params.get('access_token');
    if (!token) return setError('Invite token not found. Open the newest account setup link from your email.');
    setBusy(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, { method: 'PUT', headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.msg || 'Could not set password. The invite may have expired.');
      setDone(true);
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (e2) { setError(e2.message); } finally { setBusy(false); }
  }
  return <div className="min-h-screen bg-emerald-50 flex items-center justify-center p-4"><div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl"><div className="text-3xl text-center mb-3">🔐</div><h1 className="text-center text-2xl font-bold text-slate-900">Set your password</h1><p className="text-center text-sm text-slate-500 mt-2 mb-6">Choose a password for your approved dairy account.</p>{done ? <><div className="rounded-xl bg-emerald-50 p-4 text-emerald-800 text-sm">Password set successfully. You can now log in to your dairy account.</div><button onClick={() => navigate('/login')} className="mt-5 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white">Go to Login</button></> : <form onSubmit={submit} className="space-y-4">{error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}<label className="block text-sm font-semibold text-slate-700">New password<input className="mt-1.5 w-full rounded-xl border p-3" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label><label className="block text-sm font-semibold text-slate-700">Confirm password<input className="mt-1.5 w-full rounded-xl border p-3" type="password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label><button disabled={busy} className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Set Password'}</button></form>}</div></div>;
}
