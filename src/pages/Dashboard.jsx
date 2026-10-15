import { toLocalISODate, getTodayISODate } from "../utils/dateUtils";
import { Link } from "react-router-dom";

function Dashboard({
  farmers = [],
  collections = [],
  payments = [],
  owner = null,
  onLogout,
}) {
  // ======================================================
  // TODAY
  // ======================================================

  const today = new Date();
  const todayISO = getTodayISODate();

  const todayDate = today.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );

  // ======================================================
  // HELPERS
  // Supports both old frontend fields and current DB fields
  // ======================================================

  const normalizeApiDate = toLocalISODate;

  const getCollectionDate = (item) => normalizeApiDate(
    item.collection_date || item.date
  );

  const getFarmerId = (item) => {
    return (
      item.farmer_id ??
      item.farmerId
    );
  };

  const getSession = (item) => {
    return item.session || "";
  };

  const getQuantity = (item) => {
    return Number(item.quantity || 0);
  };

  const getAmount = (item) => {
    return Number(item.amount || 0);
  };

  const getPaymentDate = (item) => normalizeApiDate(
    item.payment_date || item.date
  );

  // ======================================================
  // TODAY'S COLLECTIONS
  // ======================================================

  const todayCollections = collections.filter(
    (item) => {
      const collectionDate =
        getCollectionDate(item);

      return (
        collectionDate === todayISO ||
        collectionDate === todayDate ||
        String(collectionDate).startsWith(
          todayISO
        )
      );
    }
  );

  // ======================================================
  // MORNING COLLECTIONS
  // ======================================================

  const morningCollections =
    todayCollections.filter(
      (item) =>
        getSession(item) === "Morning"
    );

  // ======================================================
  // EVENING COLLECTIONS
  // ======================================================

  const eveningCollections =
    todayCollections.filter(
      (item) =>
        getSession(item) === "Evening"
    );

  // ======================================================
  // MORNING MILK
  // ======================================================

  const morningMilk =
    morningCollections.reduce(
      (total, item) =>
        total + getQuantity(item),
      0
    );

  // ======================================================
  // EVENING MILK
  // ======================================================

  const eveningMilk =
    eveningCollections.reduce(
      (total, item) =>
        total + getQuantity(item),
      0
    );

  // ======================================================
  // TOTAL MILK
  // ======================================================

  const totalMilk =
    morningMilk + eveningMilk;

  // ======================================================
  // MORNING AMOUNT
  // ======================================================

  const morningAmount =
    morningCollections.reduce(
      (total, item) =>
        total + getAmount(item),
      0
    );

  // ======================================================
  // EVENING AMOUNT
  // ======================================================

  const eveningAmount =
    eveningCollections.reduce(
      (total, item) =>
        total + getAmount(item),
      0
    );

  // ======================================================
  // TOTAL MILK AMOUNT
  // ======================================================

  const totalMilkAmount =
    morningAmount + eveningAmount;

  // Quantity-weighted averages reflect the quality of all milk collected.
  // Optional SNF values that are blank/null are excluded from the SNF average.
  const getWeightedAverage = (field) => {
    const eligible = todayCollections.filter((item) => {
      const value = item[field];
      return value !== null && value !== undefined && String(value).trim() !== "" && Number.isFinite(Number(value)) && Number(value) > 0 && getQuantity(item) > 0;
    });
    const totalQuantity = eligible.reduce((sum, item) => sum + getQuantity(item), 0);
    if (!totalQuantity) return null;
    return eligible.reduce((sum, item) => sum + getQuantity(item) * Number(item[field]), 0) / totalQuantity;
  };

  const averageFat = getWeightedAverage("fat");
  const averageSnf = getWeightedAverage("snf");
  const averageDegree = getWeightedAverage("degree");

  // ======================================================
  // TODAY PAYMENTS
  // ======================================================

  const todayPayments = payments.filter(
    (item) => {
      const paymentDate =
        getPaymentDate(item);

      return (
        paymentDate === todayISO ||
        paymentDate === todayDate ||
        String(paymentDate).startsWith(
          todayISO
        )
      );
    }
  );

  // ======================================================
  // TOTAL PAYMENTS
  // ======================================================

  const totalPayments =
    todayPayments.reduce(
      (total, item) =>
        total + Number(item.amount || 0),
      0
    );

  // ======================================================
  // ACTIVE FARMERS
  // ======================================================

  const activeFarmerIds = new Set(
    todayCollections
      .map((item) =>
        getFarmerId(item)
      )
      .filter(
        (id) =>
          id !== undefined &&
          id !== null
      )
  );

  const activeFarmers =
    activeFarmerIds.size;

  // ======================================================
  // LOGOUT
  // ======================================================

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
  };

  // ======================================================
  // RENDER
  // ======================================================

  return (
    <div className="min-h-screen bg-slate-50">

      {/* ==================================================
          HEADER
      ================================================== */}

      <header className="bg-white border-b">

        <div className="max-w-6xl mx-auto px-4 py-4">

          <div className="flex flex-col gap-4">

            {/* TOP HEADER */}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

              {/* BRAND */}

              <div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">
                  🥛{" "}
                  {owner?.dairy_name ||
                    "Dairy Manager"}
                </h1>

                <p className="text-sm text-slate-500 mt-1">
                  Dairy Management Dashboard
                </p>

              </div>

              {/* DATE */}

              <div className="text-left sm:text-right">

                <p className="text-xs text-slate-500">
                  Today
                </p>

                <p className="font-bold text-slate-800">
                  {todayDate}
                </p>

              </div>

            </div>

            {/* OWNER BAR */}

            {owner && (
              <div className="bg-slate-50 border rounded-xl px-4 py-3">

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                  <div className="flex items-center gap-3">

                    <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">
                      {owner.name
                        ? owner.name
                            .charAt(0)
                            .toUpperCase()
                        : "O"}
                    </div>

                    <div>

                      <p className="font-semibold text-slate-800">
                        {owner.name ||
                          "Owner"}
                      </p>

                      <p className="text-xs text-slate-500">
                        📱{" "}
                        {owner.mobile ||
                          "No mobile"}
                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-2">

                    <Link
                      to="/"
                      className="px-3 py-2 text-sm font-semibold text-slate-700 rounded-lg hover:bg-white"
                    >
                      Dashboard
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="px-3 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      Logout
                    </button>

                  </div>

                </div>

              </div>
            )}

          </div>

        </div>

      </header>

      {/* ==================================================
          MAIN
      ================================================== */}

      <main className="max-w-6xl mx-auto px-4 py-6">

        {/* ==================================================
            QUICK ACTIONS
        ================================================== */}

        <section>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

            {/* COLLECT MILK */}

            <Link
              to="/milk"
              className="bg-slate-900 text-white rounded-2xl p-4 text-center font-semibold hover:bg-slate-800 transition"
            >

              <div className="text-2xl mb-1">
                🥛
              </div>

              <div>
                Collect Milk
              </div>

            </Link>

            {/* FARMERS */}

            <Link
              to="/farmers"
              className="bg-white border rounded-2xl p-4 text-center font-semibold hover:bg-slate-50 transition"
            >

              <div className="text-2xl mb-1">
                👨‍🌾
              </div>

              <div>
                Farmers
              </div>

            </Link>

            {/* ADD FARMER */}

            <Link
              to="/farmers/add"
              className="bg-white border rounded-2xl p-4 text-center font-semibold hover:bg-slate-50 transition"
            >

              <div className="text-2xl mb-1">
                ➕
              </div>

              <div>
                Add Farmer
              </div>

            </Link>

            {/* HISTORY */}

            <Link
              to="/history"
              className="bg-white border rounded-2xl p-4 text-center font-semibold hover:bg-slate-50 transition"
            >

              <div className="text-2xl mb-1">
                📅
              </div>

              <div>
                Daily History
              </div>

            </Link>

          </div>

        </section>

        {/* ==================================================
            MAIN STATS
        ================================================== */}

        <section className="mt-6">

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

            {/* TODAY MILK */}

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Today's Milk
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                {totalMilk.toFixed(2)} L
              </p>

            </div>

            {/* MILK AMOUNT */}

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Milk Amount
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                ₹
                {totalMilkAmount.toFixed(
                  2
                )}
              </p>

            </div>

            {/* ACTIVE FARMERS */}

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Active Farmers
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                {activeFarmers}
              </p>

            </div>

            {/* PAYMENTS */}

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Payments Today
              </p>

              <p className="text-2xl font-bold text-slate-800 mt-1">
                ₹
                {totalPayments.toFixed(
                  2
                )}
              </p>

            </div>

          </div>

        </section>

        {/* ==================================================
            DAILY MILK QUALITY AVERAGES
        ================================================== */}
        <section className="mt-4">
          <h2 className="text-lg font-bold text-slate-800 mb-3">Today's Average Milk Quality</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border rounded-2xl p-5">
              <p className="text-sm text-slate-500">Average Fat</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{averageFat === null ? "—" : `${averageFat.toFixed(2)}%`}</p>
              <p className="text-xs text-slate-400 mt-1">Quantity-weighted average</p>
            </div>
            <div className="bg-white border rounded-2xl p-5">
              <p className="text-sm text-slate-500">Average SNF</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{averageSnf === null ? "—" : `${averageSnf.toFixed(2)}%`}</p>
              <p className="text-xs text-slate-400 mt-1">Only records with SNF entered</p>
            </div>
            <div className="bg-white border rounded-2xl p-5">
              <p className="text-sm text-slate-500">Average Degree</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{averageDegree === null ? "—" : `${averageDegree.toFixed(2)}°`}</p>
              <p className="text-xs text-slate-400 mt-1">Quantity-weighted average</p>
            </div>
          </div>
        </section>

        {/* ==================================================
            MORNING / EVENING
        ================================================== */}

        <section className="mt-6">

          <h2 className="text-lg font-bold text-slate-800 mb-3">
            Today's Collection
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* MORNING */}

            <div className="bg-white border rounded-2xl p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    🌅 Morning
                  </p>

                  <p className="text-3xl font-bold text-slate-800 mt-1">
                    {morningMilk.toFixed(
                      2
                    )}{" "}
                    L
                  </p>

                  <p className="text-sm text-slate-500 mt-1">
                    {morningCollections.length}{" "}
                    collection
                    {morningCollections.length !==
                    1
                      ? "s"
                      : ""}
                  </p>

                </div>

                <div className="text-right">

                  <p className="text-sm text-slate-500">
                    Amount
                  </p>

                  <p className="text-xl font-bold text-slate-800">
                    ₹
                    {morningAmount.toFixed(
                      2
                    )}
                  </p>

                </div>

              </div>

            </div>

            {/* EVENING */}

            <div className="bg-white border rounded-2xl p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    🌙 Evening
                  </p>

                  <p className="text-3xl font-bold text-slate-800 mt-1">
                    {eveningMilk.toFixed(
                      2
                    )}{" "}
                    L
                  </p>

                  <p className="text-sm text-slate-500 mt-1">
                    {eveningCollections.length}{" "}
                    collection
                    {eveningCollections.length !==
                    1
                      ? "s"
                      : ""}
                  </p>

                </div>

                <div className="text-right">

                  <p className="text-sm text-slate-500">
                    Amount
                  </p>

                  <p className="text-xl font-bold text-slate-800">
                    ₹
                    {eveningAmount.toFixed(
                      2
                    )}
                  </p>

                </div>

              </div>

            </div>

          </div>

        </section>

        {/* ==================================================
            TODAY'S FARMERS
        ================================================== */}

        <section className="mt-8 bg-white border rounded-2xl overflow-hidden">

          <div className="p-5 border-b flex items-center justify-between">

            <div>

              <h2 className="text-lg font-bold text-slate-800">
                Today's Farmers
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Farmers who gave milk today
              </p>

            </div>

            <Link
              to="/farmers"
              className="text-sm font-semibold text-slate-700"
            >
              View All →
            </Link>

          </div>

          {/* NO COLLECTION */}

          {todayCollections.length ===
          0 ? (
            <div className="p-10 text-center">

              <div className="text-5xl mb-3">
                🥛
              </div>

              <p className="font-semibold text-slate-700">
                No collection today
              </p>

              <Link
                to="/milk"
                className="inline-block mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-semibold"
              >
                Collect Milk
              </Link>

            </div>
          ) : (

            /* FARMER LIST */

            <div className="divide-y">

              {Array.from(
                activeFarmerIds
              ).map((farmerId) => {

                const farmer =
                  farmers.find(
                    (item) =>
                      String(
                        item.id
                      ) ===
                      String(
                        farmerId
                      )
                  );

                const farmerToday =
                  todayCollections.filter(
                    (item) =>
                      String(
                        getFarmerId(
                          item
                        )
                      ) ===
                      String(
                        farmerId
                      )
                  );

                const quantity =
                  farmerToday.reduce(
                    (
                      total,
                      item
                    ) =>
                      total +
                      getQuantity(
                        item
                      ),
                    0
                  );

                const amount =
                  farmerToday.reduce(
                    (
                      total,
                      item
                    ) =>
                      total +
                      getAmount(
                        item
                      ),
                    0
                  );

                return (
                  <Link
                    key={farmerId}
                    to={`/farmer/${farmerId}`}
                    className="block p-5 hover:bg-slate-50 transition"
                  >

                    <div className="flex items-center justify-between gap-4">

                      <div className="flex items-center gap-3">

                        <div className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center text-xl">
                          👨‍🌾
                        </div>

                        <div>

                          <p className="font-semibold text-slate-800">
                            {farmer?.name ||
                              "Unknown Farmer"}
                          </p>

                          <p className="text-sm text-slate-500">
                            {
                              farmerToday.length
                            }{" "}
                            collection
                            {farmerToday.length !==
                            1
                              ? "s"
                              : ""}
                          </p>

                        </div>

                      </div>

                      <div className="text-right">

                        <p className="font-bold text-slate-800">
                          {quantity.toFixed(
                            2
                          )}{" "}
                          L
                        </p>

                        <p className="text-sm text-slate-500">
                          ₹
                          {amount.toFixed(
                            2
                          )}
                        </p>

                      </div>

                    </div>

                  </Link>
                );
              })}

            </div>
          )}

        </section>

      </main>

    </div>
  );
}

export default Dashboard;