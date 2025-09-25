import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import CampaignPage from "./CampaignPage";
import EditPage from "./EditPage";
import SaveContactPage from "./SaveContactPage";

export default function App() {
  return (
    <Router>
      <div style={{ background: "#070707", minHeight: "100vh", padding: 8 }}>
        <Routes>
          <Route path="/" element={<CampaignPage progress={0.1} />} />
          <Route path="/campaign" element={<CampaignPage progress={0.1} />} />
          <Route path="/edit" element={<EditPage />} />
          <Route path="/save" element={<SaveContactPage />} />
        </Routes>
      </div>
    </Router>
  );
}
