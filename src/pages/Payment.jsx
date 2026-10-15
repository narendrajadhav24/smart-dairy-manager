import { toLocalISODate, getTodayISODate } from "../utils/dateUtils";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

function Payment({
  farmers = [],
  payments = [],
  onAddPayment,
  onUpdatePayment,
}) {
  const navigate = useNavigate();
  const { farmerId, paymentId } = useParams();

  const isEditMode = Boolean(paymentId);

  const farmer = useMemo(() => {
    return farmers.find(
      (item) => Number(item.id) === Number(farmerId)
    );
  }, [farmers, farmerId]);

  const existingPayment = useMemo(() => {
    if (!paymentId) return null;

    return payments.find(
      (item) => Number(item.id) === Number(paymentId)
    );
  }, [payments, paymentId]);

  const [form, setForm] = useState({
    date: getTodayISODate(),
    type: "Payment",
    amount: "",
    note: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD EXISTING PAYMENT FOR EDIT
  // ==========================================
  useEffect(() => {
    if (isEditMode && existingPayment) {
      setForm({
        date: existingPayment.payment_date
          ? toLocalISODate(existingPayment.payment_date)
          : getTodayISODate(),

        type: existingPayment.type || "Payment",

        amount:
          existingPayment.amount !== undefined &&
          existingPayment.amount !== null
            ? String(existingPayment.amount)
            : "",

        note: existingPayment.note || "",
      });
    }
  }, [isEditMode, existingPayment]);

  // ==========================================
  // HANDLE INPUT
  // ==========================================
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // ==========================================
  // SAVE PAYMENT
  // ==========================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    // Farmer validation
    if (!farmer) {
      setError("Farmer not found.");
      return;
    }

    // Date validation
    if (!form.date) {
      setError("Please select a date.");
      return;
    }

    // Amount validation
    const amount = Number(form.amount);

    if (!form.amount || Number.isNaN(amount)) {
      setError("Please enter a valid amount.");
      return;
    }

    if (amount <= 0) {
      setError("Amount must be greater than ₹0.");
      return;
    }

    // ==========================================
    // API DATA
    // ==========================================
    const paymentData = {
      farmerId: Number(farmerId),
      date: form.date,
      type: form.type,
      amount: amount,
      note: form.note.trim(),
    };

    try {
      setSaving(true);

      if (isEditMode) {
        await onUpdatePayment(
          Number(paymentId),
          paymentData
        );
      } else {
        await onAddPayment(paymentData);
      }

      // Go back to farmer details
      navigate(`/farmer/${farmerId}`);
    } catch (err) {
      console.error("Payment save error:", err);

      setError(
        err.message ||
          "Unable to save payment. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // FARMER NOT FOUND
  // ==========================================
  if (!farmer) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 text-center w-full max-w-md">
          <div className="text-4xl mb-3">👤</div>

          <h2 className="text-lg font-bold text-slate-800">
            Farmer Not Found
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            The selected farmer could not be found.
          </p>

          <button
            onClick={() => navigate("/farmers")}
            className="mt-5 w-full bg-blue-600 text-white py-3 rounded-xl font-semibold"
          >
            Back to Farmers
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // EDIT PAYMENT NOT FOUND
  // ==========================================
  if (isEditMode && !existingPayment) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 text-center w-full max-w-md">
          <div className="text-4xl mb-3">💰</div>

          <h2 className="text-lg font-bold text-slate-800">
            Payment Not Found
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            This payment may have already been deleted.
          </p>

          <button
            onClick={() =>
              navigate(`/farmer/${farmerId}`)
            }
            className="mt-5 w-full bg-blue-600 text-white py-3 rounded-xl font-semibold"
          >
            Back to Farmer
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // UI
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50">

      {/* HEADER */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">

          <div className="flex items-center gap-3">

            <button
              onClick={() =>
                navigate(`/farmer/${farmerId}`)
              }
              className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl"
            >
              ←
            </button>

            <div className="flex-1">

              <h1 className="text-xl font-bold text-slate-800">
                {isEditMode
                  ? "Edit Payment"
                  : "Add Payment"}
              </h1>

              <p className="text-sm text-slate-500">
                {farmer.name}
              </p>

            </div>

          </div>

        </div>
      </div>

      {/* MAIN */}
      <main className="max-w-2xl mx-auto px-4 py-5">

        {/* FARMER CARD */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-5">

          <div className="flex items-center gap-3">

            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-2xl">
              👤
            </div>

            <div>
              <h2 className="font-bold text-slate-800">
                {farmer.name}
              </h2>

              <p className="text-sm text-slate-500">
                {farmer.mobile}
              </p>

              {farmer.village && (
                <p className="text-xs text-slate-400 mt-1">
                  {farmer.village}
                </p>
              )}
            </div>

          </div>

        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit}>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">

            {/* DATE */}
            <div className="mb-5">

              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Date
              </label>

              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* TYPE */}
            <div className="mb-5">

              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Transaction Type
              </label>

              <div className="grid grid-cols-2 gap-3">

                <button
                  type="button"
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      type: "Payment",
                    }))
                  }
                  className={`py-3 rounded-xl border font-semibold transition ${
                    form.type === "Payment"
                      ? "bg-green-600 text-white border-green-600"
                      : "bg-white text-slate-700 border-slate-300"
                  }`}
                >
                  💵 Payment
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      type: "Advance",
                    }))
                  }
                  className={`py-3 rounded-xl border font-semibold transition ${
                    form.type === "Advance"
                      ? "bg-orange-500 text-white border-orange-500"
                      : "bg-white text-slate-700 border-slate-300"
                  }`}
                >
                  💰 Advance
                </button>

              </div>

            </div>

            {/* AMOUNT */}
            <div className="mb-5">

              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Amount
              </label>

              <div className="relative">

                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                  ₹
                </span>

                <input
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  placeholder="Enter amount"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className="w-full border border-slate-300 rounded-xl pl-9 pr-4 py-3 text-lg font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                />

              </div>

            </div>

            {/* NOTE */}
            <div className="mb-5">

              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Note
                <span className="font-normal text-slate-400">
                  {" "}
                  (Optional)
                </span>
              </label>

              <textarea
                name="note"
                value={form.note}
                onChange={handleChange}
                placeholder="Example: Cash payment"
                rows="3"
                className="w-full border border-slate-300 rounded-xl px-4 py-3 outline-none resize-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* ERROR */}
            {error && (
              <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                {error}
              </div>
            )}

            {/* SAVE BUTTON */}
            <button
              type="submit"
              disabled={saving}
              className={`w-full py-4 rounded-xl text-white font-bold text-lg transition ${
                saving
                  ? "bg-slate-400 cursor-not-allowed"
                  : form.type === "Advance"
                  ? "bg-orange-500 hover:bg-orange-600"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {saving
                ? "Saving..."
                : isEditMode
                ? "Update Transaction"
                : form.type === "Advance"
                ? "Save Advance"
                : "Save Payment"}
            </button>

          </div>

        </form>

      </main>
    </div>
  );
}

export default Payment;