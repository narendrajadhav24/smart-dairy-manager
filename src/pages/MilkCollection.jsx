import { toLocalISODate } from "../utils/dateUtils";
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

// ==========================================
// GET TODAY AS YYYY-MM-DD
// ==========================================
function getTodayDatabaseDate() {
  const today = new Date();

  const year = today.getFullYear();

  const month = String(
    today.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    today.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==========================================
// DISPLAY DATE
// ==========================================
function getTodayDisplayDate() {
  return new Date().toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

// ==========================================
// NORMALIZE DATABASE DATE
// Handles:
// 2026-10-08
// 2026-10-08T18:30:00.000Z
// ==========================================
const normalizeDate = toLocalISODate;

// ==========================================
// GET COLLECTION DATE
// ==========================================
function getCollectionDate(collection) {
  return normalizeDate(
    collection.collection_date ||
      collection.date
  );
}

function MilkCollection({
  farmers = [],
  collections = [],
  onAddCollection,
  onUpdateCollection,
  owner = null,
}) {
  const navigate = useNavigate();

  const {
    farmerId,
    collectionId,
  } = useParams();

  const selectedFarmerId = farmerId;

  // ==========================================
  // FIND FARMER
  // ==========================================
  const farmer = farmers.find(
    (item) =>
      String(item.id) ===
      String(selectedFarmerId)
  );

  // ==========================================
  // EDITING COLLECTION
  // ==========================================
  const editingCollection = collections.find(
    (item) =>
      String(item.id) ===
      String(collectionId)
  );

  const isEditMode = Boolean(
    collectionId
  );

  // ==========================================
  // DATES
  // ==========================================
  const today = getTodayDisplayDate();

  const databaseToday =
    getTodayDatabaseDate();

  // ==========================================
  // TODAY'S COLLECTIONS
  // ==========================================
  const todayCollections = useMemo(() => {
    return collections.filter(
      (collection) =>
        Number(
          collection.farmer_id
        ) === Number(selectedFarmerId) &&
        getCollectionDate(collection) ===
          databaseToday
    );
  }, [
    collections,
    selectedFarmerId,
    databaseToday,
  ]);

  // ==========================================
  // MORNING
  // ==========================================
  const morningCollection =
    todayCollections.find(
      (collection) =>
        collection.session === "Morning"
    );

  // ==========================================
  // EVENING
  // ==========================================
  const eveningCollection =
    todayCollections.find(
      (collection) =>
        collection.session === "Evening"
    );

  // ==========================================
  // PREVIOUS COLLECTION
  // ==========================================
  const latestCollection = useMemo(() => {
    const farmerCollections =
      collections.filter(
        (collection) =>
          Number(
            collection.farmer_id
          ) === Number(selectedFarmerId) &&
          String(collection.id) !==
            String(collectionId)
      );

    return farmerCollections
      .slice()
      .sort(
        (a, b) =>
          Number(b.id) -
          Number(a.id)
      )[0];
  }, [
    collections,
    selectedFarmerId,
    collectionId,
  ]);

  // ==========================================
  // DEFAULT SESSION
  // ==========================================
  const getDefaultSession = () => {
    if (
      morningCollection &&
      !eveningCollection
    ) {
      return "Evening";
    }

    if (!morningCollection) {
      return "Morning";
    }

    return "Evening";
  };

  // ==========================================
  // FORM STATE
  // ==========================================
  const [session, setSession] =
    useState("Morning");

  const [quantity, setQuantity] =
    useState("");

  const [fat, setFat] =
    useState("");

  const [snf, setSnf] =
    useState("");

  const [degree, setDegree] =
    useState("");

  const [rate, setRate] =
    useState("");

  const [error, setError] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [savedAmount, setSavedAmount] =
    useState(0);

  // Keep the exact record returned by PostgreSQL. Receipt text must use
  // the saved record, not the editable form state.
  const [savedCollection, setSavedCollection] = useState(null);

  const [messageMethod, setMessageMethod] = useState(
    farmer?.preferred_message_method || "WhatsApp"
  );

  // ==========================================
  // LOAD FORM
  // ==========================================
  useEffect(() => {
    if (
      isEditMode &&
      editingCollection
    ) {
      setSession(
        editingCollection.session ||
          "Morning"
      );

      setQuantity(
        String(
          editingCollection.quantity ??
            ""
        )
      );

      setFat(
        String(
          editingCollection.fat ?? ""
        )
      );

      setSnf(
        String(
          editingCollection.snf ?? ""
        )
      );

      setDegree(String(editingCollection.degree ?? ""));

      setRate(
        String(
          editingCollection.rate ?? ""
        )
      );

      return;
    }

    if (!isEditMode) {
      setSession(
        getDefaultSession()
      );

      if (latestCollection) {
        setFat(
          String(
            latestCollection.fat ?? ""
          )
        );

        setSnf(
          String(
            latestCollection.snf ?? ""
          )
        );

        setDegree(String(latestCollection.degree ?? ""));

        setRate(
          String(
            latestCollection.rate ?? ""
          )
        );
      }
    }
  }, [
    isEditMode,
    editingCollection,
    latestCollection,
    morningCollection,
    eveningCollection,
  ]);

  // ==========================================
  // INVALID FARMER
  // ==========================================
  if (!farmer) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">

        <div className="bg-white border rounded-2xl p-8 text-center max-w-md w-full">

          <div className="text-5xl mb-4">
            👨‍🌾
          </div>

          <h1 className="text-xl font-bold text-slate-800">
            Farmer Not Found
          </h1>

          <Link
            to="/milk"
            className="inline-block mt-5 bg-slate-900 text-white px-5 py-3 rounded-xl font-semibold"
          >
            Select Farmer
          </Link>

        </div>

      </div>
    );
  }

  // ==========================================
  // INVALID COLLECTION
  // ==========================================
  if (
    isEditMode &&
    !editingCollection
  ) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">

        <div className="bg-white border rounded-2xl p-8 text-center max-w-md w-full">

          <div className="text-5xl mb-4">
            🥛
          </div>

          <h1 className="text-xl font-bold text-slate-800">
            Collection Not Found
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            This milk collection could not be found.
          </p>

          <Link
            to={`/farmer/${farmer.id}`}
            className="inline-block mt-5 bg-slate-900 text-white px-5 py-3 rounded-xl font-semibold"
          >
            Back to Farmer
          </Link>

        </div>

      </div>
    );
  }

  // ==========================================
  // AMOUNT
  // ==========================================
  const amount =
    Number(quantity || 0) *
    Number(rate || 0);

  // ==========================================
  // SAVE / UPDATE
  // ==========================================
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    const numericQuantity =
      Number(quantity);

    const numericFat =
      Number(fat);

    const numericSnf =
      snf.trim() === "" ? null : Number(snf);

    const numericDegree = Number(degree);

    const numericRate =
      Number(rate);

    // ========================================
    // VALIDATION
    // ========================================
    if (
      !numericQuantity ||
      numericQuantity <= 0
    ) {
      setError(
        "Please enter a valid milk quantity."
      );
      return;
    }

    if (
      !numericFat ||
      numericFat <= 0
    ) {
      setError(
        "Please enter a valid FAT."
      );
      return;
    }

    if (numericSnf !== null && (!Number.isFinite(numericSnf) || numericSnf <= 0)) {
      setError("Please enter a valid SNF or leave it blank.");
      return;
    }

    if (!Number.isFinite(numericDegree) || numericDegree <= 0) {
      setError("Please enter a valid Degree. Degree is required.");
      return;
    }

    if (
      !numericRate ||
      numericRate <= 0
    ) {
      setError(
        "Please enter a valid rate."
      );
      return;
    }

    // ========================================
    // DUPLICATE PROTECTION
    // ========================================
    const duplicate =
      collections.find(
        (collection) =>
          Number(
            collection.farmer_id
          ) ===
            Number(selectedFarmerId) &&
          getCollectionDate(
            collection
          ) === databaseToday &&
          collection.session ===
            session &&
          String(collection.id) !==
            String(collectionId)
      );

    if (duplicate) {
      setError(
        `Today's ${session} collection already exists. Please edit the existing collection.`
      );
      return;
    }

    // ========================================
    // API DATA
    // IMPORTANT:
    // Backend expects "date"
    // ========================================
    const collectionData = {
      farmerId: Number(
        selectedFarmerId
      ),

      date: isEditMode
        ? getCollectionDate(
            editingCollection
          )
        : databaseToday,

      session,

      quantity:
        numericQuantity,

      fat:
        numericFat,

      snf:
        numericSnf,

      degree: numericDegree,

      rate:
        numericRate,
    };

    try {
      setSaving(true);

      let result;

      // ======================================
      // UPDATE
      // ======================================
      if (isEditMode) {
        result =
          await onUpdateCollection(
            Number(collectionId),
            collectionData
          );
      }

      // ======================================
      // ADD
      // ======================================
      else {
        result =
          await onAddCollection(
            collectionData
          );
      }

      const finalAmount =
        Number(
          result?.amount ??
            numericQuantity *
              numericRate
        );

      setSavedAmount(finalAmount);
      setSavedCollection(result || null);
      setSaved(true);

    } catch (error) {
      console.error(
        "Milk collection error:",
        error
      );

      setError(
        error.message ||
          "Unable to save milk collection."
      );

    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // EDIT EXISTING
  // ==========================================
  const handleEditExisting = (
    collection
  ) => {
    navigate(
      `/milk/${farmer.id}/edit/${collection.id}`
    );
  };

  const sendReceipt = () => {
    if (!farmer?.mobile || messageMethod === "None") return;

    // The server response is the source of truth for what was saved.
    const receipt = savedCollection || editingCollection || {};
    const digits = String(farmer.mobile).replace(/\D/g, "");
    const whatsappNumber = digits.length === 10 ? `91${digits}` : digits;
    const receiptDate = getCollectionDate(receipt) || databaseToday;
    const receiptSession = receipt.session || session;
    const receiptQuantity = receipt.quantity ?? quantity;
    const receiptRate = receipt.rate ?? rate;
    const receiptAmount = Number(receipt.amount ?? savedAmount);
    const receiptFat = receipt.fat ?? fat;
    const receiptSnf = receipt.snf ?? (snf.trim() === "" ? null : snf);
    const receiptDegree = receipt.degree ?? degree;
    const dairyName = owner?.dairy_name || receipt.dairy_name || "Dairy";
    const message = [
      dairyName.toUpperCase(),
      "Milk Collection Receipt",
      `Farmer: ${farmer.name}`,
      `Farmer No: ${farmer.farmer_number ?? farmer.farmerNumber ?? "—"}`,
      `Date: ${receiptDate}`,
      `Session: ${receiptSession}`,
      `Quantity: ${Number(receiptQuantity).toFixed(2)} litres`,
      `Fat: ${receiptFat === "" || receiptFat == null ? "Not Entered" : `${Number(receiptFat).toFixed(2)}%`}`,
      `SNF: ${receiptSnf === "" || receiptSnf == null ? "Not Entered" : `${Number(receiptSnf).toFixed(2)}%`}`,
      `Degree: ${receiptDegree === "" || receiptDegree == null ? "Not Entered" : `${Number(receiptDegree).toFixed(2)}°`}`,
      `Rate: ₹${Number(receiptRate).toFixed(2)}/litre`,
      `Amount: ₹${receiptAmount.toFixed(2)}`,
      "Thank you!",
    ].join("\n");
    const encoded = encodeURIComponent(message);

    if (messageMethod === "WhatsApp") {
      window.open(`https://wa.me/${whatsappNumber}?text=${encoded}`, "_blank", "noopener,noreferrer");
    } else if (messageMethod === "SMS") {
      window.location.href = `sms:${digits}?body=${encoded}`;
    }
  };

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================
  if (saved) {
    return (
      <div className="min-h-screen bg-slate-50">

        <header className="bg-white border-b">

          <div className="max-w-2xl mx-auto px-4 py-4">

            <p className="text-sm text-slate-500">
              Milk Collection
            </p>

            <h1 className="text-xl font-bold text-slate-800 mt-1">
              {farmer.name}
            </h1>
            <p className="text-sm text-indigo-700 font-semibold mt-1">Farmer No: {farmer.farmer_number ?? farmer.farmerNumber ?? "—"}</p>

          </div>

        </header>

        <main className="max-w-2xl mx-auto px-4 py-8">

          <div className="bg-white border rounded-3xl p-7 text-center">

            <div className="w-20 h-20 mx-auto rounded-full bg-green-100 flex items-center justify-center text-4xl text-green-700">
              ✓
            </div>

            <h2 className="text-2xl font-bold text-slate-800 mt-5">
              {isEditMode
                ? "Collection Updated"
                : "Milk Saved Successfully"}
            </h2>

            <p className="text-slate-500 mt-2">
              {farmer.name} •{" "}
              {savedCollection?.session || session}
            </p>

            <div className="mt-6 bg-slate-50 rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Milk
              </p>

              <p className="text-3xl font-bold text-slate-800 mt-1">
                {savedCollection?.quantity ?? quantity} L
              </p>

              <div className="grid grid-cols-3 gap-2 mt-4 text-sm">
                <div className="rounded-lg bg-white p-2 border"><p className="text-slate-500">Fat</p><p className="font-bold">{savedCollection?.fat ?? fat}%</p></div>
                <div className="rounded-lg bg-white p-2 border"><p className="text-slate-500">SNF</p><p className="font-bold">{savedCollection?.snf ?? (snf || "—")}</p></div>
                <div className="rounded-lg bg-white p-2 border"><p className="text-slate-500">Degree</p><p className="font-bold">{savedCollection?.degree ?? degree}°</p></div>
              </div>
              <p className="text-lg font-bold text-green-700 mt-2">
                ₹
                {savedAmount.toFixed(2)}
              </p>

            </div>

            {!isEditMode && (
              <div className="mt-5 text-left">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Send receipt to farmer
                </label>
                <select
                  value={messageMethod}
                  onChange={(event) => setMessageMethod(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3"
                >
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="SMS">SMS</option>
                  <option value="None">Do not send receipt</option>
                </select>
                {messageMethod !== "None" && (
                  <button
                    type="button"
                    onClick={sendReceipt}
                    className="w-full mt-3 bg-green-700 hover:bg-green-800 text-white rounded-xl py-4 font-bold"
                  >
                    {messageMethod === "WhatsApp" ? "Open WhatsApp receipt" : "Open SMS receipt"}
                  </button>
                )}
                <p className="text-xs text-slate-500 mt-2">
                  The message opens with the receipt filled in. The owner must tap Send; this app cannot confirm delivery.
                </p>
              </div>
            )}

            <div className="grid gap-3 mt-6">

              {!isEditMode && (
                <button
                  type="button"
                  onClick={() =>
                    navigate("/milk")
                  }
                  className="w-full bg-slate-900 text-white rounded-xl py-4 font-bold"
                >
                  ➡️ Next Farmer
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/farmer/${farmer.id}`
                  )
                }
                className="w-full bg-white border border-slate-300 text-slate-800 rounded-xl py-4 font-bold"
              >
                👨‍🌾 View Farmer
              </button>

              <button
                type="button"
                onClick={() =>
                  setSaved(false)
                }
                className="w-full text-slate-500 py-3 font-semibold"
              >
                ← Continue
              </button>

            </div>

          </div>

        </main>

      </div>
    );
  }

  // ==========================================
  // MAIN FORM
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50">

      <header className="bg-white border-b">

        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between gap-4">

          <div>

            <p className="text-sm text-slate-500">
              {isEditMode
                ? "Edit Collection"
                : "Milk Collection"}
            </p>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">
              {farmer.name}
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              📱 {farmer.mobile}
            </p>

          </div>

          <Link
            to={`/farmer/${farmer.id}`}
            className="text-sm font-semibold text-slate-600 whitespace-nowrap"
          >
            ← Back
          </Link>

        </div>

      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">

        {/* ==================================
            TODAY STATUS
        ================================== */}
        <section className="bg-white border rounded-2xl p-5 mb-5">

          <div className="flex items-center justify-between gap-3 mb-4">

            <div>

              <h2 className="font-bold text-slate-800">
                Today's Collection
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                {today}
              </p>

            </div>

            <span className="text-xs bg-slate-100 px-3 py-2 rounded-full text-slate-600">
              Max 2 entries
            </span>

          </div>

          <div className="grid grid-cols-2 gap-3">

            {/* MORNING */}
            <div
              className={`rounded-xl border p-4 ${
                morningCollection
                  ? "bg-green-50 border-green-200"
                  : "bg-slate-50 border-slate-200"
              }`}
            >

              <p className="text-xs text-slate-500">
                🌅 Morning
              </p>

              {morningCollection ? (
                <>
                  <p className="font-bold text-green-700 mt-1">
                    ✓{" "}
                    {Number(
                      morningCollection.quantity
                    ).toFixed(2)}{" "}
                    L
                  </p>

                  <p className="text-xs text-slate-500">
                    ₹
                    {Number(
                      morningCollection.amount
                    ).toFixed(2)}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      handleEditExisting(
                        morningCollection
                      )
                    }
                    className="mt-3 text-xs font-bold text-slate-700 underline"
                  >
                    ✏️ Edit
                  </button>
                </>
              ) : (
                <p className="font-semibold text-slate-500 mt-2">
                  Not recorded
                </p>
              )}

            </div>

            {/* EVENING */}
            <div
              className={`rounded-xl border p-4 ${
                eveningCollection
                  ? "bg-green-50 border-green-200"
                  : "bg-slate-50 border-slate-200"
              }`}
            >

              <p className="text-xs text-slate-500">
                🌆 Evening
              </p>

              {eveningCollection ? (
                <>
                  <p className="font-bold text-green-700 mt-1">
                    ✓{" "}
                    {Number(
                      eveningCollection.quantity
                    ).toFixed(2)}{" "}
                    L
                  </p>

                  <p className="text-xs text-slate-500">
                    ₹
                    {Number(
                      eveningCollection.amount
                    ).toFixed(2)}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      handleEditExisting(
                        eveningCollection
                      )
                    }
                    className="mt-3 text-xs font-bold text-slate-700 underline"
                  >
                    ✏️ Edit
                  </button>
                </>
              ) : (
                <p className="font-semibold text-slate-500 mt-2">
                  Not recorded
                </p>
              )}

            </div>

          </div>

        </section>

        {/* ==================================
            FORM
        ================================== */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border rounded-2xl p-5"
        >

          <h2 className="text-lg font-bold text-slate-800 mb-1">
            {isEditMode
              ? "Edit Milk Entry"
              : "Enter Milk Details"}
          </h2>

          {!isEditMode &&
            latestCollection && (
              <p className="text-xs text-blue-600 mb-5">
                Previous FAT, SNF and Rate
                have been filled automatically.
              </p>
            )}

          {/* SESSION */}
          <div className="mb-5">

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Session
            </label>

            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() =>
                  setSession("Morning")
                }
                className={`rounded-xl border py-4 font-bold ${
                  session === "Morning"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                🌅 Morning
              </button>

              <button
                type="button"
                onClick={() =>
                  setSession("Evening")
                }
                className={`rounded-xl border py-4 font-bold ${
                  session === "Evening"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                🌆 Evening
              </button>

            </div>

          </div>

          {/* QUANTITY */}
          <div className="mb-4">

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Milk Quantity (Litres)
            </label>

            <input
              type="number"
              step="0.01"
              min="0"
              value={quantity}
              onChange={(e) =>
                setQuantity(
                  e.target.value
                )
              }
              placeholder="Example: 8.5"
              inputMode="decimal"
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-lg outline-none focus:ring-2 focus:ring-slate-300"
              autoFocus
              disabled={saving}
            />

          </div>

          {/* FAT / SNF */}
          <div className="grid grid-cols-2 gap-3 mb-4">

            <div>

              <label className="block text-sm font-semibold text-slate-700 mb-2">
                FAT
              </label>

              <input
                type="number"
                step="0.1"
                min="0"
                value={fat}
                onChange={(e) =>
                  setFat(
                    e.target.value
                  )
                }
                placeholder="4.2"
                inputMode="decimal"
                className="w-full border border-slate-300 rounded-xl px-4 py-4 text-lg outline-none focus:ring-2 focus:ring-slate-300"
                disabled={saving}
              />

            </div>

            <div>

              <label className="block text-sm font-semibold text-slate-700 mb-2">
                SNF
              </label>

              <input
                type="number"
                step="0.1"
                min="0"
                value={snf}
                onChange={(e) =>
                  setSnf(
                    e.target.value
                  )
                }
                placeholder="Optional"
                inputMode="decimal"
                className="w-full border border-slate-300 rounded-xl px-4 py-4 text-lg outline-none focus:ring-2 focus:ring-slate-300"
                disabled={saving}
              />
              <p className="text-xs text-slate-400 mt-2">Optional</p>

            </div>

          </div>

          {/* DEGREE */}
          <div className="mb-5">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Degree *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="Example: 28"
              inputMode="decimal"
              required
              className="w-full border border-slate-300 rounded-xl px-4 py-4 text-lg outline-none focus:ring-2 focus:ring-slate-300"
              disabled={saving}
            />
            <p className="text-xs text-slate-400 mt-2">Required for every milk collection.</p>
          </div>

          {/* RATE */}
          <div className="mb-5">

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Rate per Litre
            </label>

            <div className="relative">

              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                ₹
              </span>

              <input
                type="number"
                step="0.01"
                min="0"
                value={rate}
                onChange={(e) =>
                  setRate(
                    e.target.value
                  )
                }
                placeholder="42"
                inputMode="decimal"
                className="w-full border border-slate-300 rounded-xl pl-9 pr-4 py-4 text-lg outline-none focus:ring-2 focus:ring-slate-300"
                disabled={saving}
              />

            </div>

          </div>

          {/* AMOUNT */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 mb-5">

            <p className="text-sm text-slate-300">
              Total Amount
            </p>

            <p className="text-3xl font-bold mt-1">
              ₹{amount.toFixed(2)}
            </p>

            <p className="text-xs text-slate-400 mt-2">
              {quantity || 0} L × ₹
              {rate || 0}
            </p>

          </div>

          {/* ERROR */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-5 text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* SAVE */}
          <button
            type="submit"
            disabled={saving}
            className={`w-full text-white rounded-xl py-4 font-bold text-base ${
              saving
                ? "bg-slate-400 cursor-not-allowed"
                : "bg-slate-900 hover:bg-slate-800"
            }`}
          >
            {saving
              ? "⏳ Saving to database..."
              : isEditMode
              ? "✓ Update Collection"
              : "✓ Save Milk Collection"}
          </button>

        </form>

      </main>
    </div>
  );
}

export default MilkCollection;