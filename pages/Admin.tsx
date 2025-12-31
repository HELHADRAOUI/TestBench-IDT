import React from 'react';
import { Icons } from '../components/Icons';

const AdminCard: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}> = ({ title, subtitle, icon }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center hover:shadow-md transition-shadow cursor-pointer group">
    <div className="p-4 bg-white border-2 border-dashed border-gray-200 rounded-full mb-4 text-blue-600 group-hover:border-blue-500 group-hover:bg-blue-50 transition-colors">
      {icon}
    </div>
    <div className="mb-2">
      <Icons.MoreHorizontal className="text-gray-400" size={20} />
    </div>
    <h3 className="font-semibold text-gray-800 mb-1">{title}</h3>
    <p className="text-xs text-gray-500 max-w-[120px]">{subtitle}</p>
  </div>
);

const Admin: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold text-gray-800">Admin Console</h1>
        <p className="text-gray-500">System overview and administration</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <AdminCard title="Assets" subtitle="3D models and assets" icon={<Icons.Layers size={24}/>} />
        <AdminCard title="Pipelines" subtitle="Data processing pipelines" icon={<Icons.Database size={24}/>} />
        <AdminCard title="Users" subtitle="Active system users" icon={<Icons.Users size={24}/>} />
        <AdminCard title="Events" subtitle="Diagnostic events" icon={<Icons.Activity size={24}/>} />
        <AdminCard title="Models" subtitle="AI/ML models" icon={<Icons.BrainCircuit size={24}/>} />
        <AdminCard title="Trainings" subtitle="Model training runs" icon={<Icons.Zap size={24}/>} />
        <AdminCard title="Inference" subtitle="Active inference sessions" icon={<Icons.Activity size={24}/>} />
      </div>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-100 min-h-[300px]">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">System Administration</h2>
        <p className="text-gray-500">User management, system configuration, and advanced settings will be available here.</p>
      </div>
    </div>
  );
};

export default Admin;