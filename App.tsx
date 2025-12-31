import React, { useState } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Icons } from './components/Icons';
import Dashboard from './pages/Dashboard';
import ComponentsSensors from './pages/ComponentsSensors';
import Analytics from './pages/Analytics';
import Alerts from './pages/Alerts';
import Diagnosis from './pages/Diagnosis';
import DiagnosisStep from './pages/DiagnosisStep';
import Admin from './pages/Admin';
import Training from './pages/Training';
import Inference from './pages/Inference';
import DataIO from './pages/DataIO';
import Maintenance from './pages/Maintenance';
import CognitiveAssistant from './components/CognitiveAssistant';

const NavItem: React.FC<{ to: string; icon: React.ReactNode; label: string; active?: boolean; indent?: boolean }> = ({ to, icon, label, active, indent }) => (
  <Link 
    to={to} 
    className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${active ? 'text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'} ${indent ? 'pl-11' : ''}`}
  >
    {icon}
    <span>{label}</span>
  </Link>
);

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const path = location.pathname;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col flex-shrink-0 z-20">
        <div className="h-16 flex items-center px-6 border-b border-gray-100">
           <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white mr-3">
             <Icons.Box size={20} />
           </div>
           <span className="font-bold text-gray-800 text-lg">TestBench</span>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6 scrollbar-thin scrollbar-thumb-gray-200">
          <div>
            <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Overview</div>
            <div className="space-y-1">
              <NavItem to="/" icon={<Icons.LayoutDashboard size={18}/>} label="Dashboard" active={path === '/'} />
              <NavItem to="/components" icon={<Icons.Cpu size={18}/>} label="Components & Sensors" active={path === '/components'} />
            </div>
          </div>

          <div>
            <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Analytics</div>
            <div className="space-y-1">
               <NavItem to="/analytics" icon={<Icons.Activity size={18}/>} label="Analytics" active={path === '/analytics'} />
               <NavItem to="/alerts" icon={<Icons.AlertTriangle size={18}/>} label="Alerts & Rules" active={path === '/alerts'} />
            </div>
          </div>

           <div>
            <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Operations</div>
            <div className="space-y-1">
               <NavItem to="/maintenance" icon={<Icons.Calendar size={18}/>} label="Maintenance" active={path === '/maintenance'} />
               <NavItem to="/data" icon={<Icons.Database size={18}/>} label="Data I/O" active={path === '/data'} />
            </div>
          </div>

          <div>
            <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">AI & Machine Learning</div>
            <div className="space-y-1">
               <NavItem to="/training" icon={<Icons.BrainCircuit size={18}/>} label="Training Sessions" active={path === '/training'} />
               <NavItem to="/inference" icon={<Icons.Zap size={18}/>} label="Inference Sessions" active={path === '/inference'} />
            </div>
          </div>

           <div>
            <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">3D Guided Diagnosis</div>
            <div className="space-y-1">
               <NavItem to="/diagnosis" icon={<Icons.Box size={18}/>} label="3D Guided Diagnosis" active={path.startsWith('/diagnosis')} />
            </div>
          </div>
          
           <div>
            <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Administration</div>
            <div className="space-y-1">
               <NavItem to="/admin" icon={<Icons.Settings size={18}/>} label="Admin" active={path === '/admin'} />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
           <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                <Icons.Box className="text-blue-600" size={18}/>
                <span className="text-sm font-medium text-gray-700">TestBench Factory Inc.</span>
                <Icons.ChevronDown className="text-gray-400" size={14} />
              </div>
              <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                <Icons.MapPin className="text-gray-500" size={16} />
                <span className="text-sm font-medium text-gray-700">Main Plant</span>
                <Icons.ChevronDown className="text-gray-400" size={14} />
              </div>
           </div>

           <div className="flex items-center gap-4">
             <button className="text-gray-400 hover:text-gray-600 transition-colors"><Icons.Filter size={20}/></button>
             <button className="text-gray-400 hover:text-gray-600 relative transition-colors">
               <Icons.Bell size={20}/>
               <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center font-bold">3</span>
             </button>
             <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-medium">
                  <Icons.User size={16}/>
                </div>
                <div className="hidden md:block">
                  <div className="text-sm font-medium text-gray-800">Hicham.ELHADRAOUI</div>
                  <div className="text-xs text-gray-500">Operator</div>
                </div>
             </div>
           </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-gray-50">
           {children}
        </main>

        {/* Cognitive Agent Widget */}
        <CognitiveAssistant />
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/components" element={<ComponentsSensors />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/maintenance" element={<Maintenance />} />
          <Route path="/data" element={<DataIO />} />
          <Route path="/training" element={<Training />} />
          <Route path="/inference" element={<Inference />} />
          <Route path="/diagnosis" element={<Diagnosis />} />
          <Route path="/diagnosis/main-axle" element={<DiagnosisStep />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<div className="p-10 text-center text-gray-500">Page under construction</div>} />
        </Routes>
      </AppLayout>
    </Router>
  );
};

export default App;