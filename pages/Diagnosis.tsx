import React from 'react';
import { Icons } from '../components/Icons';
import { Link } from 'react-router-dom';

const DiagnosisCard: React.FC<{
  name: string;
  icon: React.ReactNode;
  available: boolean;
  planned: boolean;
  to?: string;
  primary?: boolean;
}> = ({ name, icon, available, planned, to, primary }) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between h-full">
        <div>
            <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-blue-50 rounded-lg text-blue-500">
                    {icon}
                </div>
                <h3 className="font-semibold text-lg text-gray-800">{name}</h3>
            </div>
            
            <div className="space-y-3 mb-6">
                <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Diagnosis:</span>
                    {available ? 
                        <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full flex items-center gap-1"><Icons.CheckCircle size={10}/> Available</span> :
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full flex items-center gap-1"><Icons.Clock size={10}/> Planned</span>
                    }
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Disassembly/Assembly:</span>
                     <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full flex items-center gap-1"><Icons.Clock size={10}/> Planned</span>
                </div>
            </div>
        </div>

        {to ? (
          <Link to={to} className={`w-full py-2.5 rounded-lg text-sm font-medium text-center transition-colors ${primary ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {primary ? "Open Guided Session" : "Open Diagnosis"}
          </Link>
        ) : (
             <button className={`w-full py-2.5 rounded-lg text-sm font-medium text-center transition-colors ${available ? 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50' : 'bg-gray-50 text-gray-400 cursor-not-allowed border border-gray-100'}`}>
              Open Diagnosis
          </button>
        )}
    </div>
  );
};

const Diagnosis: React.FC = () => {
  return (
    <div className="p-6 space-y-6">
       <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold text-gray-800">3D Guided Diagnosis</h1>
        <p className="text-gray-500">Diagnostics and Disassembly Assembly Status</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <DiagnosisCard name="Motor 1" icon={<Icons.Box size={24}/>} available={true} planned={true} />
        <DiagnosisCard name="Motor 2" icon={<Icons.Box size={24}/>} available={true} planned={true} />
        <DiagnosisCard name="Bearing 1" icon={<Icons.RefreshCw size={24}/>} available={true} planned={true} />
        
        <DiagnosisCard name="Bearing 2" icon={<Icons.RefreshCw size={24}/>} available={true} planned={true} />
        <DiagnosisCard name="Main Axle" icon={<Icons.Settings size={24}/>} available={true} planned={true} to="/diagnosis/main-axle" primary={true} />
        <DiagnosisCard name="Reducer" icon={<Icons.Settings size={24}/>} available={false} planned={true} />

        <DiagnosisCard name="Controllers" icon={<Icons.Zap size={24}/>} available={true} planned={true} />
        <DiagnosisCard name="Power Supply" icon={<Icons.Zap size={24}/>} available={true} planned={true} />
      </div>
    </div>
  );
};

export default Diagnosis;