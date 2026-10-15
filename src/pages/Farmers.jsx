import { Link } from "react-router-dom";
import { useMemo, useState } from "react";

function Farmers({
  farmers = [],
  archivedFarmers = [],
  collections = [],
  payments = [],
  onUpdateFarmer,
  onArchiveFarmer,
  onRestoreFarmer,
  onGetFarmerHistory,
}) {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const [editingFarmer, setEditingFarmer] = useState(null);
  const [editForm, setEditForm] = useState({ farmerNumber: "", name: "", mobile: "", village: "", preferredMessageMethod: "WhatsApp" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [actionError, setActionError] = useState("");
  const [historyFarmer, setHistoryFarmer] = useState(null);
  const [farmerHistory, setFarmerHistory] = useState([]);
  const [reportFarmer, setReportFarmer] = useState(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reportError, setReportError] = useState("");

  // ==========================================
  // CALCULATE FARMER BALANCE
  // ==========================================
  const getFarmerBalance = (farmerId) => {
    const milkTotal = collections
      .filter(
        (collection) =>
          Number(collection.farmer_id) ===
          Number(farmerId)
      )
      .reduce(
        (total, collection) =>
          total + Number(collection.amount || 0),
        0
      );

    const paymentTotal = payments
      .filter(
        (payment) =>
          Number(payment.farmer_id) ===
          Number(farmerId)
      )
      .reduce(
        (total, payment) =>
          total + Number(payment.amount || 0),
        0
      );

    return milkTotal - paymentTotal;
  };

  const dateOnly = (value) => {
    if (!value) return "";
    const text = String(value);
    // SQL DATE fields may be returned as ISO strings; retain the calendar date.
    return text.length >= 10 ? text.slice(0, 10) : "";
  };

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  const openReport = (farmer) => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    setFromDate(`${yyyy}-${mm}-01`);
    setToDate(`${yyyy}-${mm}-${dd}`);
    setReportError("");
    setReportFarmer(farmer);
  };

  const generateReport = () => {
    if (!reportFarmer) return;
    if (!fromDate || !toDate) {
      setReportError("Please select both From Date and To Date.");
      return;
    }
    if (fromDate > toDate) {
      setReportError("From Date cannot be later than To Date.");
      return;
    }

    const farmerCollections = collections
      .filter((item) => Number(item.farmer_id) === Number(reportFarmer.id))
      .filter((item) => {
        const date = dateOnly(item.collection_date || item.date);
        return date && date >= fromDate && date <= toDate;
      })
      .sort((a, b) => dateOnly(a.collection_date || a.date).localeCompare(dateOnly(b.collection_date || b.date)) || String(a.session || "").localeCompare(String(b.session || "")));

    const farmerPayments = payments
      .filter((item) => Number(item.farmer_id) === Number(reportFarmer.id))
      .filter((item) => {
        const date = dateOnly(item.payment_date || item.date);
        return date && date >= fromDate && date <= toDate;
      })
      .sort((a, b) => dateOnly(a.payment_date || a.date).localeCompare(dateOnly(b.payment_date || b.date)));

    const totalQuantity = farmerCollections.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalMilkAmount = farmerCollections.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalPayments = farmerPayments.filter((p) => p.type === "Payment").reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalAdvances = farmerPayments.filter((p) => p.type === "Advance").reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const netBalance = totalMilkAmount - totalPayments - totalAdvances;
    const weightedAverage = (key) => {
      const rows = farmerCollections.filter((row) => row[key] !== null && row[key] !== undefined && row[key] !== "" && Number.isFinite(Number(row[key])));
      const qty = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);
      return qty ? (rows.reduce((sum, row) => sum + Number(row.quantity || 0) * Number(row[key]), 0) / qty).toFixed(2) : "—";
    };
    const money = (n) => `₹${Number(n || 0).toFixed(2)}`;
    const displayDate = (value) => {
      const date = dateOnly(value);
      return date ? date.split("-").reverse().join("/") : "—";
    };

    const collectionRows = farmerCollections.map((item) => `<tr>
      <td>${escapeHtml(displayDate(item.collection_date || item.date))}</td>
      <td>${escapeHtml(item.session || "—")}</td>
      <td class="num">${Number(item.quantity || 0).toFixed(2)}</td>
      <td class="num">${item.fat == null ? "—" : Number(item.fat).toFixed(2)}</td>
      <td class="num">${item.snf == null || item.snf === "" ? "Not Entered" : Number(item.snf).toFixed(2)}</td>
      <td class="num">${item.degree == null ? "—" : Number(item.degree).toFixed(2)}</td>
      <td class="num">${money(item.rate)}</td><td class="num">${money(item.amount)}</td></tr>`).join("");
    const paymentRows = farmerPayments.map((item) => `<tr>
      <td>${escapeHtml(displayDate(item.payment_date || item.date))}</td>
      <td>${escapeHtml(item.type || "Payment")}</td>
      <td>${escapeHtml(item.note || "—")}</td>
      <td class="num">${money(item.amount)}</td></tr>`).join("");

    const dairyName = (typeof window !== "undefined" && (localStorage.getItem("dairy_owner") || ""));
    let ownerDetails = {};
    try { ownerDetails = JSON.parse(dairyName || "{}"); } catch { ownerDetails = {}; }
    const title = `Farmer_Report_${String(reportFarmer.farmer_number ?? reportFarmer.id).replace(/[^a-z0-9_-]/gi, "_")}_${fromDate}_to_${toDate}`;
    const printWindow = window.open("", "_blank", "width=1100,height=800");
    if (!printWindow) {
      setReportError("The report window was blocked. Allow pop-ups for localhost and try again.");
      return;
    }
    printWindow.document.open();
    printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
      <style>
        @page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;font-size:11px;margin:0}h1{font-size:22px;margin:0 0 5px}h2{font-size:14px;margin:20px 0 8px}.muted{color:#5b6473}.head{border-bottom:2px solid #0a946a;padding-bottom:12px;margin-bottom:14px}.details{display:grid;grid-template-columns:1fr 1fr;gap:5px 18px;margin:12px 0}.summary{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:14px 0}.metric{border:1px solid #d7dee8;border-radius:6px;padding:9px}.metric b{display:block;font-size:14px;margin-top:5px}table{width:100%;border-collapse:collapse;margin-top:6px}th,td{border:1px solid #d7dee8;padding:6px;text-align:left}th{background:#edf2f7}td.num,th.num{text-align:right}.totals{margin-top:12px;display:flex;justify-content:flex-end;gap:20px;font-size:12px}.foot{margin-top:24px;border-top:1px solid #d7dee8;padding-top:8px;color:#5b6473}.actions{padding:12px;background:#f3f4f6;margin-bottom:12px}@media print{.actions{display:none}}
      </style></head><body><div class="actions"><button onclick="window.print()">Print / Save as PDF</button> <span>In the print dialog, choose “Save as PDF”.</span></div>
      <div class="head"><h1>${escapeHtml(ownerDetails.dairy_name || "Dairy Management")}</h1><div class="muted">Farmer Milk Collection Statement</div></div>
      <div class="details"><div><b>Farmer:</b> ${escapeHtml(reportFarmer.name)}</div><div><b>Farmer Number:</b> ${escapeHtml(reportFarmer.farmer_number ?? reportFarmer.farmerNumber ?? "—")}</div><div><b>Mobile:</b> ${escapeHtml(reportFarmer.mobile || "—")}</div><div><b>Village:</b> ${escapeHtml(reportFarmer.village || "—")}</div><div><b>Report Period:</b> ${escapeHtml(displayDate(fromDate))} to ${escapeHtml(displayDate(toDate))}</div><div><b>Generated:</b> ${escapeHtml(new Date().toLocaleString())}</div></div>
      <div class="summary"><div class="metric">Total Milk Quantity<b>${totalQuantity.toFixed(2)} L</b></div><div class="metric">Milk Amount<b>${money(totalMilkAmount)}</b></div><div class="metric">Payments<b>${money(totalPayments)}</b></div><div class="metric">Advances<b>${money(totalAdvances)}</b></div><div class="metric">Period Balance<b>${money(netBalance)}</b></div></div>
      <h2>Milk Collection Details</h2><table><thead><tr><th>Date</th><th>Session</th><th class="num">Quantity (L)</th><th class="num">Fat</th><th class="num">SNF</th><th class="num">Degree</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>${collectionRows || '<tr><td colspan="8">No milk collection records found for this period.</td></tr>'}</tbody><tfoot><tr><th colspan="2">Total</th><th class="num">${totalQuantity.toFixed(2)}</th><th colspan="4"></th><th class="num">${money(totalMilkAmount)}</th></tr></tfoot></table>
      <div class="muted" style="margin-top:8px">Quantity-weighted averages for this period: Fat ${weightedAverage("fat")} · SNF ${weightedAverage("snf")} · Degree ${weightedAverage("degree")}</div>
      <h2>Payment / Advance Details</h2><table><thead><tr><th>Date</th><th>Type</th><th>Note</th><th class="num">Amount</th></tr></thead><tbody>${paymentRows || '<tr><td colspan="4">No payments or advances found for this period.</td></tr>'}</tbody></table>
      <div class="foot">This statement includes records dated from ${escapeHtml(displayDate(fromDate))} to ${escapeHtml(displayDate(toDate))}, inclusive. Period balance = milk amount − payments − advances.</div>
      <script>window.onload=()=>setTimeout(()=>window.print(),300);</script></body></html>`);
    printWindow.document.close();
    setReportFarmer(null);
  };

  // ==========================================
  // SEARCH
  // ==========================================
  const filteredFarmers = useMemo(() => {
    const searchText = search
      .toLowerCase()
      .trim();

    const sourceFarmers = activeTab === "active" ? farmers : archivedFarmers;
    if (!searchText) {
      return sourceFarmers;
    }

    return sourceFarmers.filter((farmer) => {
      const name = String(
        farmer.name || ""
      ).toLowerCase();

      const mobile = String(
        farmer.mobile || ""
      );

      const village = String(farmer.village || "").toLowerCase();
      const farmerNumber = String(farmer.farmer_number ?? farmer.farmerNumber ?? "").toLowerCase();

      return (
        name.includes(searchText) ||
        farmerNumber.includes(searchText) ||
        mobile.includes(searchText) ||
        village.includes(searchText)
      );
    });
  }, [farmers, archivedFarmers, search, activeTab]);

  const openEdit = (farmer) => {
    setActionError("");
    setEditingFarmer(farmer);
    setEditForm({
      farmerNumber: String(farmer.farmer_number ?? farmer.farmerNumber ?? ""),
      name: farmer.name || "",
      mobile: farmer.mobile || "",
      village: farmer.village || "",
      preferredMessageMethod: farmer.preferred_message_method || farmer.preferredMessageMethod || "WhatsApp",
    });
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editingFarmer || !onUpdateFarmer) return;
    setSavingEdit(true);
    setActionError("");
    try {
      await onUpdateFarmer(editingFarmer.id, editForm);
      setEditingFarmer(null);
    } catch (error) {
      setActionError(error.message || "Could not update farmer.");
    } finally {
      setSavingEdit(false);
    }
  };

  const archiveSelected = async (farmer) => {
    const confirmed = window.confirm(`Archive ${farmer.name}?

The farmer will be removed from the active list, but all old milk collections, payments and reports will be preserved.`);
    if (!confirmed) return;
    setActionError("");
    try {
      await onArchiveFarmer(farmer.id);
    } catch (error) {
      setActionError(error.message || "Could not archive farmer.");
    }
  };

  const restoreSelected = async (farmer) => {
    if (!window.confirm(`Restore ${farmer.name} to the active farmers list?`)) return;
    setActionError("");
    try {
      await onRestoreFarmer(farmer.id);
    } catch (error) {
      setActionError(error.message || "Could not restore farmer.");
    }
  };

  const openHistory = async (farmer) => {
    setActionError("");
    try {
      const history = await onGetFarmerHistory(farmer.id);
      setFarmerHistory(history);
      setHistoryFarmer(farmer);
    } catch (error) {
      setActionError(error.message || "Could not load edit history.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* =====================================
          HEADER
      ===================================== */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-4">

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              👨‍🌾 Farmers
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              {farmers.length} registered farmer
              {farmers.length !== 1 ? "s" : ""}
            </p>
          </div>

          <Link
            to="/"
            className="text-sm font-semibold text-slate-600 whitespace-nowrap"
          >
            ← Dashboard
          </Link>

        </div>
      </header>

      {/* =====================================
          MAIN
      ===================================== */}
      <main className="max-w-3xl mx-auto px-4 py-6">

        {/* ===================================
            ADD FARMER
        =================================== */}
        <Link
          to="/farmers/add"
          className="w-full bg-slate-900 text-white rounded-2xl py-4 px-5 flex items-center justify-center font-bold text-base hover:bg-slate-800 transition mb-5"
        >
          + Add New Farmer
        </Link>

        <div className="grid grid-cols-2 gap-2 mb-5">
          <button type="button" onClick={() => setActiveTab("active")} className={`rounded-xl px-4 py-3 text-sm font-bold ${activeTab === "active" ? "bg-slate-900 text-white" : "bg-white border text-slate-700"}`}>
            Active Farmers ({farmers.length})
          </button>
          <button type="button" onClick={() => setActiveTab("archived")} className={`rounded-xl px-4 py-3 text-sm font-bold ${activeTab === "archived" ? "bg-slate-900 text-white" : "bg-white border text-slate-700"}`}>
            Archived ({archivedFarmers.length})
          </button>
        </div>
        {actionError && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{actionError}</div>}

        {/* ===================================
            SEARCH
        =================================== */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-5">

          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Search Farmer
          </label>

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="🔍 Farmer number, name, mobile or village"
            className="w-full border border-slate-300 rounded-xl px-4 py-4 outline-none focus:ring-2 focus:ring-slate-300"
          />

        </div>

        {/* ===================================
            COUNT
        =================================== */}
        <div className="flex items-center justify-between mb-3">

          <p className="text-sm text-slate-500">
            {filteredFarmers.length} farmer
            {filteredFarmers.length !== 1
              ? "s"
              : ""}{" "}
            found
          </p>

        </div>

        {/* ===================================
            FARMER LIST
        =================================== */}
        {filteredFarmers.length > 0 ? (

          <div className="space-y-3">

            {filteredFarmers.map((farmer) => {

              const balance =
                getFarmerBalance(farmer.id);

              return (
                <div
                  key={farmer.id}
                  className="space-y-2"
                >
                <Link
                  to={`/farmer/${farmer.id}`}
                  className="block bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-400 hover:shadow-sm transition"
                >

                  {/* FARMER TOP */}
                  <div className="flex items-center justify-between gap-4">

                    <div className="flex items-center gap-4 min-w-0">

                      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-2xl flex-shrink-0">
                        👨‍🌾
                      </div>

                      <div className="min-w-0">

                        <h2 className="font-bold text-slate-800 truncate">
                          {farmer.name}
                        </h2>

                        <p className="text-sm font-semibold text-indigo-700 mt-1">
                          Farmer No: {farmer.farmer_number ?? farmer.farmerNumber ?? "—"}
                        </p>

                        <p className="text-sm text-slate-500 mt-1">
                          📱 {farmer.mobile}
                        </p>

                        <p className="text-sm text-slate-500">
                          📍{" "}
                          {farmer.village ||
                            "Village not added"}
                        </p>

                      </div>

                    </div>

                    <div className="text-xl text-slate-400">
                      →
                    </div>

                  </div>

                  {/* FARMER SUMMARY */}
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">

                    {/* OWNER-ASSIGNED NUMBER */}
                    <div>
                      <p className="text-xs text-slate-400">Farmer Number</p>
                      <p className="text-sm font-semibold text-slate-700 mt-1">
                        {farmer.farmer_number ?? farmer.farmerNumber ?? "—"}
                      </p>
                    </div>

                    {/* BALANCE */}
                    <div className="text-right">

                      <p className="text-xs text-slate-400">
                        Current Balance
                      </p>

                      <p
                        className={`text-base font-bold mt-1 ${
                          balance >= 0
                            ? "text-green-700"
                            : "text-red-600"
                        }`}
                      >
                        ₹
                        {Number(balance).toFixed(2)}
                      </p>

                    </div>

                  </div>

                </Link>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button type="button" onClick={() => openEdit(farmer)} className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-3 text-sm font-bold text-blue-800">✏️ Edit Farmer</button>
                  {activeTab === "active" ? (
                    <button type="button" onClick={() => archiveSelected(farmer)} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm font-bold text-amber-800">📦 Archive</button>
                  ) : (
                    <button type="button" onClick={() => restoreSelected(farmer)} className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-sm font-bold text-emerald-800">♻️ Restore Farmer</button>
                  )}
                  <button type="button" onClick={() => openHistory(farmer)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-700">🕘 Edit History</button>
                </div>
                <button
                  type="button"
                  onClick={() => openReport(farmer)}
                  className="w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  📄 Generate Report / PDF
                </button>
                </div>
              );
            })}

          </div>

        ) : (

          /* =================================
             EMPTY STATE
          ================================= */
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">

            <div className="text-5xl mb-4">
              {(activeTab === "active" ? farmers : archivedFarmers).length === 0
                ? "👨‍🌾"
                : "🔍"}
            </div>

            <h2 className="font-bold text-slate-800">

              {(activeTab === "active" ? farmers : archivedFarmers).length === 0
                ? (activeTab === "active" ? "No Active Farmers" : "No Archived Farmers")
                : "No Farmer Found"}

            </h2>

            <p className="text-sm text-slate-500 mt-2">

              {(activeTab === "active" ? farmers : archivedFarmers).length === 0
                ? (activeTab === "active" ? "Add your first farmer to start milk collection." : "Farmers you archive will appear here. Their old records remain safe.")
                : "Try another farmer number, name, mobile number or village."}

            </p>

            {activeTab === "active" && farmers.length === 0 ? (

              <Link
                to="/farmers/add"
                className="inline-block mt-5 bg-slate-900 text-white px-5 py-3 rounded-xl font-semibold"
              >
                + Add First Farmer
              </Link>

            ) : (

              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-5 bg-slate-900 text-white px-5 py-3 rounded-xl font-semibold"
              >
                Clear Search
              </button>

            )}

          </div>

        )}

        {editingFarmer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="edit-farmer-title">
            <form onSubmit={saveEdit} className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
              <h2 id="edit-farmer-title" className="text-xl font-bold text-slate-900">Edit Farmer</h2>
              <p className="mt-1 mb-5 text-sm text-slate-500">Updating details will not change past milk collections, payments or reports.</p>
              <div className="space-y-4">
                <label className="block text-sm font-semibold text-slate-700">Farmer Number<input required inputMode="numeric" pattern="[0-9]{1,30}" value={editForm.farmerNumber} onChange={(e) => setEditForm({ ...editForm, farmerNumber: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3" /></label>
                <label className="block text-sm font-semibold text-slate-700">Farmer Name<input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3" /></label>
                <label className="block text-sm font-semibold text-slate-700">Mobile Number<input required type="tel" maxLength={20} value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3" /></label>
                <label className="block text-sm font-semibold text-slate-700">Village / Address<input value={editForm.village} onChange={(e) => setEditForm({ ...editForm, village: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3" /></label>
                <label className="block text-sm font-semibold text-slate-700">Receipt Method<select value={editForm.preferredMessageMethod} onChange={(e) => setEditForm({ ...editForm, preferredMessageMethod: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3"><option value="WhatsApp">WhatsApp</option><option value="SMS">SMS</option><option value="None">Do not send</option></select></label>
              </div>
              {actionError && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}
              <div className="mt-6 grid grid-cols-2 gap-3"><button type="button" disabled={savingEdit} onClick={() => setEditingFarmer(null)} className="rounded-xl border border-slate-300 px-4 py-3 font-semibold">Cancel</button><button type="submit" disabled={savingEdit} className="rounded-xl bg-slate-900 px-4 py-3 font-bold text-white disabled:opacity-50">{savingEdit ? "Saving…" : "Save Changes"}</button></div>
            </form>
          </div>
        )}

        {historyFarmer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="farmer-history-title">
            <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3"><div><h2 id="farmer-history-title" className="text-xl font-bold text-slate-900">Farmer Change History</h2><p className="mt-1 text-sm text-slate-500">{historyFarmer.name} · No. {historyFarmer.farmer_number ?? historyFarmer.farmerNumber}</p></div><button type="button" onClick={() => setHistoryFarmer(null)} className="text-2xl text-slate-500" aria-label="Close">×</button></div>
              {farmerHistory.length ? <div className="mt-5 space-y-3">{farmerHistory.map((entry) => <div key={entry.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-2"><span className="font-bold capitalize text-slate-800">{entry.action}</span><span className="text-xs text-slate-500">{new Date(entry.created_at).toLocaleString()}</span></div>{entry.action === "updated" && <div className="mt-2 space-y-1 text-sm text-slate-600">{Object.keys(entry.new_values || {}).map((key) => { const oldValue = entry.old_values?.[key] ?? "—"; const newValue = entry.new_values?.[key] ?? "—"; return String(oldValue) !== String(newValue) ? <p key={key}><span className="font-semibold">{key.replaceAll("_", " ")}:</span> {String(oldValue)} → {String(newValue)}</p> : null; })}</div>}</div>)}</div> : <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No changes recorded yet.</p>}
              <button type="button" onClick={() => setHistoryFarmer(null)} className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 font-bold text-white">Close</button>
            </div>
          </div>
        )}

        {reportFarmer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="report-title">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="report-title" className="text-xl font-bold text-slate-900">Generate Farmer PDF</h2>
                  <p className="mt-1 text-sm text-slate-500">{reportFarmer.name} · Farmer No. {reportFarmer.farmer_number ?? reportFarmer.farmerNumber ?? "—"}</p>
                </div>
                <button type="button" onClick={() => setReportFarmer(null)} className="rounded-lg px-3 py-1 text-xl text-slate-500" aria-label="Close">×</button>
              </div>
              <div className="mt-5 space-y-4">
                <div><label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="report-from">From Date</label><input id="report-from" type="date" value={fromDate} max={toDate || undefined} onChange={(e) => setFromDate(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" required /></div>
                <div><label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="report-to">To Date</label><input id="report-to" type="date" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3" required /></div>
                <p className="text-xs text-slate-500">PDF includes milk collection, quantity, Fat, SNF, Degree, rate, amount, and payments/advances within the selected date range.</p>
                {reportError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{reportError}</p>}
                <button type="button" onClick={generateReport} className="w-full rounded-xl bg-emerald-600 px-4 py-3 font-bold text-white hover:bg-emerald-700">Generate PDF</button>
                <button type="button" onClick={() => setReportFarmer(null)} className="w-full rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700">Cancel</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Farmers;