import { useCallback, useEffect, useState } from 'react';
const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
export default function AdminPanel() {
  const token = sessionStorage.getItem('dairy_token');
  const [tab, setTab] = useState('requests'); const [requests, setRequests] = useState([]); const [owners, setOwners] = useState([]); const [summary, setSummary] = useState({ requests: {}, owners: {} });
  const [busyId, setBusyId] = useState(null); const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const api = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) } });
    const data = await response.json(); if (!response.ok || !data.success) throw new Error(data.message || 'Request failed.'); return data;
  }, [token]);
  const refresh = useCallback(async () => {
    setError('');
    try { const [s, r, o] = await Promise.all([api('/admin/summary'), api('/admin/requests'), api('/admin/owners')]); setSummary(s); setRequests(r.requests || []); setOwners(o.owners || []); }
    catch (e) { setError(e.message); }
  }, [api]);
  useEffect(() => { refresh(); }, [refresh]);
  async function action(id, actionName) {
    setBusyId(id); setError(''); setMessage('');
    try { const data = await api(`/admin/requests/${id}/${actionName}`, { method: 'POST', body: JSON.stringify({}) }); setMessage(data.message || `Request ${actionName}d.`); await refresh(); }
    catch (e) { setError(e.message); } finally { setBusyId(null); }
  }
  async function status(owner, next) {
    setBusyId(owner.id); setError(''); setMessage('');
    try { const data = await api(`/admin/owners/${owner.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: next }) }); setMessage(data.message); await refresh(); }
    catch (e) { setError(e.message); } finally { setBusyId(null); }
  }
  async function permanentlyDeleteOwner(owner) {
    const confirmation = window.prompt(
      `PERMANENTLY DELETE ${owner.dairy_name || owner.name}? This removes the owner's login and all farmers, milk collections, payments, and related records. This cannot be undone. Type DELETE to confirm:`
    );
    if (confirmation !== 'DELETE') return;

    setBusyId(owner.id); setError(''); setMessage('');
    try {
      const data = await api(`/admin/owners/${owner.id}`, { method: 'DELETE' });
      setMessage(data.message || 'Owner and associated data permanently deleted.');
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  }
  async function subscription(owner) {
    const plan = window.prompt('Subscription plan name (e.g. Trial, Monthly, Yearly):', owner.subscription_plan || 'trial');
    if (plan === null || !plan.trim()) return;
    const expiresAt = window.prompt('Expiry date/time in ISO format (e.g. 2027-10-14T23:59:00Z). Leave blank for no expiry:', owner.subscription_expires_at ? new Date(owner.subscription_expires_at).toISOString() : '');
    if (expiresAt === null) return;
    setBusyId(owner.id); setError('');
    try { await api(`/admin/owners/${owner.id}/subscription`, { method: 'PATCH', body: JSON.stringify({ plan: plan.trim(), expiresAt: expiresAt.trim() || null }) }); setMessage('Subscription updated.'); await refresh(); }
    catch (e) { setError(e.message); } finally { setBusyId(null); }
  }
  function logout() { sessionStorage.removeItem('dairy_token'); sessionStorage.removeItem('dairy_role'); localStorage.removeItem('dairy_owner'); window.location.href = '/login'; }
  return <div className="min-h-screen bg-slate-50"><header className="bg-slate-900 text-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5"><div><p className="text-xs uppercase tracking-widest text-emerald-300">Control Centre</p><h1 className="text-2xl font-extrabold">Dairy Super Admin</h1><p className="text-sm text-slate-300">Manage access requests, dairy accounts and subscriptions.</p></div><button onClick={logout} className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-semibold hover:bg-slate-800">Logout</button></div></header>
    <main className="mx-auto max-w-7xl px-4 py-6"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{[['All Owners',summary.owners?.total ?? '—'],['Active Owners',summary.owners?.active ?? '—'],['Pending Requests',summary.requests?.pending ?? '—'],['Suspended',summary.owners?.suspended ?? '—']].map(([label,value])=><div key={label} className="rounded-2xl border bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p></div>)}</div>
      {error && <div className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}{message && <div className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}
      <div className="mt-6 flex gap-2"><button onClick={() => setTab('requests')} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${tab==='requests'?'bg-emerald-600 text-white':'bg-white text-slate-700 border'}`}>Registration Requests</button><button onClick={() => setTab('owners')} className={`rounded-xl px-4 py-2.5 text-sm font-bold ${tab==='owners'?'bg-emerald-600 text-white':'bg-white text-slate-700 border'}`}>All Dairy Owners</button><button onClick={refresh} className="ml-auto rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold">Refresh</button></div>
      <div className="mt-4 overflow-hidden rounded-2xl border bg-white shadow-sm"><div className="overflow-x-auto">{tab==='requests' ? <table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-slate-100 text-slate-600"><tr>{['Owner / Dairy','Email / Mobile','Village','Status','Requested','Actions'].map(x=><th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y">{requests.map(r=><tr key={r.id}><td className="px-4 py-4"><p className="font-bold text-slate-900">{r.name}</p><p className="text-slate-500">{r.dairy_name}</p></td><td className="px-4 py-4"><p>{r.email}</p><p className="text-slate-500">{r.mobile}</p></td><td className="px-4 py-4">{r.village || '—'}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.status==='pending'?'bg-amber-100 text-amber-800':r.status==='approved'?'bg-emerald-100 text-emerald-800':'bg-red-100 text-red-800'}`}>{r.status}</span></td><td className="px-4 py-4">{new Date(r.created_at).toLocaleDateString()}</td><td className="px-4 py-4">{r.status==='pending' ? <div className="flex gap-2"><button disabled={busyId===r.id} onClick={()=>action(r.id,'approve')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Approve</button><button disabled={busyId===r.id} onClick={()=>action(r.id,'reject')} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50">Reject</button></div> : <span className="text-slate-400">Reviewed</span>}</td></tr>)}{!requests.length&&<tr><td colSpan="6" className="px-4 py-12 text-center text-slate-500">No registration requests yet.</td></tr>}</tbody></table> : <table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-100 text-slate-600"><tr>{['Owner / Dairy','Email / Mobile','Status','Plan / Expiry','Manage'].map(x=><th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y">{owners.map(o=><tr key={o.id}><td className="px-4 py-4"><p className="font-bold">{o.name}</p><p className="text-slate-500">{o.dairy_name} · ID {o.id}</p></td><td className="px-4 py-4">{o.email}<p className="text-slate-500">{o.mobile}</p></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${o.account_status==='active'?'bg-emerald-100 text-emerald-800':'bg-red-100 text-red-800'}`}>{o.account_status}</span></td><td className="px-4 py-4">{o.subscription_plan || 'trial'}<p className="text-slate-500">{o.subscription_expires_at?new Date(o.subscription_expires_at).toLocaleDateString():'No expiry'}</p></td><td className="px-4 py-4"><div className="flex gap-2"><button disabled={busyId===o.id} onClick={()=>status(o,o.account_status==='active'?'suspended':'active')} className="rounded-lg border px-3 py-2 text-xs font-bold">{o.account_status==='active'?'Suspend':'Activate'}</button><button disabled={busyId===o.id} onClick={()=>subscription(o)} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white">Plan</button><button disabled={busyId===o.id} onClick={()=>permanentlyDeleteOwner(o)} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Permanently Delete</button></div></td></tr>)}{!owners.length&&<tr><td colSpan="5" className="px-4 py-12 text-center text-slate-500">No owners yet.</td></tr>}</tbody></table>}</div></div>
      <p className="mt-4 text-xs leading-5 text-slate-500">Security note: the Super Admin role is determined by the exact SUPER_ADMIN_EMAIL configured on the backend. Never expose the Supabase service-role key in frontend code.</p>
    </main></div>;
}
