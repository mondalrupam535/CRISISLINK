import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { IncidentProvider } from './context/IncidentContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import SOS from './pages/SOS';
import Staff from './pages/Staff';
import Admin from './pages/Admin';
import './index.css';

export default function App() {
  return (
    <IncidentProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sos" element={<SOS />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </BrowserRouter>
    </IncidentProvider>
  );
}
