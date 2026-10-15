const express = require("express");
const pool = require("../db");
const router = express.Router();

const COLLECTION_FIELDS = `mc.id, mc.farmer_id, mc.collection_date, mc.session, mc.quantity, mc.fat, mc.snf, mc.degree, mc.rate, mc.amount, mc.created_at`;

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${COLLECTION_FIELDS}, f.name AS farmer_name, f.farmer_number, f.mobile AS farmer_mobile, f.preferred_message_method
       FROM milk_collections mc JOIN farmers f ON f.id=mc.farmer_id
       WHERE f.owner_id=$1 ORDER BY mc.collection_date DESC, mc.id DESC`,
      [req.ownerId]
    );
    res.json({ success: true, collections: result.rows });
  } catch (error) {
    console.error("Get milk collections error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch milk collections" });
  }
});

router.get("/farmer/:farmerId", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${COLLECTION_FIELDS}
       FROM milk_collections mc JOIN farmers f ON f.id=mc.farmer_id
       WHERE mc.farmer_id=$1 AND f.owner_id=$2 ORDER BY mc.collection_date DESC, mc.id DESC`,
      [req.params.farmerId, req.ownerId]
    );
    res.json({ success: true, collections: result.rows });
  } catch (error) {
    console.error("Get farmer collections error:", error.message);
    res.status(500).json({ success: false, message: "Failed to fetch farmer collections" });
  }
});

function parseCollection(body) {
  const quantity = Number(body.quantity);
  const fat = Number(body.fat);
  const snf = body.snf === "" || body.snf === null || body.snf === undefined ? null : Number(body.snf);
  const degree = Number(body.degree);
  const rate = Number(body.rate);
  const session = body.session;
  const date = body.date;
  if (!body.farmerId || !date) return { error: "Farmer and collection date are required" };
  if (!["Morning", "Evening"].includes(session)) return { error: "Session must be Morning or Evening" };
  if (!Number.isFinite(quantity) || quantity <= 0) return { error: "Milk quantity must be greater than zero" };
  if (!Number.isFinite(fat) || fat <= 0) return { error: "FAT must be greater than zero" };
  if (snf !== null && (!Number.isFinite(snf) || snf <= 0)) return { error: "SNF must be greater than zero when provided, or leave it blank" };
  if (!Number.isFinite(degree) || degree <= 0) return { error: "Degree is required and must be greater than zero" };
  if (!Number.isFinite(rate) || rate <= 0) return { error: "Rate must be greater than zero" };
  return { quantity, fat, snf, degree, rate, session, date, farmerId: body.farmerId };
}

router.post("/", async (req, res) => {
  try {
    const parsed = parseCollection(req.body);
    if (parsed.error) return res.status(400).json({ success: false, message: parsed.error });
    const { farmerId, date, session, quantity, fat, snf, degree, rate } = parsed;
    const farmerResult = await pool.query(
      `SELECT id, name, farmer_number, mobile, preferred_message_method, owner_id FROM farmers WHERE id=$1 AND owner_id=$2 AND is_active=TRUE`,
      [farmerId, req.ownerId]
    );
    if (!farmerResult.rows.length) return res.status(404).json({ success: false, message: "Active farmer not found in your dairy. Restore the farmer before adding a new collection." });
    const farmer = farmerResult.rows[0];
    const ownerResult = await pool.query(`SELECT dairy_name FROM owners WHERE id=$1`, [req.ownerId]);
    const dairyName = ownerResult.rows[0]?.dairy_name || "Dairy";
    const amount = Number((quantity * rate).toFixed(2));
    const result = await pool.query(
      `INSERT INTO milk_collections (farmer_id, collection_date, session, quantity, fat, snf, degree, rate, amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id, farmer_id, collection_date, session, quantity, fat, snf, degree, rate, amount, created_at`,
      [farmerId, date, session, quantity, fat, snf, degree, rate, amount]
    );
    const collection = { ...result.rows[0], farmer_name: farmer.name, farmer_number: farmer.farmer_number, farmer_mobile: farmer.mobile, preferred_message_method: farmer.preferred_message_method, dairy_name: dairyName };
    res.status(201).json({ success: true, message: "Milk collection saved successfully", collection, notification: { status: "not-sent", preferredMethod: farmer.preferred_message_method, message: "Collection saved. Open the prepared receipt to send it through the selected app." } });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ success: false, message: `A ${req.body.session} milk collection already exists for this farmer on this date.` });
    console.error("Add milk collection error:", error.message);
    res.status(500).json({ success: false, message: "Failed to save milk collection" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const parsed = parseCollection(req.body);
    if (parsed.error) return res.status(400).json({ success: false, message: parsed.error });
    const { farmerId, date, session, quantity, fat, snf, degree, rate } = parsed;
    const farmerResult = await pool.query(
      `SELECT id, name, farmer_number, mobile, preferred_message_method FROM farmers WHERE id=$1 AND owner_id=$2`,
      [farmerId, req.ownerId]
    );
    if (!farmerResult.rows.length) return res.status(404).json({ success: false, message: "Farmer not found in your dairy" });
    const amount = Number((quantity * rate).toFixed(2));
    const result = await pool.query(
      `UPDATE milk_collections mc SET farmer_id=$1, collection_date=$2, session=$3, quantity=$4, fat=$5, snf=$6, degree=$7, rate=$8, amount=$9
       WHERE mc.id=$10 AND EXISTS (SELECT 1 FROM farmers oldf WHERE oldf.id=mc.farmer_id AND oldf.owner_id=$11)
       RETURNING mc.id, mc.farmer_id, mc.collection_date, mc.session, mc.quantity, mc.fat, mc.snf, mc.degree, mc.rate, mc.amount, mc.created_at`,
      [farmerId, date, session, quantity, fat, snf, degree, rate, amount, req.params.id, req.ownerId]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: "Milk collection not found in your dairy" });
    const ownerResult = await pool.query(`SELECT dairy_name FROM owners WHERE id=$1`, [req.ownerId]);
    res.json({ success: true, message: "Milk collection updated successfully", collection: { ...result.rows[0], farmer_name: farmerResult.rows[0].name, farmer_number: farmerResult.rows[0].farmer_number, farmer_mobile: farmerResult.rows[0].mobile, preferred_message_method: farmerResult.rows[0].preferred_message_method, dairy_name: ownerResult.rows[0]?.dairy_name || "Dairy" } });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ success: false, message: `A ${req.body.session} milk collection already exists for this farmer on this date.` });
    console.error("Update milk collection error:", error.message);
    res.status(500).json({ success: false, message: "Failed to update milk collection" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM milk_collections mc WHERE mc.id=$1 AND EXISTS (SELECT 1 FROM farmers f WHERE f.id=mc.farmer_id AND f.owner_id=$2) RETURNING mc.id`,
      [req.params.id, req.ownerId]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: "Milk collection not found in your dairy" });
    res.json({ success: true, message: "Milk collection deleted successfully" });
  } catch (error) {
    console.error("Delete milk collection error:", error.message);
    res.status(500).json({ success: false, message: "Failed to delete milk collection" });
  }
});

module.exports = router;
