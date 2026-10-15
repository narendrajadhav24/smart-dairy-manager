import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Farmers from "./pages/Farmers";
import AddFarmer from "./pages/AddFarmer";
import FarmerDetails from "./pages/FarmerDetails";
import MilkCollection from "./pages/MilkCollection";
import Payment from "./pages/Payment";
import DailyHistory from "./pages/DailyHistory";
import SelectFarmer from "./pages/SelectFarmer";
import Login from "./pages/Login";
import AdminPanel from "./pages/AdminPanel";
import SetPassword from "./pages/SetPassword";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

function apiFetch(url, options = {}) {
  const token = sessionStorage.getItem("dairy_token");
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}

// ======================================================
// PROTECTED ROUTE
// ======================================================

function ProtectedRoute({ children, owner }) {
  // Only render protected pages after the server has validated the session.
  if (!owner) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ======================================================
// APP CONTENT
// ======================================================

function AppContent() {
  const [adminMode, setAdminMode] = useState(() => sessionStorage.getItem("dairy_role") === "super_admin");
  const [farmers, setFarmers] = useState([]);
  const [archivedFarmers, setArchivedFarmers] = useState([]);
  const [collections, setCollections] = useState([]);
  const [payments, setPayments] = useState([]);

  const [owner, setOwner] = useState(() => {
    const savedOwner = localStorage.getItem("dairy_owner");

    if (!savedOwner) {
      return null;
    }

    try {
      return JSON.parse(savedOwner);
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  // ======================================================
  // FETCH FARMERS
  // ======================================================

  const fetchFarmers = async () => {
    try {
      const response = await apiFetch(`${API_URL}/farmers`);

      const data = await response.json();

      if (data.success) {
        setFarmers(data.farmers || []);
      } else {
        console.error(
          "Failed to fetch farmers:",
          data.message
        );
      }
    } catch (error) {
      console.error("Farmer API error:", error);
    }
  };

  // ======================================================
  // FETCH ARCHIVED FARMERS (historical records are retained)
  // ======================================================
  const fetchArchivedFarmers = async () => {
    try {
      const response = await apiFetch(`${API_URL}/farmers/archived`);
      const data = await response.json();
      if (response.ok && data.success) setArchivedFarmers(data.farmers || []);
    } catch (error) {
      console.error("Archived farmers API error:", error);
    }
  };

  const archiveFarmer = async (id) => {
    const response = await apiFetch(`${API_URL}/farmers/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Failed to archive farmer");
    await Promise.all([fetchFarmers(), fetchArchivedFarmers()]);
  };

  const restoreFarmer = async (id) => {
    const response = await apiFetch(`${API_URL}/farmers/${id}/restore`, { method: "POST" });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Failed to restore farmer");
    await Promise.all([fetchFarmers(), fetchArchivedFarmers()]);
  };

  const getFarmerHistory = async (id) => {
    const response = await apiFetch(`${API_URL}/farmers/${id}/history`);
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Failed to fetch farmer history");
    return data.history || [];
  };

  // ======================================================
  // FETCH MILK COLLECTIONS
  // ======================================================

  const fetchCollections = async () => {
    try {
      const response = await apiFetch(
        `${API_URL}/milk-collections`
      );

      const data = await response.json();

      if (data.success) {
        setCollections(data.collections || []);
      } else {
        console.error(
          "Failed to fetch collections:",
          data.message
        );
      }
    } catch (error) {
      console.error(
        "Milk collection API error:",
        error
      );
    }
  };

  // ======================================================
  // FETCH PAYMENTS
  // ======================================================

  const fetchPayments = async () => {
    try {
      const response = await apiFetch(
        `${API_URL}/payments`
      );

      const data = await response.json();

      if (data.success) {
        setPayments(data.payments || []);
      } else {
        console.error(
          "Failed to fetch payments:",
          data.message
        );
      }
    } catch (error) {
      console.error(
        "Payment API error:",
        error
      );
    }
  };

  // ======================================================
  // LOAD CURRENT OWNER
  // ======================================================

  const loadOwner = async () => {
    const token =
      sessionStorage.getItem("dairy_token");

    if (!token || sessionStorage.getItem("dairy_role") === "super_admin") {
      setOwner(null);
      return false;
    }

    try {
      const response = await apiFetch(
        `${API_URL}/auth/me`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        sessionStorage.removeItem("dairy_token");
        localStorage.removeItem("dairy_owner");

        setOwner(null);

        return false;
      }

      setOwner(data.owner);

      localStorage.setItem(
        "dairy_owner",
        JSON.stringify(data.owner)
      );

      return true;
    } catch (error) {
      console.error(
        "Owner authentication error:",
        error
      );
      // Fail closed: never leave a cached owner visible when validation fails.
      sessionStorage.removeItem("dairy_token");
      localStorage.removeItem("dairy_owner");
      setOwner(null);
      return false;
    }
  };

  // ======================================================
  // INITIAL DATA LOAD
  // ======================================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      if (sessionStorage.getItem("dairy_role") === "super_admin") {
        setOwner(null);
        setLoading(false);
        return;
      }
      const authenticated = await loadOwner();
      if (authenticated) {
        await Promise.all([fetchFarmers(), fetchArchivedFarmers(), fetchCollections(), fetchPayments()]);
      }
      setLoading(false);
    };

    loadData();
  }, []);

  // ======================================================
  // ADD FARMER
  // ======================================================

  const addFarmer = async (farmerData) => {
    try {
      const response = await apiFetch(
        `${API_URL}/farmers`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(farmerData),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to add farmer"
        );
      }

      await Promise.all([fetchFarmers(), fetchArchivedFarmers()]);

      return data.farmer;
    } catch (error) {
      console.error(
        "Add farmer error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // UPDATE FARMER
  // ======================================================

  const updateFarmer = async (
    id,
    farmerData
  ) => {
    try {
      const response = await apiFetch(
        `${API_URL}/farmers/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(farmerData),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to update farmer"
        );
      }

      await fetchFarmers();

      return data.farmer;
    } catch (error) {
      console.error(
        "Update farmer error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // ADD MILK COLLECTION
  // ======================================================

  const addCollection = async (
    collectionData
  ) => {
    try {
      const response = await apiFetch(
        `${API_URL}/milk-collections`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            collectionData
          ),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to add milk collection"
        );
      }

      await fetchCollections();

      return data.collection;
    } catch (error) {
      console.error(
        "Add collection error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // UPDATE MILK COLLECTION
  // ======================================================

  const updateCollection = async (
    id,
    collectionData
  ) => {
    try {
      const response = await apiFetch(
        `${API_URL}/milk-collections/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            collectionData
          ),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to update milk collection"
        );
      }

      await fetchCollections();

      return data.collection;
    } catch (error) {
      console.error(
        "Update collection error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // DELETE MILK COLLECTION
  // ======================================================

  const deleteCollection = async (id) => {
    try {
      const response = await apiFetch(
        `${API_URL}/milk-collections/${id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to delete milk collection"
        );
      }

      await fetchCollections();
    } catch (error) {
      console.error(
        "Delete collection error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // ADD PAYMENT
  // ======================================================

  const addPayment = async (
    paymentData
  ) => {
    try {
      const response = await apiFetch(
        `${API_URL}/payments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            paymentData
          ),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to add payment"
        );
      }

      await fetchPayments();

      return data.payment;
    } catch (error) {
      console.error(
        "Add payment error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // UPDATE PAYMENT
  // ======================================================

  const updatePayment = async (
    id,
    paymentData
  ) => {
    try {
      const response = await apiFetch(
        `${API_URL}/payments/${id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            paymentData
          ),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to update payment"
        );
      }

      await fetchPayments();

      return data.payment;
    } catch (error) {
      console.error(
        "Update payment error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // DELETE PAYMENT
  // ======================================================

  const deletePayment = async (id) => {
    try {
      const response = await apiFetch(
        `${API_URL}/payments/${id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Failed to delete payment"
        );
      }

      await fetchPayments();
    } catch (error) {
      console.error(
        "Delete payment error:",
        error
      );

      throw error;
    }
  };

  // ======================================================
  // LOGIN SUCCESS
  // ======================================================

  const handleLoginSuccess = async (loggedInOwner) => {
    setOwner(loggedInOwner);
    setLoading(true);
    await Promise.all([fetchFarmers(), fetchArchivedFarmers(), fetchCollections(), fetchPayments()]);
    setLoading(false);
  };

  // ======================================================
  // LOGOUT
  // ======================================================

  const handleLogout = () => {
    sessionStorage.removeItem(
      "dairy_token"
    );
    sessionStorage.removeItem("dairy_role");

    localStorage.removeItem(
      "dairy_owner"
    );

    setOwner(null);

    window.location.href = "/login";
  };

  // ======================================================
  // LOADING SCREEN
  // ======================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-3">
            🥛
          </div>

          <h2 className="text-lg font-bold text-slate-800">
            Dairy Management
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  // ======================================================
  // ROUTES
  // ======================================================

  return (
    <Routes>
      <Route path="/set-password" element={<SetPassword />} />
      <Route path="/admin" element={adminMode ? <AdminPanel /> : <Navigate to="/login" replace />} />

      {/* ================================
          LOGIN
      ================================= */}

      <Route
        path="/login"
        element={
          adminMode ? (
            <Navigate to="/admin" replace />
          ) : owner ? (
            <Navigate to="/" replace />
          ) : (
            <Login
              onLoginSuccess={handleLoginSuccess}
              onAdminLogin={() => setAdminMode(true)}
            />
          )
        }
      />

      {/* ================================
          DASHBOARD
      ================================= */}

      <Route
        path="/"
        element={
          <ProtectedRoute owner={owner}>
            <Dashboard
              farmers={farmers}
              collections={collections}
              payments={payments}
              owner={owner}
              onLogout={handleLogout}
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          FARMERS
      ================================= */}

      <Route
        path="/farmers"
        element={
          <ProtectedRoute owner={owner}>
            <Farmers
              farmers={farmers}
              archivedFarmers={archivedFarmers}
              collections={collections}
              payments={payments}
              onUpdateFarmer={updateFarmer}
              onArchiveFarmer={archiveFarmer}
              onRestoreFarmer={restoreFarmer}
              onGetFarmerHistory={getFarmerHistory}
              owner={owner}
              onLogout={handleLogout}
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          ADD FARMER
      ================================= */}

      <Route
        path="/farmers/add"
        element={
          <ProtectedRoute owner={owner}>
            <AddFarmer
              onAddFarmer={addFarmer}
            />
          </ProtectedRoute>
        }
      />

      {/* Legacy link used by the Select Farmer screen */}
      <Route
        path="/add-farmer"
        element={<ProtectedRoute owner={owner}><AddFarmer onAddFarmer={addFarmer} /></ProtectedRoute>}
      />

      {/* ================================
          FARMER DETAILS
      ================================= */}

      <Route
        path="/farmer/:id"
        element={
          <ProtectedRoute owner={owner}>
            <FarmerDetails
              farmers={[...farmers, ...archivedFarmers]}
              collections={collections}
              payments={payments}
              onDeleteCollection={
                deleteCollection
              }
              onDeletePayment={
                deletePayment
              }
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          SELECT FARMER FOR MILK
      ================================= */}

      <Route
        path="/milk"
        element={
          <ProtectedRoute owner={owner}>
            <SelectFarmer
              farmers={farmers}
              collections={collections}
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          ADD MILK COLLECTION
      ================================= */}

      <Route
        path="/milk/:farmerId"
        element={
          <ProtectedRoute owner={owner}>
            <MilkCollection
              farmers={farmers}
              collections={collections}
              onAddCollection={
                addCollection
              }
              onUpdateCollection={
                updateCollection
              }
              owner={owner}
            />
          </ProtectedRoute>
        }
      />

      {/* Legacy collection URL: keep old links working safely */}
      <Route
        path="/collect-milk/:farmerId"
        element={<ProtectedRoute owner={owner}><MilkCollection farmers={farmers} collections={collections} onAddCollection={addCollection} onUpdateCollection={updateCollection} owner={owner} /></ProtectedRoute>}
      />

      {/* ================================
          EDIT MILK COLLECTION
      ================================= */}

      <Route
        path="/milk/:farmerId/edit/:collectionId"
        element={
          <ProtectedRoute owner={owner}>
            <MilkCollection
              farmers={farmers}
              collections={collections}
              onAddCollection={
                addCollection
              }
              onUpdateCollection={
                updateCollection
              }
              owner={owner}
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          ADD PAYMENT
      ================================= */}

      <Route
        path="/payment/:farmerId"
        element={
          <ProtectedRoute owner={owner}>
            <Payment
              farmers={farmers}
              payments={payments}
              onAddPayment={
                addPayment
              }
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          EDIT PAYMENT
      ================================= */}

      <Route
        path="/payment/:farmerId/edit/:paymentId"
        element={
          <ProtectedRoute owner={owner}>
            <Payment
              farmers={farmers}
              payments={payments}
              onAddPayment={
                addPayment
              }
              onUpdatePayment={
                updatePayment
              }
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          DAILY HISTORY
      ================================= */}

      <Route
        path="/history"
        element={
          <ProtectedRoute owner={owner}>
            <DailyHistory
              farmers={farmers}
              collections={collections}
              payments={payments}
            />
          </ProtectedRoute>
        }
      />

      {/* ================================
          UNKNOWN ROUTE
      ================================= */}

      <Route
        path="*"
        element={
          <Navigate
            to={
              owner
                ? "/"
                : "/login"
            }
            replace
          />
        }
      />

    </Routes>
  );
}

// ======================================================
// APP
// ======================================================

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;