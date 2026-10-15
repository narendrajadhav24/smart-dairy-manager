const express = require("express");
const pool = require("../db");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`SELECT p.id,p.farmer_id,p.payment_date,p.type,p.amount,p.note,p.created_at,f.name AS farmer_name,f.mobile AS farmer_mobile FROM payments p JOIN farmers f ON f.id=p.farmer_id WHERE f.owner_id=$1 ORDER BY p.payment_date DESC,p.id DESC`, [req.ownerId]);
    res.json({ success: true, payments: result.rows });
  } catch (error) {
    console.error("Get payments error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch payments" });
  }
});

router.get("/farmer/:farmerId", async (req, res) => {
  try {
    const result = await pool.query(`SELECT p.id,p.farmer_id,p.payment_date,p.type,p.amount,p.note,p.created_at FROM payments p JOIN farmers f ON f.id=p.farmer_id WHERE p.farmer_id=$1 AND f.owner_id=$2 ORDER BY p.payment_date DESC,p.id DESC`, [req.params.farmerId, req.ownerId]);
    res.json({ success: true, payments: result.rows });
  } catch (error) {
    console.error("Get farmer payments error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch farmer payments" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { farmerId, date, type, note } = req.body;
    const amount = Number(req.body.amount);
    if (!farmerId || !date || !["Payment", "Advance"].includes(type) || !Number.isFinite(amount) || amount <= 0) return res.status(400).json({ success: false, message: "Farmer, date, valid type, and positive amount are required" });
    const farmer = await pool.query(`SELECT id FROM farmers WHERE id=$1 AND owner_id=$2 AND is_active=TRUE`, [farmerId, req.ownerId]);
    if (!farmer.rows.length) return res.status(404).json({ success: false, message: "Active farmer not found in your dairy. Restore the farmer before adding a new payment." });
    const result = await pool.query(`INSERT INTO payments (farmer_id,payment_date,type,amount,note) VALUES ($1,$2,$3,$4,$5) RETURNING id,farmer_id,payment_date,type,amount,note,created_at`, [farmerId,date,type,Number(amount.toFixed(2)),String(note || "").trim() || null]);
    res.status(201).json({ success: true, message: "Payment saved successfully", payment: result.rows[0] });
  } catch (error) {
    console.error("Add payment error:", error.message);
    res.status(500).json({ success: false, message: "Failed to save payment" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { farmerId, date, type, note } = req.body;
    const amount = Number(req.body.amount);
    if (!farmerId || !date || !["Payment", "Advance"].includes(type) || !Number.isFinite(amount) || amount <= 0) return res.status(400).json({ success: false, message: "Farmer, date, valid type, and positive amount are required" });
    const farmer = await pool.query(`SELECT id FROM farmers WHERE id=$1 AND owner_id=$2 AND is_active=TRUE`, [farmerId, req.ownerId]);
    if (!farmer.rows.length) return res.status(404).json({ success: false, message: "Farmer not found in your dairy" });
    const result = await pool.query(`UPDATE payments p SET farmer_id=$1,payment_date=$2,type=$3,amount=$4,note=$5 WHERE p.id=$6 AND EXISTS (SELECT 1 FROM farmers oldf WHERE oldf.id=p.farmer_id AND oldf.owner_id=$7) RETURNING p.id,p.farmer_id,p.payment_date,p.type,p.amount,p.note,p.created_at`, [farmerId,date,type,Number(amount.toFixed(2)),String(note || "").trim() || null,req.params.id,req.ownerId]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: "Payment not found in your dairy" });
    res.json({ success: true, message: "Payment updated successfully", payment: result.rows[0] });
  } catch (error) {
    console.error("Update payment error:", error.message);
    res.status(500).json({ success: false, message: "Failed to update payment" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(`DELETE FROM payments p WHERE p.id=$1 AND EXISTS (SELECT 1 FROM farmers f WHERE f.id=p.farmer_id AND f.owner_id=$2) RETURNING p.id`, [req.params.id, req.ownerId]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: "Payment not found in your dairy" });
    res.json({ success: true, message: "Payment deleted successfully" });
  } catch (error) {
    console.error("Delete payment error:", error.message);
    res.status(500).json({ success: false, message: "Failed to delete payment" });
  }
});

module.exports = router;
