import React, { useState, useEffect } from 'react';
import { Icons } from '../components/Icons';

interface WorkOrder {
    id: string;
    title: string;
    assignee: string;
    priority: 'High' | 'Medium' | 'Low';
    status: 'Open' | 'In Progress' | 'Completed';
    due: string;
}

const initialWorkOrders: WorkOrder[] = [
    { id: 'WO-101', title: 'Lubricate Main Bearing', assignee: 'H. Elhadraoui', priority: 'High', status: 'Open', due: '2h' },
    { id: 'WO-102', title: 'Inspect Gearbox Seals', assignee: 'Team A', priority: 'Medium', status: 'In Progress', due: '4h' },
];

const StatCard: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
  color?: string;
}> = ({ label, value, icon, color='text-blue-600' }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
    <div className={color}>
      {icon}
    </div>
    <div>
      <div className="text-xs text-gray-400 font-medium mb-1">{label}</div>
      <div className="text-2xl font-bold text-gray-800">{value}</div>
    </div>
  </div>
);

const Maintenance: React.FC = () => {
  const [rul, setRul] = useState(10.5); // Hours
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  
  // Stats
  const openCount = workOrders.filter(w => w.status === 'Open').length;
  const progressCount = workOrders.filter(w => w.status === 'In Progress').length;
  const completedCount = workOrders.filter(w => w.status === 'Completed').length;

  useEffect(() => {
    const interval = setInterval(() => {
        // 1. Decrease RUL (Accelerated time: 0.1h every 5s)
        setRul(prev => Math.max(0, parseFloat((prev - 0.1).toFixed(1))));

        // 2. Randomly change WO status or add new one
        setWorkOrders(prev => {
            const rand = Math.random();
            let newOrders = [...prev];

            // Chance to complete an in-progress item
            if (rand > 0.8) {
                const idx = newOrders.findIndex(w => w.status === 'In Progress');
                if (idx !== -1) newOrders[idx] = { ...newOrders[idx], status: 'Completed' };
            }
            // Chance to start an open item
            else if (rand > 0.6) {
                 const idx = newOrders.findIndex(w => w.status === 'Open');
                 if (idx !== -1) newOrders[idx] = { ...newOrders[idx], status: 'In Progress' };
            }
            // Chance to create new item if low on work
            else if (rand < 0.2 && newOrders.filter(w => w.status !== 'Completed').length < 3) {
                 newOrders.push({
                     id: `WO-${100 + Math.floor(Math.random()*900)}`,
                     title: 'Routine Inspection',
                     assignee: 'Unassigned',
                     priority: 'Low',
                     status: 'Open',
                     due: '24h'
                 });
            }

            return newOrders;
        });

    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-start">
        <div className="flex flex-col space-y-2">
          <h1 className="text-2xl font-bold text-gray-800">Maintenance Sessions</h1>
          <p className="text-gray-500">Manage work orders and maintenance schedules</p>
        </div>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors">
          <Icons.Plus size={16} /> New Work Order
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Open" value={openCount.toString()} icon={<Icons.Calendar size={24} />} color="text-amber-500" />
        <StatCard label="In Progress" value={progressCount.toString()} icon={<Icons.Wrench size={24} />} color="text-blue-500" />
        <StatCard label="Completed" value={completedCount.toString()} icon={<Icons.CheckCircle size={24} />} color="text-green-500" />
        <StatCard label="RUL Estimate" value={`${rul}h`} icon={<Icons.Clock size={24} />} color={rul < 5 ? 'text-red-500' : 'text-purple-500'} />
      </div>

      {/* RUL Bar */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-4">
           <Icons.AlertTriangle className={rul < 5 ? "text-red-500" : "text-gray-700"} size={20} />
           <h2 className="text-lg font-semibold text-gray-800">Remaining Useful Life (RUL)</h2>
           <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded ml-auto animate-pulse">Live Prediction</span>
        </div>
        
        <div className="flex justify-between items-center text-sm mb-2">
          <span className="text-gray-700 font-medium">Estimated Time Before Failure</span>
          <span className={`font-mono font-bold ${rul < 5 ? 'text-red-600' : 'text-gray-600'}`}>{rul} hours</span>
        </div>
        <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden flex relative">
          {/* Background Gradient */}
          <div 
            className={`h-full transition-all duration-1000 ${rul < 5 ? 'bg-red-500' : rul < 20 ? 'bg-amber-500' : 'bg-green-500'}`}
            style={{ width: `${(rul / 100) * 100}%` }}
          ></div>
        </div>
        <p className="text-xs text-gray-400 mt-2">
            Based on current vibration trend analysis (Model v2.4)
        </p>
      </div>

      {/* Work Orders List */}
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex space-x-2">
            <button className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50">Work Orders</button>
            <button className="px-4 py-2 bg-gray-100 border border-transparent text-gray-500 rounded-md text-sm font-medium hover:bg-gray-200">Calendar</button>
        </div>

        {workOrders.length > 0 ? (
             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50 text-xs uppercase font-medium text-gray-500">
                        <tr>
                            <th className="px-6 py-3">ID</th>
                            <th className="px-6 py-3">Title</th>
                            <th className="px-6 py-3">Priority</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Due</th>
                            <th className="px-6 py-3">Assignee</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {workOrders.map(wo => (
                            <tr key={wo.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 font-mono text-gray-900">{wo.id}</td>
                                <td className="px-6 py-4 font-medium text-gray-900">{wo.title}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                        wo.priority === 'High' ? 'bg-red-50 text-red-600' : 
                                        wo.priority === 'Medium' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                                    }`}>
                                        {wo.priority}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                     <span className={`px-2 py-1 rounded-full text-xs font-bold border ${
                                        wo.status === 'Open' ? 'bg-white text-gray-600 border-gray-200' : 
                                        wo.status === 'In Progress' ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-green-50 text-green-600 border-green-100'
                                    }`}>
                                        {wo.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-gray-500">{wo.due}</td>
                                <td className="px-6 py-4">{wo.assignee}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
             </div>
        ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[300px] flex flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 text-green-500">
                    <Icons.CheckCircle size={64} />
                </div>
                <h3 className="text-lg font-semibold text-gray-800">No open work orders</h3>
                <p className="text-gray-500 mt-1 text-sm">All maintenance tasks are completed.</p>
            </div>
        )}
      </div>
    </div>
  );
};

export default Maintenance;