const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware');
const router = express.Router();

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
const normalizeMobile = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return null;
};
const supabaseUrl = () => String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const anonKey = () => process.env.SUPABASE_ANON_KEY;

router.post('/login', async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    if (!validEmail(email) || !password) return res.status(400).json({ success: false, message: 'Enter a valid email and password.' });
    if (!supabaseUrl() || !anonKey()) return res.status(500).json({ success: false, message: 'Supabase is not configured. Follow SUPABASE_SETUP.md.' });
    const response = await fetch(`${supabaseUrl()}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: anonKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (!response.ok || !data.access_token || !data.user) {
      return res.status(401).json({ success: false, message: data.msg || data.message || data.error_description || 'Email or password is incorrect. If you were just approved, use the account setup link sent to your email.' });
    }
    if (!data.user.email_confirmed_at) return res.status(403).json({ success: false, message: 'Please verify your email using the link sent to your inbox.' });
    const isSuperAdmin = email === normalizeEmail(process.env.SUPER_ADMIN_EMAIL);
    if (isSuperAdmin) return res.json({ success: true, token: data.access_token, role: 'super_admin', user: { email } });
    // Resolve the tenant by the verified email first. An owner may have been
    // invited before an expired/reissued setup link created the final Auth user.
    // Since Supabase has authenticated the password and confirmed this exact
    // email, safely repair the mapping for an already-approved active owner.
    const result = await pool.query(
      `SELECT id, name, mobile, dairy_name, email, supabase_user_id, account_status, subscription_plan, subscription_expires_at, created_at
       FROM owners WHERE LOWER(email)=LOWER($1) LIMIT 1`, [email]
    );
    let owner = result.rows[0];
    if (!owner) {
      return res.status(403).json({ success: false, message: 'Your email is not linked to an approved dairy account. Submit an access request or contact the Super Admin.' });
    }
    if (owner.account_status !== 'active') return res.status(403).json({ success: false, message: `Your dairy account is ${owner.account_status}. Contact the Super Admin.` });
    if (owner.supabase_user_id !== data.user.id) {
      const identityOwner = await pool.query(
        'SELECT id FROM owners WHERE supabase_user_id=$1 AND id<>$2 LIMIT 1',
        [data.user.id, owner.id]
      );
      if (identityOwner.rowCount) {
        return res.status(403).json({ success: false, message: 'This Supabase login is already linked to another dairy account. Contact the Super Admin.' });
      }
      const linked = await pool.query(
        `UPDATE owners SET supabase_user_id=$1, email_verified_at=COALESCE(email_verified_at,NOW())
         WHERE id=$2 AND LOWER(email)=LOWER($3) AND account_status='active'
         RETURNING id, name, mobile, dairy_name, email, supabase_user_id, account_status, subscription_plan, subscription_expires_at, created_at`,
        [data.user.id, owner.id, email]
      );
      owner = linked.rows[0];
      if (!owner || owner.supabase_user_id !== data.user.id) {
        return res.status(403).json({ success: false, message: 'Your verified email could not be linked to this dairy account. Contact the Super Admin.' });
      }
    }
    if (owner.subscription_expires_at && new Date(owner.subscription_expires_at) < new Date()) return res.status(403).json({ success: false, message: 'Your subscription has expired. Contact the Super Admin to renew access.' });
    return res.json({ success: true, token: data.access_token, role: 'owner', owner });
  } catch (error) {
    console.error('Supabase login error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to log in. Check the backend and Supabase settings.' });
  }
});

router.post('/request-access', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const dairyName = String(req.body.dairyName || '').trim();
    const email = normalizeEmail(req.body.email);
    const mobile = normalizeMobile(req.body.mobile);
    const village = String(req.body.village || '').trim();
    if (name.length < 2 || dairyName.length < 2 || !validEmail(email) || !mobile) {
      return res.status(400).json({ success: false, message: 'Enter owner name, dairy name, valid Gmail/email and 10-digit mobile number.' });
    }
    const existingOwner = await pool.query('SELECT id FROM owners WHERE LOWER(email)=LOWER($1) OR mobile=$2', [email, mobile]);
    if (existingOwner.rows.length) return res.status(409).json({ success: false, message: 'An owner account with this email or mobile already exists.' });
    const existingRequest = await pool.query("SELECT id, status FROM registration_requests WHERE LOWER(email)=LOWER($1) AND status='pending' LIMIT 1", [email]);
    if (existingRequest.rows.length) return res.status(409).json({ success: false, message: 'A request for this email is already pending.' });
    await pool.query(
      `INSERT INTO registration_requests (name, dairy_name, email, mobile, village, status)
       VALUES ($1,$2,$3,$4,$5,'pending')`, [name, dairyName, email, mobile, village || null]
    );
    return res.status(201).json({ success: true, message: 'Your access request has been sent. You can log in only after the Super Admin approves it and you set your password from the email link.' });
  } catch (error) {
    console.error('Access request error:', error.message);
    return res.status(500).json({ success: false, message: 'Could not submit the request. Confirm that the Supabase database migration has completed.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  if (req.isSuperAdmin) return res.json({ success: true, role: 'super_admin', user: { email: req.authUser.email } });
  return res.json({ success: true, role: 'owner', owner: req.owner });
});

module.exports = router;
