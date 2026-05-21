import { Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Transactions from "./pages/Transactions";
import Portfolio from "./pages/Portfolio";
import Market from "./pages/Market";

function App() {

  return (

    <Routes>

      {/* Dashboard */}

      <Route
        path="/"
        element={<Dashboard />}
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
        element={<Transactions />}
      />

      {/* Portfolio */}

      <Route
        path="/portfolio"
        element={<Portfolio />}
      />

      {/* Market */}

      <Route
        path="/market"
        element={<Market />}
      />

    </Routes>

  );
}

export default App;