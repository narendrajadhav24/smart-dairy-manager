const express = require("express");
const pool = require("../db");
const router = express.Router();

const FARMER_FIELDS = `id, owner_id, farmer_number, name, mobile, village, preferred_message_method, created_at, is_active, deleted_at`;

function normalizeFarmerNumber(value) {
  const number = String(value ?? "").trim();
  return /^\d{1,30}$/.test(number) ? number : null;
}

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${FARMER_FIELDS} FROM farmers WHERE owner_id=$1 AND is_active=TRUE ORDER BY id DESC`,
      [req.ownerId]
    );
    res.json({ success: true, farmers: result.rows });
  } catch (error) {
    console.error("Get farmers error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch farmers" });
  }
});

// Archived farmers remain available for historical records and can be restored.
router.get("/archived", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${FARMER_FIELDS} FROM farmers WHERE owner_id=$1 AND is_active=FALSE ORDER BY deleted_at DESC NULLS LAST, id DESC`,
      [req.ownerId]
    );
    res.json({ success: true, farmers: result.rows });
  } catch (error) {
    console.error("Get archived farmers error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch archived farmers" });
  }
});

router.get("/:id/history", async (req, res) => {
  try {
    const farmer = await pool.query(`SELECT id FROM farmers WHERE id=$1 AND owner_id=$2`, [req.params.id, req.ownerId]);
    if (!farmer.rows.length) return res.status(404).json({ success: false, message: "Farmer not found" });
    const result = await pool.query(
      `SELECT id, action, old_values, new_values, created_at FROM farmer_change_history WHERE farmer_id=$1 AND owner_id=$2 ORDER BY created_at DESC LIMIT 100`,
      [req.params.id, req.ownerId]
    );
    res.json({ success: true, history: result.rows });
  } catch (error) {
    console.error("Get farmer history error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch farmer history" });
  }
});

// Search by the owner's farmer number, name, mobile or village.
router.get("/search/:term", async (req, res) => {
  try {
    const term = String(req.params.term || "").trim();
    if (!term) return res.json({ success: true, farmers: [] });
    const result = await pool.query(
      `SELECT ${FARMER_FIELDS}
       FROM farmers
       WHERE owner_id=$1 AND is_active=TRUE AND (
         farmer_number=$2 OR name ILIKE $3 OR mobile ILIKE $3 OR COALESCE(village,'') ILIKE $3
       )
       ORDER BY CASE WHEN farmer_number=$2 THEN 0 ELSE 1 END, name ASC
       LIMIT 50`,
      [req.ownerId, term, `%${term}%`]
    );
    res.json({ success: true, farmers: result.rows });
  } catch (error) {
    console.error("Search farmers error:", error.message);
    res.status(500).json({ success: false, message: "Failed to search farmers" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${FARMER_FIELDS} FROM farmers WHERE id=$1 AND owner_id=$2`,
      [req.params.id, req.ownerId]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: "Farmer not found" });
    res.json({ success: true, farmer: result.rows[0] });
  } catch (error) {
    console.error("Get farmer error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch farmer" });
  }
});

router.post("/", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const mobile = String(req.body.mobile || "").trim();
    const village = String(req.body.village || "").trim() || null;
    const farmerNumber = normalizeFarmerNumber(req.body.farmerNumber ?? req.body.farmer_number);
    const method = ["WhatsApp", "SMS", "None"].includes(req.body.preferredMessageMethod) ? req.body.preferredMessageMethod : "WhatsApp";

    if (!name || !mobile) return res.status(400).json({ success: false, message: "Farmer name and mobile number are required" });
    if (!farmerNumber) return res.status(400).json({ success: false, message: "Enter a farmer number using digits only (1–30 digits)" });

    const duplicate = await pool.query(
      `SELECT id FROM farmers WHERE owner_id=$1 AND is_active=TRUE AND (mobile=$2 OR farmer_number=$3)`,
      [req.ownerId, mobile, farmerNumber]
    );
    if (duplicate.rows.length) {
      const sameNumber = await pool.query(`SELECT id FROM farmers WHERE owner_id=$1 AND is_active=TRUE AND farmer_number=$2`, [req.ownerId, farmerNumber]);
      return res.status(409).json({ success: false, message: sameNumber.rows.length ? "This farmer number is already used in your dairy" : "A farmer with this mobile number already exists in your dairy" });
    }

    const result = await pool.query(
      `INSERT INTO farmers (owner_id, farmer_number, name, mobile, village, preferred_message_method)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING ${FARMER_FIELDS}`,
      [req.ownerId, farmerNumber, name, mobile, village, method]
    );
    res.status(201).json({ success: true, message: "Farmer added successfully", farmer: result.rows[0] });
  } catch (error) {
    console.error("Add farmer error:", error.message);
    res.status(error.code === "23505" ? 409 : 500).json({ success: false, message: error.code === "23505" ? "Farmer number or mobile is already used in your dairy" : "Failed to add farmer" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const mobile = String(req.body.mobile || "").trim();
    const village = String(req.body.village || "").trim() || null;
    const farmerNumber = normalizeFarmerNumber(req.body.farmerNumber ?? req.body.farmer_number);
    const method = ["WhatsApp", "SMS", "None"].includes(req.body.preferredMessageMethod) ? req.body.preferredMessageMethod : "WhatsApp";
    if (!name || !mobile) return res.status(400).json({ success: false, message: "Farmer name and mobile number are required" });
    if (!farmerNumber) return res.status(400).json({ success: false, message: "Enter a farmer number using digits only (1–30 digits)" });

    const duplicate = await pool.query(
      `SELECT id FROM farmers WHERE owner_id=$1 AND is_active=TRUE AND id<>$2 AND (mobile=$3 OR farmer_number=$4)`,
      [req.ownerId, req.params.id, mobile, farmerNumber]
    );
    if (duplicate.rows.length) return res.status(409).json({ success: false, message: "That farmer number or mobile is already used in your dairy" });

    const oldResult = await pool.query(
      `SELECT farmer_number, name, mobile, village, preferred_message_method FROM farmers WHERE id=$1 AND owner_id=$2`,
      [req.params.id, req.ownerId]
    );
    if (!oldResult.rows.length) return res.status(404).json({ success: false, message: "Farmer not found" });
    const oldValues = oldResult.rows[0];
    const result = await pool.query(
      `UPDATE farmers SET farmer_number=$1, name=$2, mobile=$3, village=$4, preferred_message_method=$5
       WHERE id=$6 AND owner_id=$7 RETURNING ${FARMER_FIELDS}`,
      [farmerNumber, name, mobile, village, method, req.params.id, req.ownerId]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: "Farmer not found" });
    await pool.query(
      `INSERT INTO farmer_change_history (owner_id, farmer_id, changed_by, action, old_values, new_values) VALUES ($1,$2,$3,'updated',$4::jsonb,$5::jsonb)`,
      [req.ownerId, req.params.id, req.ownerId, JSON.stringify(oldValues), JSON.stringify({ farmer_number: farmerNumber, name, mobile, village, preferred_message_method: method })]
    );
    res.json({ success: true, message: "Farmer updated successfully", farmer: result.rows[0] });
  } catch (error) {
    console.error("Update farmer error:", error.message);
    res.status(error.code === "23505" ? 409 : 500).json({ success: false, message: error.code === "23505" ? "Farmer number or mobile is already used in your dairy" : "Failed to update farmer" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const oldResult = await pool.query(
      `SELECT farmer_number, name, mobile, village, preferred_message_method FROM farmers WHERE id=$1 AND owner_id=$2 AND is_active=TRUE`,
      [req.params.id, req.ownerId]
    );
    if (!oldResult.rows.length) return res.status(404).json({ success: false, message: "Active farmer not found" });
    const result = await pool.query(
      `UPDATE farmers SET is_active=FALSE, deleted_at=NOW(), deleted_by=$3 WHERE id=$1 AND owner_id=$2 AND is_active=TRUE RETURNING id,name,farmer_number,is_active,deleted_at`,
      [req.params.id, req.ownerId, req.ownerId]
    );
    await pool.query(
      `INSERT INTO farmer_change_history (owner_id, farmer_id, changed_by, action, old_values, new_values) VALUES ($1,$2,$3,'archived',$4::jsonb,$5::jsonb)`,
      [req.ownerId, req.params.id, req.ownerId, JSON.stringify(oldResult.rows[0]), JSON.stringify({ is_active: false, deleted_at: result.rows[0].deleted_at })]
    );
    res.json({ success: true, message: "Farmer archived. All old milk collections and payments are preserved.", farmer: result.rows[0] });
  } catch (error) {
    console.error("Archive farmer error:", error.message);
    res.status(500).json({ success: false, message: "Failed to archive farmer" });
  }
});

router.post("/:id/restore", async (req, res) => {
  try {
    const archived = await pool.query(
      `SELECT farmer_number, mobile, name, village, preferred_message_method FROM farmers WHERE id=$1 AND owner_id=$2 AND is_active=FALSE`,
      [req.params.id, req.ownerId]
    );
    if (!archived.rows.length) return res.status(404).json({ success: false, message: "Archived farmer not found" });
    const duplicate = await pool.query(
      `SELECT id FROM farmers WHERE owner_id=$1 AND is_active=TRUE AND id<>$2 AND (mobile=$3 OR farmer_number=$4)`,
      [req.ownerId, req.params.id, archived.rows[0].mobile, archived.rows[0].farmer_number]
    );
    if (duplicate.rows.length) return res.status(409).json({ success: false, message: "Cannot restore: another active farmer uses this farmer number or mobile number. Edit the archived farmer first or update the active farmer." });
    const result = await pool.query(
      `UPDATE farmers SET is_active=TRUE, deleted_at=NULL, deleted_by=NULL WHERE id=$1 AND owner_id=$2 AND is_active=FALSE RETURNING ${FARMER_FIELDS}`,
      [req.params.id, req.ownerId]
    );
    await pool.query(
      `INSERT INTO farmer_change_history (owner_id, farmer_id, changed_by, action, old_values, new_values) VALUES ($1,$2,$3,'restored',$4::jsonb,$5::jsonb)`,
      [req.ownerId, req.params.id, req.ownerId, JSON.stringify({ is_active: false }), JSON.stringify({ is_active: true })]
    );
    res.json({ success: true, message: "Farmer restored successfully", farmer: result.rows[0] });
  } catch (error) {
    console.error("Restore farmer error:", error.message);
    res.status(error.code === "23505" ? 409 : 500).json({ success: false, message: error.code === "23505" ? "Farmer number or mobile is already used in your dairy" : "Failed to restore farmer" });
  }
});

module.exports = router;
