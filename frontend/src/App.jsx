import { Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Transactions from "./pages/Transactions";
import Portfolio from "./pages/Portfolio";
import Market from "./pages/Market";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {

  return (

    <Routes>

      {/* Dashboard */}

      <Route
        path="/"
        element={<ProtectedRoute><Dashboard /></ProtectedRoute>}
      />

      {/* Login */}

      <Route
        path="/login"
        element={<Login />}
      />

      {/* Register */}

      <Route
        path="/register"
        element={<Register />}
      />

      {/* Transactions */}

      <Route
        path="/transactions"
        element={<ProtectedRoute><Transactions /></ProtectedRoute>}
      />

      {/* Portfolio */}

      <Route
        path="/portfolio"
        element={<ProtectedRoute><Portfolio /></ProtectedRoute>}
      />

      {/* Market */}

      <Route
        path="/market"
        element={<ProtectedRoute><Market /></ProtectedRoute>}
      />

    </Routes>

  );
}

export default App;