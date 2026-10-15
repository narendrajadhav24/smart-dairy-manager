import { toLocalISODate, formatISODate } from "../utils/dateUtils";
import { Link, useParams } from "react-router-dom";

function FarmerDetails({
  farmers = [],
  collections = [],
  payments = [],
  onDeleteCollection,
  onDeletePayment,
}) {
  const { id } = useParams();

  // ==========================================
  // FIND FARMER
  // ==========================================
  const farmer = farmers.find(
    (item) =>
      String(item.id) === String(id)
  );

  // ==========================================
  // FARMER NOT FOUND
  // ==========================================
  if (!farmer) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white border rounded-2xl shadow-sm p-8 text-center max-w-md w-full">

          <div className="text-5xl mb-4">
            👨‍🌾
          </div>

          <h2 className="text-xl font-bold text-slate-800">
            Farmer Not Found
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            The farmer you are looking for does not exist.
          </p>

          <Link
            to="/farmers"
            className="inline-block mt-6 bg-slate-900 text-white px-5 py-3 rounded-xl font-semibold"
          >
            ← Back to Farmers
          </Link>

        </div>
      </div>
    );
  }

  // ==========================================
  // FARMER MILK COLLECTIONS
  // ==========================================
  const farmerCollections = collections.filter(
    (item) =>
      Number(item.farmer_id) === Number(farmer.id)
  );

  // ==========================================
  // FARMER PAYMENTS
  // ==========================================
  const farmerPayments = payments.filter(
    (item) =>
      Number(item.farmer_id) === Number(farmer.id)
  );

  // ==========================================
  // TOTAL MILK AMOUNT
  // ==========================================
  const totalMilkAmount =
    farmerCollections.reduce(
      (total, item) =>
        total + Number(item.amount || 0),
      0
    );

  // ==========================================
  // TOTAL PAYMENTS
  // ==========================================
  const totalPayments =
    farmerPayments.reduce(
      (total, item) =>
        total + Number(item.amount || 0),
      0
    );

  // ==========================================
  // TOTAL MILK QUANTITY
  // ==========================================
  const totalMilkQuantity =
    farmerCollections.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );

  // ==========================================
  // CURRENT BALANCE
  // ==========================================
  const balance =
    totalMilkAmount - totalPayments;

  // ==========================================
  // DATE HELPER
  // ==========================================
  const formatDate = formatISODate;
  const getLocalDate = toLocalISODate;

  // ==========================================
  // TODAY
  // ==========================================
  const now = new Date();

  const todayString = getLocalDate(now);

  // ==========================================
  // TODAY'S COLLECTIONS
  // ==========================================
  const todayCollections =
    farmerCollections.filter((item) => {
      const collectionDate =
        item.collection_date || item.date;

      return (
        getLocalDate(collectionDate) ===
        todayString
      );
    });

  // ==========================================
  // MORNING
  // ==========================================
  const morningCollection =
    todayCollections.find(
      (item) =>
        item.session === "Morning"
    );

  // ==========================================
  // EVENING
  // ==========================================
  const eveningCollection =
    todayCollections.find(
      (item) =>
        item.session === "Evening"
    );

  // ==========================================
  // TODAY TOTALS
  // ==========================================
  const todayQuantity =
    todayCollections.reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );

  const todayAmount =
    todayCollections.reduce(
      (total, item) =>
        total + Number(item.amount || 0),
      0
    );

  // ==========================================
  // UNIFIED TRANSACTIONS
  // ==========================================
  const transactions = [
    // --------------------------
    // MILK
    // --------------------------
    ...farmerCollections.map(
      (collection) => ({
        id: `milk-${collection.id}`,

        originalId: collection.id,

        date:
          collection.collection_date ||
          collection.date,

        type: "Milk",

        title:
          collection.session ===
          "Morning"
            ? "🌅 Morning Milk"
            : "🌙 Evening Milk",

        quantity:
          Number(collection.quantity || 0),

        amount:
          Number(collection.amount || 0),

        data: collection,
      })
    ),

    // --------------------------
    // PAYMENTS
    // --------------------------
    ...farmerPayments.map(
      (payment) => ({
        id: `payment-${payment.id}`,

        originalId: payment.id,

        date:
          payment.payment_date ||
          payment.date,

        type: payment.type,

        title:
          payment.type ===
          "Advance"
            ? "➕ Advance"
            : "💰 Payment",

        amount:
          Number(payment.amount || 0),

        note: payment.note || "",

        data: payment,
      })
    ),
  ];

  // ==========================================
  // SORT LATEST FIRST
  // ==========================================
  transactions.sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();

    return dateB - dateA;
  });

  // ==========================================
  // DELETE MILK
  // ==========================================
  const handleDeleteCollection = (
    collection
  ) => {
    const confirmed = window.confirm(
      `Delete ${collection.session} collection of ${Number(
        collection.quantity
      ).toFixed(2)} L for ₹${Number(
        collection.amount
      ).toFixed(2)}?`
    );

    if (!confirmed) return;

    onDeleteCollection(
      collection.id
    );
  };

  // ==========================================
  // DELETE PAYMENT
  // ==========================================
  const handleDeletePayment = (
    payment
  ) => {
    const confirmed = window.confirm(
      `Delete ${payment.type} of ₹${Number(
        payment.amount
      ).toFixed(2)}?`
    );

    if (!confirmed) return;

    onDeletePayment(
      payment.id
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* =====================================
          HEADER
      ===================================== */}
      <header className="bg-white border-b border-slate-200">

        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              👨‍🌾 Farmer Details
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Farmer account and transactions
            </p>
          </div>

          <Link
            to="/farmers"
            className="text-sm font-medium text-slate-600 whitespace-nowrap"
          >
            ← Farmers
          </Link>

        </div>

      </header>

      {/* =====================================
          MAIN
      ===================================== */}
      <main className="max-w-6xl mx-auto px-4 py-6">

        {/* ===================================
            FARMER PROFILE
        =================================== */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">

            <div className="flex items-start gap-4">

              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-3xl">
                👨‍🌾
              </div>

              <div>

                <h2 className="text-2xl font-bold text-slate-800">
                  {farmer.name}
                </h2>

                <p className="text-sm text-indigo-700 font-semibold mt-1">
                  Farmer Number: {farmer.farmer_number ?? farmer.farmerNumber ?? "—"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Internal Record ID: F{String(farmer.id).padStart(3, "0")}
                </p>

                <div className="mt-3 space-y-1">

                  <p className="text-sm text-slate-600">
                    📱 {farmer.mobile}
                  </p>

                  <p className="text-sm text-slate-600">
                    📍{" "}
                    {farmer.village ||
                      "Village not added"}
                  </p>

                </div>

              </div>

            </div>

            {/* BALANCE */}
            <div className="bg-slate-50 rounded-2xl p-5 min-w-60">

              <p className="text-sm text-slate-500">
                Current Balance
              </p>

              <p
                className={`text-3xl font-bold mt-1 ${
                  balance >= 0
                    ? "text-green-700"
                    : "text-red-600"
                }`}
              >
                ₹
                {balance.toLocaleString(
                  "en-IN",
                  {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }
                )}
              </p>

              <p className="text-xs text-slate-400 mt-1">
                {balance >= 0
                  ? "Amount payable to farmer"
                  : "Farmer owes this amount"}
              </p>

            </div>

          </div>

        </section>

        {/* ===================================
            QUICK ACTIONS
        =================================== */}
        <section className="grid grid-cols-2 gap-3 mt-5">

          <Link
            to={`/milk/${farmer.id}`}
            className="bg-slate-900 text-white rounded-2xl p-4 text-center font-semibold hover:bg-slate-800"
          >
            <div className="text-2xl mb-1">
              🥛
            </div>

            Collect Milk
          </Link>

          <Link
            to={`/payment/${farmer.id}`}
            className="bg-white border border-slate-200 rounded-2xl p-4 text-center font-semibold hover:bg-slate-50"
          >
            <div className="text-2xl mb-1">
              💰
            </div>

            Payment
          </Link>

        </section>

        {/* ===================================
            ACCOUNT SUMMARY
        =================================== */}
        <section className="mt-6">

          <h2 className="text-lg font-bold text-slate-800 mb-3">
            Account Summary
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-sm text-slate-500">
                Total Milk
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                {totalMilkQuantity.toFixed(2)} L
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-sm text-slate-500">
                Milk Amount
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                ₹{totalMilkAmount.toFixed(2)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-sm text-slate-500">
                Payments
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                ₹{totalPayments.toFixed(2)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-sm text-slate-500">
                Balance
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                ₹{balance.toFixed(2)}
              </p>
            </div>

          </div>

        </section>

        {/* ===================================
            TODAY
        =================================== */}
        <section className="mt-6">

          <h2 className="text-lg font-bold text-slate-800 mb-3">
            Today's Collection
          </h2>

          <div className="grid grid-cols-2 gap-3 mb-4">

            <div className="bg-white border border-slate-200 rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Today's Milk
              </p>

              <p className="text-2xl font-bold mt-1">
                {todayQuantity.toFixed(2)} L
              </p>

            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Today's Amount
              </p>

              <p className="text-2xl font-bold mt-1">
                ₹{todayAmount.toFixed(2)}
              </p>

            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* MORNING */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    🌅 Morning
                  </p>

                  {morningCollection ? (
                    <p className="text-2xl font-bold mt-1">
                      {Number(
                        morningCollection.quantity
                      ).toFixed(2)}{" "}
                      L
                    </p>
                  ) : (
                    <p className="text-slate-400 mt-2">
                      Not collected
                    </p>
                  )}

                </div>

                {morningCollection && (
                  <p className="font-bold text-lg">
                    ₹
                    {Number(
                      morningCollection.amount
                    ).toFixed(2)}
                  </p>
                )}

              </div>

            </div>

            {/* EVENING */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    🌙 Evening
                  </p>

                  {eveningCollection ? (
                    <p className="text-2xl font-bold mt-1">
                      {Number(
                        eveningCollection.quantity
                      ).toFixed(2)}{" "}
                      L
                    </p>
                  ) : (
                    <p className="text-slate-400 mt-2">
                      Not collected
                    </p>
                  )}

                </div>

                {eveningCollection && (
                  <p className="font-bold text-lg">
                    ₹
                    {Number(
                      eveningCollection.amount
                    ).toFixed(2)}
                  </p>
                )}

              </div>

            </div>

          </div>

        </section>

        {/* ===================================
            TRANSACTION HISTORY
        =================================== */}
        <section className="mt-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">

          <div className="p-5 border-b border-slate-200">

            <h2 className="text-lg font-bold text-slate-800">
              📋 Transaction History
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Milk collections and payments in one place
            </p>

          </div>

          {transactions.length === 0 ? (

            <div className="p-10 text-center">

              <div className="text-5xl mb-3">
                📋
              </div>

              <p className="font-semibold text-slate-700">
                No transactions
              </p>

              <p className="text-sm text-slate-500 mt-1">
                Transactions will appear here.
              </p>

            </div>

          ) : (

            <div className="divide-y divide-slate-200">

              {transactions.map(
                (transaction) => {

                  const isMilk =
                    transaction.type ===
                    "Milk";

                  return (
                    <div
                      key={transaction.id}
                      className="p-5"
                    >

                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

                        {/* LEFT */}
                        <div>

                          <div className="flex flex-wrap items-center gap-2">

                            <p className="font-semibold text-slate-800">
                              {transaction.title}
                            </p>

                            <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
                              {formatDate(
                                transaction.date
                              )}
                            </span>

                          </div>

                          {isMilk ? (

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-x-6 gap-y-2 mt-4 text-sm">

                              <div>
                                <p className="text-slate-400">
                                  Quantity
                                </p>

                                <p className="font-medium">
                                  {Number(
                                    transaction.data
                                      .quantity || 0
                                  ).toFixed(2)}{" "}
                                  L
                                </p>
                              </div>

                              <div>
                                <p className="text-slate-400">
                                  Fat
                                </p>

                                <p className="font-medium">
                                  {transaction.data.fat}
                                </p>
                              </div>

                              <div>
                                <p className="text-slate-400">
                                  SNF
                                </p>

                                <p className="font-medium">
                                  {transaction.data.snf ?? "Not entered"}
                                </p>
                              </div>

                              <div>
                                <p className="text-slate-400">Degree</p>
                                <p className="font-medium">
                                  {transaction.data.degree == null ? "—" : `${transaction.data.degree}°`}
                                </p>
                              </div>

                              <div>
                                <p className="text-slate-400">
                                  Rate
                                </p>

                                <p className="font-medium">
                                  ₹
                                  {transaction.data.rate}
                                  /L
                                </p>
                              </div>

                            </div>

                          ) : (

                            transaction.note && (
                              <p className="text-sm text-slate-500 mt-3">
                                📝{" "}
                                {transaction.note}
                              </p>
                            )

                          )}

                        </div>

                        {/* RIGHT */}
                        <div className="lg:text-right">

                          <p className="text-xl font-bold text-slate-800">

                            {isMilk
                              ? "+"
                              : "-"}

                            ₹
                            {transaction.amount.toFixed(
                              2
                            )}

                          </p>

                          <p className="text-xs text-slate-400 mt-1">
                            {isMilk
                              ? "Milk credited"
                              : "Payment deducted"}
                          </p>

                          <div className="flex lg:justify-end gap-2 mt-3">

                            {/* EDIT */}
                            {isMilk ? (

                              <Link
                                to={`/milk/${farmer.id}`}
                                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-50"
                              >
                                ✏️ Edit
                              </Link>

                            ) : (

                              <Link
                                to={`/payment/${farmer.id}/edit/${transaction.originalId}`}
                                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-semibold hover:bg-slate-50"
                              >
                                ✏️ Edit
                              </Link>

                            )}

                            {/* DELETE */}
                            {isMilk ? (

                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteCollection(
                                    transaction.data
                                  )
                                }
                                className="px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-100"
                              >
                                🗑️ Delete
                              </button>

                            ) : (

                              <button
                                type="button"
                                onClick={() =>
                                  handleDeletePayment(
                                    transaction.data
                                  )
                                }
                                className="px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-100"
                              >
                                🗑️ Delete
                              </button>

                            )}

                          </div>

                        </div>

                      </div>

                    </div>
                  );
                }
              )}

            </div>

          )}

        </section>

      </main>
    </div>
  );
}

export default FarmerDetails;