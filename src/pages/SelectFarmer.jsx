import { toLocalISODate, getTodayISODate } from "../utils/dateUtils";
import { useMemo, useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

function getTodayDate() {
  return new Date().toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function SelectFarmer({
  farmers = [],
  collections = [],
}) {
  const navigate = useNavigate();

  const [search, setSearch] =
    useState("");

  const today = getTodayISODate();

  const filteredFarmers =
    useMemo(() => {
      const searchText =
        search.toLowerCase().trim();

      if (!searchText) {
        return farmers;
      }

      return farmers.filter(
        (farmer) =>
          (farmer.name || "")
            .toLowerCase()
            .includes(searchText) ||
          String(farmer.farmer_number ?? farmer.farmerNumber ?? "").toLowerCase().includes(searchText) ||
          (farmer.mobile || "").includes(
            searchText
          ) ||
          (
            farmer.village || ""
          )
            .toLowerCase()
            .includes(searchText)
      );
    }, [farmers, search]);

  const getTodayCollection = (
    farmerId,
    session
  ) => {
    return collections.find(
      (collection) =>
        String(collection.farmer_id ?? collection.farmerId) === String(farmerId) &&
        toLocalISODate(collection.collection_date || collection.date) === today &&
        collection.session ===
          session
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800">
              🥛 Collect Milk
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Select farmer for today's collection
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

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="bg-white border rounded-2xl p-5 mb-5">
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Search Farmer
          </label>

          <input
            type="text"
            value={search}
            onChange={(e) =>
              setSearch(
                e.target.value
              )
            }
            placeholder="🔍 Farmer number, name, mobile or village"
            autoFocus
            className="w-full border border-slate-300 rounded-xl px-4 py-4 text-base outline-none focus:ring-2 focus:ring-slate-300"
          />
        </div>

        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-slate-500">
            {filteredFarmers.length} farmer
            {filteredFarmers.length !==
            1
              ? "s"
              : ""}{" "}
            found
          </p>

          <Link
            to="/farmers/add"
            className="text-sm font-semibold text-slate-700"
          >
            + Add Farmer
          </Link>
        </div>

        {filteredFarmers.length >
        0 ? (
          <div className="space-y-3">
            {filteredFarmers.map(
              (farmer) => {
                const morning =
                  getTodayCollection(
                    farmer.id,
                    "Morning"
                  );

                const evening =
                  getTodayCollection(
                    farmer.id,
                    "Evening"
                  );

                return (
                  <button
                    key={farmer.id}
                    type="button"
                    onClick={() =>
                      navigate(
                        `/milk/${farmer.id}`
                      )
                    }
                    className="w-full text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-400 hover:shadow-sm transition"
                  >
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
                            📱{" "}
                            {farmer.mobile}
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

                    <div className="grid grid-cols-2 gap-2 mt-4">
                      <div
                        className={`rounded-xl p-3 border ${
                          morning
                            ? "bg-green-50 border-green-200"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <p className="text-xs text-slate-500">
                          🌅 Morning
                        </p>

                        {morning ? (
                          <>
                            <p className="text-sm font-bold text-green-700 mt-1">
                              ✓{" "}
                              {
                                morning.quantity
                              }{" "}
                              L
                            </p>

                            <p className="text-xs text-slate-500">
                              ₹
                              {
                                morning.amount
                              }
                            </p>
                          </>
                        ) : (
                          <p className="text-sm font-semibold text-slate-500 mt-1">
                            Not recorded
                          </p>
                        )}
                      </div>

                      <div
                        className={`rounded-xl p-3 border ${
                          evening
                            ? "bg-green-50 border-green-200"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <p className="text-xs text-slate-500">
                          🌆 Evening
                        </p>

                        {evening ? (
                          <>
                            <p className="text-sm font-bold text-green-700 mt-1">
                              ✓{" "}
                              {
                                evening.quantity
                              }{" "}
                              L
                            </p>

                            <p className="text-xs text-slate-500">
                              ₹
                              {
                                evening.amount
                              }
                            </p>
                          </>
                        ) : (
                          <p className="text-sm font-semibold text-slate-500 mt-1">
                            Not recorded
                          </p>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 text-center mt-3">
                      Tap to enter or edit milk
                    </p>
                  </button>
                );
              }
            )}
          </div>
        ) : (
          <div className="bg-white border rounded-2xl p-8 text-center">
            <div className="text-5xl mb-4">
              👨‍🌾
            </div>

            <h2 className="font-bold text-slate-800">
              No Farmer Found
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              Try another name, mobile number
              or village.
            </p>

            <button
              type="button"
              onClick={() =>
                setSearch("")
              }
              className="mt-5 bg-slate-900 text-white px-5 py-3 rounded-xl font-semibold"
            >
              Clear Search
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default SelectFarmer;