import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

export default function Login({ onLoginSuccess, onAdminLogin }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', mobile: '', dairyName: '', village: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const set = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(event) {
    event.preventDefault(); setError(''); setNotice(''); setLoading(true);
    try {
      if (mode === 'request') {
        const response = await fetch(`${API_URL}/auth/request-access`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: form.name, mobile: form.mobile, dairyName: form.dairyName, email: form.email, village: form.village }),
        });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || 'Could not send access request.');
        setNotice(data.message); setMode('login');
      } else {
        const response = await fetch(`${API_URL}/auth/login`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.message || 'Login failed.');
        sessionStorage.setItem('dairy_token', data.token);
        sessionStorage.setItem('dairy_role', data.role || 'owner');
        if (data.role === 'super_admin') {
          sessionStorage.removeItem('dairy_owner');
          onAdminLogin?.();
          navigate('/admin', { replace: true });
        } else {
          localStorage.setItem('dairy_owner', JSON.stringify(data.owner));
          await onLoginSuccess?.(data.owner);
          navigate('/', { replace: true });
        }
      }
    } catch (e) { setError(e.message || 'Something went wrong. Please try again.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-lime-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-xl border border-emerald-100 p-6 sm:p-9">
        <div className="text-center mb-7">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-3xl">🥛</div>
          <h1 className="text-2xl font-extrabold text-slate-900">Dairy Management</h1>
          <p className="mt-1 text-sm text-slate-500">Simple milk collection and dairy records</p>
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 mb-6">
          <button type="button" onClick={() => { setMode('login'); setError(''); setNotice(''); }} className={`rounded-lg py-2.5 text-sm font-semibold ${mode === 'login' ? 'bg-white shadow text-emerald-700' : 'text-slate-500'}`}>Login</button>
          <button type="button" onClick={() => { setMode('request'); setError(''); setNotice(''); }} className={`rounded-lg py-2.5 text-sm font-semibold ${mode === 'request' ? 'bg-white shadow text-emerald-700' : 'text-slate-500'}`}>Request Access</button>
        </div>
        {error && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {notice && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
        <form onSubmit={submit} className="space-y-4">
          {mode === 'request' && <>
            <Field label="Owner Name" value={form.name} onChange={(v) => set('name', v)} placeholder="Your full name" required />
            <Field label="Dairy Name" value={form.dairyName} onChange={(v) => set('dairyName', v)} placeholder="Your dairy name" required />
            <Field label="Mobile Number" value={form.mobile} onChange={(v) => set('mobile', v)} placeholder="10-digit mobile number" inputMode="numeric" required />
            <Field label="Village / Address (optional)" value={form.village} onChange={(v) => set('village', v)} placeholder="Village" />
          </>}
          <Field label="Email / Gmail" value={form.email} onChange={(v) => set('email', v)} placeholder="you@gmail.com" type="email" required />
          {mode === 'login' && <Field label="Password" value={form.password} onChange={(v) => set('password', v)} placeholder="Your password" type="password" required />}
          <button disabled={loading} className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-60" type="submit">{loading ? 'Please wait…' : mode === 'login' ? 'Login Securely' : 'Send Registration Request'}</button>
        </form>
        <p className="mt-5 text-center text-xs leading-5 text-slate-500">New dairy owners need Super Admin approval. After approval, you will receive an email link to set your password.</p>
      </div>
    </div>
  );
}
function Field({ label, value, onChange, placeholder, type = 'text', required = false, inputMode }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span><input className="w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} type={type} required={required} inputMode={inputMode} /></label>;
}
