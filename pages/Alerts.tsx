import React, { useState, useEffect } from 'react';
import { Icons } from '../components/Icons';

interface Alert {
  id: string;
  severity: 'Critical' | 'Warning' | 'Info';
  message: string;
  source: string;
  time: string;
  status: 'Active' | 'Resolved';
}

const initialAlerts: Alert[] = [
  { id: '1', severity: 'Critical', message: 'Vibration threshold exceeded (4.2g)', source: 'Motor 1', time: 'Just now', status: 'Active' },
  { id: '2', severity: 'Warning', message: 'Bearing temperature elevated (72°C)', source: 'Bearing 2', time: '5 mins ago', status: 'Active' },
  { id: '3', severity: 'Info', message: 'Routine diagnostic completed', source: 'System', time: '1 hour ago', status: 'Resolved' },
];

const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>(initialAlerts);
  const [filterSeverity, setFilterSeverity] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');

  // Simulate Alert Dynamics
  useEffect(() => {
    const interval = setInterval(() => {
      setAlerts(prev => {
        const rand = Math.random();
        let newAlerts = [...prev];

        // 1. Chance to add new alert (30%)
        if (rand > 0.7) {
          const severities: Alert['severity'][] = ['Info', 'Warning', 'Critical'];
          const sev = severities[Math.floor(Math.random() * severities.length)];
          
          const messages = [
             { msg: 'Phase imbalance detected', src: 'Inverter A' },
             { msg: 'Connection timeout', src: 'Sensor Node 4' },
             { msg: 'Oil pressure drop', src: 'Gearbox' },
             { msg: 'High frequency noise', src: 'Bearing 1' },
             { msg: 'Safety door open', src: 'Enclosure' }
          ];
          const content = messages[Math.floor(Math.random() * messages.length)];
          
          const newAlert: Alert = {
            id: Date.now().toString(),
            severity: sev,
            message: content.msg,
            source: content.src,
            time: 'Just now',
            status: 'Active'
          };
          
          // Add to top
          newAlerts = [newAlert, ...newAlerts];
        }

        // 2. Chance to resolve an active alert (20%)
        if (rand < 0.2) {
           const activeIdx = newAlerts.findIndex(a => a.status === 'Active');
           if (activeIdx !== -1) {
              newAlerts[activeIdx] = { ...newAlerts[activeIdx], status: 'Resolved' };
           }
        }

        // 3. Update timestamps (simple string simulation)
        // In a real app, use dates. Here we just shift "Just now" to "1 min ago" occasionally
        if (rand > 0.5) {
            newAlerts = newAlerts.map(a => {
                if (a.time === 'Just now') return { ...a, time: '1 min ago' };
                if (a.time === '1 min ago') return { ...a, time: '5 mins ago' };
                return a;
            });
        }
        
        // Keep list size manageable
        if (newAlerts.length > 20) newAlerts.pop();

        return newAlerts;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const filteredAlerts = alerts.filter(a => {
      const matchSev = filterSeverity === 'All' || a.severity === filterSeverity;
      const matchStat = filterStatus === 'All' || a.status === filterStatus;
      return matchSev && matchStat;
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold text-gray-800">Alerts Center</h1>
        <p className="text-gray-500">Monitor and manage system alerts and notification rules</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="flex space-x-2">
            <button onClick={() => setFilterSeverity('All')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filterSeverity === 'All' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>All</button>
            <button onClick={() => setFilterSeverity('Critical')} className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors ${filterSeverity === 'Critical' ? 'bg-red-600 text-white' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}><Icons.AlertTriangle size={12}/> Critical</button>
            <button onClick={() => setFilterSeverity('Warning')} className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors ${filterSeverity === 'Warning' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'}`}><Icons.Clock size={12}/> Warning</button>
            <button onClick={() => setFilterSeverity('Info')} className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors ${filterSeverity === 'Info' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}><Icons.Activity size={12}/> Info</button>
        </div>

        <div className="flex space-x-4">
            <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-500">Status</span>
                <div className="relative">
                     <select 
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="appearance-none bg-gray-50 border border-gray-200 px-3 py-1.5 pr-8 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                     >
                        <option value="All">All</option>
                        <option value="Active">Active</option>
                        <option value="Resolved">Resolved</option>
                     </select>
                     <Icons.ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={14}/>
                </div>
            </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-6">
            <button className="pb-3 border-b-2 border-blue-500 text-blue-600 font-medium text-sm">Notifications ({filteredAlerts.length})</button>
            <button className="pb-3 border-b-2 border-transparent text-gray-500 hover:text-gray-700 font-medium text-sm">Rules</button>
        </nav>
      </div>

      {/* Content */}
      <div className="space-y-3">
        {filteredAlerts.length > 0 ? (
            filteredAlerts.map(alert => (
                <div key={alert.id} className={`bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-start gap-4 transition-all hover:shadow-md ${alert.status === 'Resolved' ? 'opacity-60' : ''}`}>
                    <div className={`p-2 rounded-lg shrink-0 ${
                        alert.severity === 'Critical' ? 'bg-red-100 text-red-600' :
                        alert.severity === 'Warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                    }`}>
                        {alert.severity === 'Critical' ? <Icons.AlertTriangle size={20}/> : 
                         alert.severity === 'Warning' ? <Icons.Clock size={20}/> : <Icons.Activity size={20}/>}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                            <h3 className="font-semibold text-gray-800 text-sm">{alert.message}</h3>
                            <span className="text-xs text-gray-400 whitespace-nowrap">{alert.time}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Source: <span className="font-medium text-gray-700">{alert.source}</span></p>
                    </div>
                    <div>
                         {alert.status === 'Active' ? (
                             <span className="px-2 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full border border-green-100">Active</span>
                         ) : (
                             <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs font-bold rounded-full border border-gray-200">Resolved</span>
                         )}
                    </div>
                </div>
            ))
        ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 h-64 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mb-4">
                    <Icons.CheckCircle className="text-green-500" size={32} />
                </div>
                <h3 className="text-lg font-semibold text-gray-800">No alerts match your filters</h3>
                <p className="text-gray-500 mt-2 text-sm">Everything is running smoothly.</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default Alerts;