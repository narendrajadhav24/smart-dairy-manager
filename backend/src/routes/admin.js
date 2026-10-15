const express = require('express');
const pool = require('../db');
const { requireSuperAdmin } = require('../middleware');
const router = express.Router();
router.use(requireSuperAdmin);

const supabaseUrl = () => String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
async function supabaseAdmin(path, body) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !supabaseUrl()) throw new Error('SUPABASE_SERVICE_ROLE_KEY or SUPABASE_URL is missing');
  const response = await fetch(`${supabaseUrl()}${path}`, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || 'Supabase admin request failed');
  return data;
}

async function deleteSupabaseUser(userId) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !supabaseUrl()) throw new Error('SUPABASE_SERVICE_ROLE_KEY or SUPABASE_URL is missing');
  const response = await fetch(`${supabaseUrl()}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
    method: 'DELETE',
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (response.status === 404) return; // Already removed; make deletion retryable.
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.msg || data.message || data.error_description || `Supabase Auth user deletion failed (${response.status})`);
  }
}

router.get('/summary', async (_req, res) => {
  try {
    const [requests, owners] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='pending')::int AS pending FROM registration_requests"),
      pool.query("SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE account_status='active')::int AS active, COUNT(*) FILTER (WHERE account_status='suspended')::int AS suspended FROM owners"),
    ]);
    res.json({ success: true, requests: requests.rows[0], owners: owners.rows[0] });
  } catch (e) { console.error(e.message); res.status(500).json({ success: false, message: 'Unable to load admin summary.' }); }
});

router.get('/requests', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id,name,dairy_name,email,mobile,village,status,created_at,reviewed_at,review_note FROM registration_requests ORDER BY created_at DESC');
    res.json({ success: true, requests: result.rows });
  } catch (e) { console.error(e.message); res.status(500).json({ success: false, message: 'Unable to load registration requests.' }); }
});

router.post('/requests/:id/reject', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const note = String(req.body.note || '').trim().slice(0, 500) || null;
    const result = await pool.query("UPDATE registration_requests SET status='rejected',reviewed_at=NOW(),review_note=$2 WHERE id=$1 AND status='pending' RETURNING id", [id, note]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Pending request not found.' });
    res.json({ success: true, message: 'Request rejected.' });
  } catch (e) { console.error(e.message); res.status(500).json({ success: false, message: 'Unable to reject request.' }); }
});

router.post('/requests/:id/approve', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const requestResult = await pool.query("SELECT * FROM registration_requests WHERE id=$1 AND status='pending'", [id]);
    const request = requestResult.rows[0];
    if (!request) return res.status(404).json({ success: false, message: 'Pending request not found.' });
    const dupe = await pool.query('SELECT id FROM owners WHERE LOWER(email)=LOWER($1) OR mobile=$2', [request.email, request.mobile]);
    if (dupe.rows.length) return res.status(409).json({ success: false, message: 'An owner with this email or mobile already exists.' });
    const redirectTo = `${String(process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '')}/set-password`;
    const invited = await supabaseAdmin(`/auth/v1/invite?redirect_to=${encodeURIComponent(redirectTo)}`, { email: request.email, data: { name: request.name, dairy_name: request.dairy_name } });
    const authUser = invited.user || invited;
    if (!authUser.id) throw new Error('Supabase did not return the invited user ID');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const inserted = await client.query(
        `INSERT INTO owners (name,mobile,dairy_name,email,password_hash,email_verified_at,supabase_user_id,account_status,subscription_plan)
         VALUES ($1,$2,$3,$4,'SUPABASE_AUTH',NULL,$5,'active',$6) RETURNING id`,
        [request.name, request.mobile, request.dairy_name, request.email, authUser.id, String(req.body.plan || 'trial').slice(0, 40)]
      );
      await client.query("UPDATE registration_requests SET status='approved',reviewed_at=NOW(),reviewed_by=$2 WHERE id=$1", [id, req.authUser.email]);
      await client.query('COMMIT');
      return res.json({ success: true, message: `Approved. Supabase sent an account setup email to ${request.email}.`, ownerId: inserted.rows[0].id });
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  } catch (e) {
    console.error('Approve request error:', e.message);
    res.status(500).json({ success: false, message: `Approval failed: ${e.message}. Check Supabase email/SMTP and service-role settings.` });
  }
});

router.get('/owners', async (_req, res) => {
  try {
    const result = await pool.query('SELECT id,name,dairy_name,email,mobile,account_status,subscription_plan,subscription_expires_at,created_at FROM owners ORDER BY created_at DESC');
    res.json({ success: true, owners: result.rows });
  } catch (e) { console.error(e.message); res.status(500).json({ success: false, message: 'Unable to load owners.' }); }
});


// Permanently delete an owner and all tenant data. Super-admin auth is enforced
// by router.use(requireSuperAdmin) above. Keep DB changes in one transaction.
router.delete('/owners/:id', async (req, res) => {
  const ownerId = Number(req.params.id);
  if (!Number.isSafeInteger(ownerId) || ownerId < 1) {
    return res.status(400).json({ success: false, message: 'Invalid owner ID.' });
  }

  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;

    const ownerResult = await client.query(
      'SELECT id, name, dairy_name, email, mobile, supabase_user_id FROM owners WHERE id=$1 FOR UPDATE',
      [ownerId]
    );
    const owner = ownerResult.rows[0];
    if (!owner) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(404).json({ success: false, message: 'Owner not found.' });
    }

    const adminEmail = String(process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
    if (String(owner.email || '').trim().toLowerCase() === adminEmail) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(403).json({ success: false, message: 'The configured Super Admin account cannot be deleted here.' });
    }

    // Delete child records first because the current schema uses RESTRICT for
    // milk collections/payments -> farmers. All changes roll back if Auth deletion fails.
    await client.query(
      `DELETE FROM milk_collections WHERE farmer_id IN (SELECT id FROM farmers WHERE owner_id=$1)`,
      [ownerId]
    );
    await client.query(
      `DELETE FROM payments WHERE farmer_id IN (SELECT id FROM farmers WHERE owner_id=$1)`,
      [ownerId]
    );
    await client.query('DELETE FROM farmers WHERE owner_id=$1', [ownerId]);

    // Remove requests tied to this owner's contact details so the same email/mobile
    // can submit a fresh request without an old record carrying over.
    await client.query(
      'DELETE FROM registration_requests WHERE LOWER(email)=LOWER($1) OR mobile=$2',
      [owner.email, owner.mobile]
    );

    // Supabase Auth is the source of credentials. If deletion fails, rollback DB.
    if (owner.supabase_user_id) await deleteSupabaseUser(owner.supabase_user_id);

    await client.query('DELETE FROM owners WHERE id=$1', [ownerId]);
    await client.query('COMMIT');
    transactionStarted = false;

    return res.json({
      success: true,
      message: `Permanently deleted ${owner.dairy_name || owner.name}, including its farmers, milk collections, payments, registration requests, and linked login account. The email can request access again.`,
      deletedOwnerId: ownerId,
    });
  } catch (error) {
    if (transactionStarted) {
      try { await client.query('ROLLBACK'); } catch {}
    }
    console.error('Permanent owner deletion failed:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Could not permanently delete this owner. No database changes were committed. Check backend logs and Supabase service-role configuration.',
    });
  } finally {
    client.release();
  }
});

router.patch('/owners/:id/status', async (req, res) => {
  try {
    const status = String(req.body.status || '');
    if (!['active','suspended'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be active or suspended.' });
    const result = await pool.query('UPDATE owners SET account_status=$1 WHERE id=$2 RETURNING id,account_status', [status, Number(req.params.id)]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Owner not found.' });
    res.json({ success: true, owner: result.rows[0], message: `Owner account ${status}.` });
  } catch (e) { console.error(e.message); res.status(500).json({ success: false, message: 'Unable to update owner status.' }); }
});

router.patch('/owners/:id/subscription', async (req, res) => {
  try {
    const plan = String(req.body.plan || '').trim().slice(0, 40);
    const expiry = req.body.expiresAt ? new Date(req.body.expiresAt) : null;
    if (!plan) return res.status(400).json({ success: false, message: 'Enter a subscription plan.' });
    if (req.body.expiresAt && Number.isNaN(expiry.getTime())) return res.status(400).json({ success: false, message: 'Expiry date is invalid.' });
    const result = await pool.query('UPDATE owners SET subscription_plan=$1,subscription_expires_at=$2 WHERE id=$3 RETURNING id,subscription_plan,subscription_expires_at', [plan, expiry, Number(req.params.id)]);
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Owner not found.' });
    res.json({ success: true, owner: result.rows[0] });
  } catch (e) { console.error(e.message); res.status(500).json({ success: false, message: 'Unable to update subscription.' }); }
});

module.exports = router;
