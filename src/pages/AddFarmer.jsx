import { useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

function AddFarmer({ onAddFarmer }) {
  const navigate = useNavigate();

  const [formData, setFormData] =
    useState({
      name: "",
      farmerNumber: "",
      mobile: "",
      village: "",
      preferredMessageMethod: "WhatsApp",
    });

  const [error, setError] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        name === "mobile"
          ? value.replace(/\D/g, "").slice(0, 10)
          : name === "farmerNumber"
          ? value.replace(/\D/g, "").slice(0, 30)
          : value,
    }));

    setError("");
  };

  const handleSubmit = async (
    event
  ) => {
    event.preventDefault();

    setError("");

    const name =
      formData.name.trim();

    const mobile =
      formData.mobile.trim();

    const farmerNumber = formData.farmerNumber.trim();

    const village =
      formData.village.trim();

    if (!name) {
      setError(
        "Please enter farmer name."
      );
      return;
    }

    if (!/^\d{1,30}$/.test(farmerNumber)) {
      setError("Please enter a unique numeric farmer number.");
      return;
    }

    if (!/^\d{10}$/.test(mobile)) {
      setError(
        "Please enter a valid 10-digit mobile number."
      );
      return;
    }

    setSaving(true);

    try {
      await onAddFarmer({
        name,
        farmerNumber,
        mobile,
        village,
        preferredMessageMethod: formData.preferredMessageMethod,
      });

      navigate("/farmers");
    } catch (error) {
      console.error(
        "Add farmer error:",
        error
      );

      setError(
        error.message ||
          "Unable to add farmer. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              👨‍🌾 Add Farmer
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Register a new farmer
            </p>
          </div>

          <Link
            to="/farmers"
            className="text-sm font-semibold text-slate-600 whitespace-nowrap"
          >
            ← Farmers
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white border rounded-2xl p-5 sm:p-6"
        >
          {error && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Name */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Farmer Name *
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Example: Ramesh Jadhav"
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-base outline-none focus:ring-2 focus:ring-slate-300"
              autoFocus
              disabled={saving}
            />
          </div>

          {/* Farmer Number */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Unique Farmer Number *
            </label>
            <input
              type="text"
              name="farmerNumber"
              value={formData.farmerNumber}
              onChange={handleChange}
              placeholder="Example: 101"
              inputMode="numeric"
              maxLength={30}
              required
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-base outline-none focus:ring-2 focus:ring-slate-300"
              disabled={saving}
            />
            <p className="text-xs text-slate-400 mt-2">
              This number must be unique within your dairy. Use it to find the farmer quickly during milk collection.
            </p>
          </div>

          {/* Mobile */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Mobile Number *
            </label>

            <input
              type="tel"
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              inputMode="numeric"
              maxLength={10}
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-base outline-none focus:ring-2 focus:ring-slate-300"
              disabled={saving}
            />

            <p className="text-xs text-slate-400 mt-2">
              This number will be used for farmer
              communication later.
            </p>
          </div>

          {/* Village */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Village
            </label>

            <input
              type="text"
              name="village"
              value={formData.village}
              onChange={handleChange}
              placeholder="Example: Belapur"
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-base outline-none focus:ring-2 focus:ring-slate-300"
              disabled={saving}
            />
          </div>

          {/* Preferred receipt method */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Preferred receipt method
            </label>
            <select
              name="preferredMessageMethod"
              value={formData.preferredMessageMethod}
              onChange={handleChange}
              disabled={saving}
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-base bg-white outline-none focus:ring-2 focus:ring-slate-300"
            >
              <option value="WhatsApp">WhatsApp</option>
              <option value="SMS">SMS</option>
              <option value="None">Do not send receipt</option>
            </select>
            <p className="text-xs text-slate-400 mt-2">
              You can choose a different method after saving each milk collection.
            </p>
          </div>

          {/* Save */}
          <button
            type="submit"
            disabled={saving}
            className={`w-full text-white py-4 rounded-xl font-bold text-lg transition ${
              saving
                ? "bg-slate-400 cursor-not-allowed"
                : "bg-slate-900 hover:bg-slate-800"
            }`}
          >
            {saving
              ? "⏳ Saving..."
              : "✅ Save Farmer"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default AddFarmer;