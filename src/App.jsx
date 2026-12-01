
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./App.css";

import Header from "./components/Header";
import Footer from "./components/Footer";
import ScrollToHash from "./components/ScrollToHash";

import Home from "./pages/Home";
import Elections from "./pages/Elections";
import Evidence from "./pages/Evidence";
import Methodology from "./pages/Methodology";
import About from "./pages/About";
import Results from "./pages/Results";

import ObserverSignup from "./pages/ObserverSignup";
import ObserverLogin from "./pages/ObserverLogin";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import AgentDashboard from "./pages/AgentDashboard";

import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminResultSheets from "./pages/AdminResultSheets";
import AdminAgents from "./pages/AdminAgents";
import AdminElections from "./pages/AdminElections";
import AdminPollingUnits from "./pages/AdminPollingUnits";
import AdminCandidates from "./pages/AdminCandidates";
import AdminPublishedResults from "./pages/AdminPublishedResults";
import AdminCandidateResults from "./pages/AdminCandidateResults";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToHash />
      <Header />

      <Routes>
        {/* Public Pages */}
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

        {/* Password Reset */}
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />
        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* Agent Dashboard */}
        <Route
          path="/agent/dashboard"
          element={<AgentDashboard />}
        />

        {/* Admin Pages */}
        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />
        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />
        <Route
          path="/admin/result-sheets"
          element={<AdminResultSheets />}
        />
        <Route
          path="/admin/agents"
          element={<AdminAgents />}
        />
        <Route
          path="/admin/elections"
          element={<AdminElections />}
        />
        <Route
          path="/admin/polling-units"
          element={<AdminPollingUnits />}
        />
        <Route
          path="/admin/candidates"
          element={<AdminCandidates />}
        />
        <Route
          path="/admin/results"
          element={<AdminPublishedResults />}
        />
        <Route
          path="/admin/candidate-results"
          element={<AdminCandidateResults />}
        />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}
