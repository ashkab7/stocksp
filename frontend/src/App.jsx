import { Routes, Route } from "react-router-dom";

import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Transactions from "./pages/Transactions";
import Portfolio from "./pages/Portfolio";
import Market from "./pages/Market";
import Orders from "./pages/Orders";
import Watchlists from "./pages/Watchlists";
import Alerts from "./pages/Alerts";
import Leaderboard from "./pages/Leaderboard";
import Learn from "./pages/Learn";
import Bot from "./pages/Bot";
import TimeMachine from "./pages/TimeMachine";
import TimeMachinePlay from "./pages/TimeMachinePlay";
import ProtectedRoute from "./components/ProtectedRoute";

const protect = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

function App() {

  return (

    <Routes>

      <Route path="/" element={protect(<Dashboard />)} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/transactions" element={protect(<Transactions />)} />
      <Route path="/portfolio" element={protect(<Portfolio />)} />
      <Route path="/market" element={protect(<Market />)} />
      <Route path="/orders" element={protect(<Orders />)} />
      <Route path="/watchlists" element={protect(<Watchlists />)} />
      <Route path="/alerts" element={protect(<Alerts />)} />
      <Route path="/leaderboard" element={protect(<Leaderboard />)} />
      <Route path="/learn" element={protect(<Learn />)} />
      <Route path="/learn/:lessonId" element={protect(<Learn />)} />
      <Route path="/bot" element={protect(<Bot />)} />
      <Route path="/time-machine" element={protect(<TimeMachine />)} />
      <Route path="/time-machine/:id" element={protect(<TimeMachinePlay />)} />

    </Routes>

  );
}

export default App;
