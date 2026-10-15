import { toLocalISODate, formatISODate, getTodayISODate } from "../utils/dateUtils";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

function DailyHistory({
  farmers = [],
  collections = [],
  payments = [],
}) {
  // -----------------------------------------
  // DATE HELPERS (API returns collection_date/payment_date)
  // -----------------------------------------
  const toISODate = toLocalISODate;
  const formatDate = formatISODate;

  const getCollectionDate = (item) => toISODate(item.collection_date || item.date);
  const getPaymentDate = (item) => toISODate(item.payment_date || item.date);
  const getFarmerId = (item) => item.farmer_id ?? item.farmerId;

  // -----------------------------------------
  // GET AVAILABLE DATES
  // -----------------------------------------
  const availableDates = useMemo(() => {
    const dates = new Set();
    collections.forEach((item) => {
      const date = getCollectionDate(item);
      if (date) dates.add(date);
    });
    payments.forEach((item) => {
      const date = getPaymentDate(item);
      if (date) dates.add(date);
    });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }, [collections, payments]);

  // -----------------------------------------
  // TODAY AND SELECTED DATE
  // -----------------------------------------
  const todayISO = getTodayISODate();
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // Keep a sensible date selected when records load after login.
  useEffect(() => {
    if (availableDates.length && !availableDates.includes(selectedDate)) {
      setSelectedDate(availableDates.includes(todayISO) ? todayISO : availableDates[0]);
    }
  }, [availableDates, selectedDate, todayISO]);

  // -----------------------------------------
  // SELECTED DATE DATA
  // -----------------------------------------
  const selectedCollections = collections.filter(
    (item) => getCollectionDate(item) === selectedDate
  );
  const selectedPayments = payments.filter(
    (item) => getPaymentDate(item) === selectedDate
  );

  // -----------------------------------------
  // MORNING
  // -----------------------------------------

  const morningCollections =
    selectedCollections.filter(
      (item) =>
        item.session === "Morning"
    );

  const morningMilk =
    morningCollections.reduce(
      (total, item) =>
        total +
        Number(
          item.quantity || 0
        ),
      0
    );

  const morningAmount =
    morningCollections.reduce(
      (total, item) =>
        total +
        Number(
          item.amount || 0
        ),
      0
    );

  // -----------------------------------------
  // EVENING
  // -----------------------------------------

  const eveningCollections =
    selectedCollections.filter(
      (item) =>
        item.session === "Evening"
    );

  const eveningMilk =
    eveningCollections.reduce(
      (total, item) =>
        total +
        Number(
          item.quantity || 0
        ),
      0
    );

  const eveningAmount =
    eveningCollections.reduce(
      (total, item) =>
        total +
        Number(
          item.amount || 0
        ),
      0
    );

  // -----------------------------------------
  // TOTALS
  // -----------------------------------------

  const totalMilk =
    morningMilk +
    eveningMilk;

  const totalMilkAmount =
    morningAmount +
    eveningAmount;

  const totalPayments =
    selectedPayments.reduce(
      (total, item) =>
        total +
        Number(
          item.amount || 0
        ),
      0
    );

  const uniqueFarmers =
    new Set(
      selectedCollections.map((item) => getFarmerId(item))
    ).size;

  return (
    <div className="min-h-screen bg-slate-50">

      {/* -------------------------------- */}
      {/* HEADER */}
      {/* -------------------------------- */}

      <header className="bg-white border-b">

        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">

          <div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              📅 Daily History
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              View dairy activity by date
            </p>

          </div>

          <Link
            to="/"
            className="
              text-sm
              font-medium
              text-slate-600
              whitespace-nowrap
            "
          >
            ← Dashboard
          </Link>

        </div>

      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">

        {/* -------------------------------- */}
        {/* DATE SELECTOR */}
        {/* -------------------------------- */}

        <section className="bg-white border rounded-2xl p-5">

          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Select Date
          </label>

          {availableDates.length > 0 ? (

            <select
              value={selectedDate}
              onChange={(e) =>
                setSelectedDate(
                  e.target.value
                )
              }
              className="
                w-full
                sm:max-w-sm
                border
                border-slate-300
                rounded-xl
                px-4
                py-3
                bg-white
                outline-none
                focus:ring-2
                focus:ring-slate-300
              "
            >

              {availableDates.map(
                (date) => (
                  <option
                    key={date}
                    value={date}
                  >
                    {formatDate(date)}
                  </option>
                )
              )}

            </select>

          ) : (

            <p className="text-slate-500">
              No history available yet.
            </p>

          )}

        </section>

        {/* -------------------------------- */}
        {/* SELECTED DATE */}
        {/* -------------------------------- */}

        <section className="mt-6">

          <div className="mb-4">

            <h2 className="text-xl font-bold text-slate-800">
              {formatDate(selectedDate)}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Daily dairy summary
            </p>

          </div>

          {/* STATS */}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Total Milk
              </p>

              <p className="text-2xl font-bold mt-1">
                {totalMilk.toFixed(
                  2
                )}{" "}
                L
              </p>

            </div>

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Milk Amount
              </p>

              <p className="text-2xl font-bold mt-1">
                ₹
                {totalMilkAmount.toFixed(
                  2
                )}
              </p>

            </div>

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Farmers
              </p>

              <p className="text-2xl font-bold mt-1">
                {uniqueFarmers}
              </p>

            </div>

            <div className="bg-white border rounded-2xl p-5">

              <p className="text-sm text-slate-500">
                Payments
              </p>

              <p className="text-2xl font-bold mt-1">
                ₹
                {totalPayments.toFixed(
                  2
                )}
              </p>

            </div>

          </div>

        </section>

        {/* -------------------------------- */}
        {/* MORNING / EVENING */}
        {/* -------------------------------- */}

        <section className="mt-6">

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* MORNING */}

            <div className="bg-white border rounded-2xl p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    🌅 Morning
                  </p>

                  <p className="text-3xl font-bold mt-1">
                    {morningMilk.toFixed(
                      2
                    )}{" "}
                    L
                  </p>

                </div>

                <div className="text-right">

                  <p className="text-sm text-slate-500">
                    Amount
                  </p>

                  <p className="text-xl font-bold">
                    ₹
                    {morningAmount.toFixed(
                      2
                    )}
                  </p>

                </div>

              </div>

              <p className="text-sm text-slate-500 mt-4">
                {morningCollections.length}{" "}
                collection
                {morningCollections.length !==
                1
                  ? "s"
                  : ""}
              </p>

            </div>

            {/* EVENING */}

            <div className="bg-white border rounded-2xl p-5">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-sm text-slate-500">
                    🌙 Evening
                  </p>

                  <p className="text-3xl font-bold mt-1">
                    {eveningMilk.toFixed(
                      2
                    )}{" "}
                    L
                  </p>

                </div>

                <div className="text-right">

                  <p className="text-sm text-slate-500">
                    Amount
                  </p>

                  <p className="text-xl font-bold">
                    ₹
                    {eveningAmount.toFixed(
                      2
                    )}
                  </p>

                </div>

              </div>

              <p className="text-sm text-slate-500 mt-4">
                {eveningCollections.length}{" "}
                collection
                {eveningCollections.length !==
                1
                  ? "s"
                  : ""}
              </p>

            </div>

          </div>

        </section>

        {/* -------------------------------- */}
        {/* FARMER-WISE HISTORY */}
        {/* -------------------------------- */}

        <section className="mt-8 bg-white border rounded-2xl overflow-hidden">

          <div className="p-5 border-b">

            <h2 className="text-lg font-bold text-slate-800">
              👨‍🌾 Farmer-wise Collection
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Collection details for {formatDate(selectedDate)}
            </p>

          </div>

          {selectedCollections.length ===
          0 ? (

            <div className="p-10 text-center">

              <div className="text-5xl mb-3">
                🥛
              </div>

              <p className="font-semibold text-slate-700">
                No milk collection
              </p>

              <p className="text-sm text-slate-500 mt-1">
                No collection records exist for this date.
              </p>

            </div>

          ) : (

            <div className="divide-y">

              {farmers
                .filter((farmer) =>
                  selectedCollections.some(
                    (collection) =>
                      String(getFarmerId(collection)) === String(farmer.id)
                  )
                )
                .map(
                  (farmer) => {

                    const farmerCollections =
                      selectedCollections.filter(
                        (collection) =>
                          String(getFarmerId(collection)) === String(farmer.id)
                      );

                    const quantity =
                      farmerCollections.reduce(
                        (
                          total,
                          item
                        ) =>
                          total +
                          Number(
                            item.quantity ||
                              0
                          ),
                        0
                      );

                    const amount =
                      farmerCollections.reduce(
                        (
                          total,
                          item
                        ) =>
                          total +
                          Number(
                            item.amount ||
                              0
                          ),
                        0
                      );

                    const morning =
                      farmerCollections.find(
                        (item) =>
                          item.session ===
                          "Morning"
                      );

                    const evening =
                      farmerCollections.find(
                        (item) =>
                          item.session ===
                          "Evening"
                      );

                    return (
                      <Link
                        key={farmer.id}
                        to={`/farmer/${farmer.id}`}
                        className="
                          block
                          p-5
                          hover:bg-slate-50
                        "
                      >

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                          <div className="flex items-center gap-3">

                            <div
                              className="
                                w-11
                                h-11
                                rounded-full
                                bg-slate-100
                                flex
                                items-center
                                justify-center
                                text-xl
                              "
                            >
                              👨‍🌾
                            </div>

                            <div>

                              <p className="font-semibold text-slate-800">
                                {farmer.name}
                              </p>

                              <p className="text-sm text-slate-500">
                                📱{" "}
                                {farmer.mobile}
                              </p>

                            </div>

                          </div>

                          <div className="grid grid-cols-3 gap-5 sm:text-right">

                            <div>

                              <p className="text-xs text-slate-400">
                                Morning
                              </p>

                              <p className="font-semibold">
                                {morning
                                  ? `${morning.quantity} L`
                                  : "-"}
                              </p>

                            </div>

                            <div>

                              <p className="text-xs text-slate-400">
                                Evening
                              </p>

                              <p className="font-semibold">
                                {evening
                                  ? `${evening.quantity} L`
                                  : "-"}
                              </p>

                            </div>

                            <div>

                              <p className="text-xs text-slate-400">
                                Total
                              </p>

                              <p className="font-bold">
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

                        </div>

                      </Link>
                    );
                  }
                )}

            </div>

          )}

        </section>

        {/* -------------------------------- */}
        {/* PAYMENTS */}
        {/* -------------------------------- */}

        <section className="mt-8 bg-white border rounded-2xl overflow-hidden">

          <div className="p-5 border-b">

            <h2 className="text-lg font-bold text-slate-800">
              💰 Payments on {formatDate(selectedDate)}
            </h2>

          </div>

          {selectedPayments.length ===
          0 ? (

            <div className="p-8 text-center">

              <p className="font-semibold text-slate-700">
                No payments
              </p>

            </div>

          ) : (

            <div className="divide-y">

              {selectedPayments.map(
                (payment) => {

                  const farmer =
                    farmers.find(
                      (item) =>
                        String(
                          item.id
                        ) ===
                        String(
                          getFarmerId(payment)
                        )
                    );

                  return (
                    <Link
                      key={payment.id}
                      to={`/farmer/${getFarmerId(payment)}`}
                      className="
                        block
                        p-5
                        hover:bg-slate-50
                      "
                    >

                      <div className="flex items-center justify-between gap-4">

                        <div>

                          <p className="font-semibold text-slate-800">
                            {farmer?.name ||
                              "Unknown Farmer"}
                          </p>

                          <p className="text-sm text-slate-500 mt-1">
                            {payment.type}
                            {payment.note
                              ? ` • ${payment.note}`
                              : ""}
                          </p>

                        </div>

                        <p className="text-lg font-bold">
                          ₹
                          {Number(
                            payment.amount ||
                              0
                          ).toFixed(2)}
                        </p>

                      </div>

                    </Link>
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

export default DailyHistory;