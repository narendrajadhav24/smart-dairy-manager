const pool = require('./db');

async function getSupabaseUser(token) {
  const baseUrl = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!baseUrl || !anonKey) throw new Error('Supabase environment is not configured');
  const response = await fetch(`${baseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  return response.json();
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' });
  }
  try {
    const token = header.slice(7);
    const user = await getSupabaseUser(token);
    if (!user?.id || !user?.email) {
      return res.status(401).json({ success: false, message: 'Your session is invalid or expired. Please log in again.' });
    }
    req.authUser = user;
    req.authToken = token;
    req.isSuperAdmin = String(user.email).toLowerCase() === String(process.env.SUPER_ADMIN_EMAIL || '').toLowerCase();
    if (req.isSuperAdmin) {
      req.owner = null;
      req.ownerId = null;
      return next();
    }

    // Resolve the approved tenant by exact verified email. This repairs a stale
    // Supabase user ID after a fresh invite/password setup, without ever linking
    // an identity to a different email or a non-active owner.
    const result = await pool.query(
      `SELECT id, name, mobile, dairy_name, email, supabase_user_id, account_status, subscription_plan, subscription_expires_at, created_at
       FROM owners WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [user.email]
    );
    req.owner = result.rows[0] || null;
    if (!req.owner) {
      return res.status(403).json({ success: false, message: 'This login is not linked to an approved dairy account. Contact the Super Admin.' });
    }
    if (req.owner.account_status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your dairy account is not active. Contact the Super Admin.' });
    }
    if (req.owner.supabase_user_id !== user.id) {
      const identityOwner = await pool.query(
        'SELECT id FROM owners WHERE supabase_user_id=$1 AND id<>$2 LIMIT 1',
        [user.id, req.owner.id]
      );
      if (identityOwner.rowCount) {
        return res.status(403).json({ success: false, message: 'This login is already linked to another dairy account. Contact the Super Admin.' });
      }
      const linked = await pool.query(
        `UPDATE owners SET supabase_user_id=$1, email_verified_at=COALESCE(email_verified_at,NOW())
         WHERE id=$2 AND LOWER(email)=LOWER($3) AND account_status='active'
         RETURNING id, name, mobile, dairy_name, email, supabase_user_id, account_status, subscription_plan, subscription_expires_at, created_at`,
        [user.id, req.owner.id, user.email]
      );
      req.owner = linked.rows[0] || null;
    }
    if (!req.owner || req.owner.supabase_user_id !== user.id) {
      return res.status(403).json({ success: false, message: 'This login is not linked to an approved dairy account. Contact the Super Admin.' });
    }
    if (req.owner.account_status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your dairy account is not active. Contact the Super Admin.' });
    }
    if (req.owner.subscription_expires_at && new Date(req.owner.subscription_expires_at) < new Date()) {
      return res.status(403).json({ success: false, message: 'Your subscription has expired. Contact the Super Admin to renew access.' });
    }
    req.ownerId = Number(req.owner.id);
    return next();
  } catch (error) {
    console.error('Authentication validation error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to validate login. Check Supabase configuration.' });
  }
}

function requireAuth(req, res, next) {
  return authenticate(req, res, (error) => {
    if (error) return next(error);
    if (req.isSuperAdmin) return res.status(403).json({ success: false, message: 'Use the Super Admin Panel for this account.' });
    return next();
  });
}

function requireSuperAdmin(req, res, next) {
  return authenticate(req, res, (error) => {
    if (error) return next(error);
    if (!req.isSuperAdmin) return res.status(403).json({ success: false, message: 'Super Admin access required.' });
    return next();
  });
}

module.exports = { requireAuth, requireSuperAdmin, getSupabaseUser };
