
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Elections from "./pages/Elections";
import Evidence from "./pages/Evidence";
import Methodology from "./pages/Methodology";
import About from "./pages/About";
import ObserverSignup from "./pages/ObserverSignup";
import ObserverLogin from "./pages/ObserverLogin";
import ScrollToHash from "./components/ScrollToHash";
import Results from "./pages/Results";
import AgentDashboard from "./pages/AgentDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminResultSheets from "./pages/AdminResultSheets";
import AdminAgents from "./pages/AdminAgents";
import AdminElections from "./pages/AdminElections";
import AdminPollingUnits from "./pages/AdminPollingUnits";
import AdminCandidates from "./pages/AdminCandidates";
import AdminPublishedResults from "./pages/AdminPublishedResults";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToHash />
      <Header />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/elections" element={<Elections />} />
        <Route path="/evidence" element={<Evidence />} />
        <Route path="/methodology" element={<Methodology />} />
        <Route path="/about" element={<About />} />
        <Route path="/results" element={<Results />} />

        {/* Election Agent Portal */}
        <Route
          path="/observer/signup"
          element={<ObserverSignup />}
        />
        <Route
          path="/observer/login"
          element={<ObserverLogin />}
        />

        {/* Agent Dashboard */}
        <Route
          path="/agent/dashboard"
          element={<AgentDashboard />}
        />
        {/* Admin Dashboard */}
        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />
        {/* Admin Login */}
        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />
        {/* Admin Result Sheets */}
        <Route
          path="/admin/result-sheets"
          element={<AdminResultSheets />}
        />

        {/* Admin Agent Management */}
        <Route
          path="/admin/agents"
          element={<AdminAgents />}
        />
        {/* Admin Elections */}
        <Route
          path="/admin/elections"
          element={<AdminElections />}
        />
        {/* Admin Polling Units */}
        <Route
          path="/admin/polling-units"
          element={<AdminPollingUnits />}
        />
        {/* Admin Candidates */}
        <Route
          path="/admin/candidates"
          element={<AdminCandidates />}
        />
        {/* Admin Published Results */}
        <Route
          path="/admin/results"
          element={<AdminPublishedResults />}
        />
        </Routes>

      <Footer />
    </BrowserRouter>
  );
}
