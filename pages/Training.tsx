import React, { useState, useEffect } from 'react';
import { Icons } from '../components/Icons';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const StatCard: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
}> = ({ label, value, icon }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
    <div className="text-blue-600">
      {icon}
    </div>
    <div>
      <div className="text-xs text-gray-400 font-medium mb-1">{label}</div>
      <div className="text-2xl font-bold text-gray-800">{value}</div>
    </div>
  </div>
);

const Training: React.FC = () => {
  const [epoch, setEpoch] = useState(1);
  const [accuracy, setAccuracy] = useState(78.5);
  const [loss, setLoss] = useState(0.45);
  const [metricsHistory, setMetricsHistory] = useState<{epoch: number, acc: number, loss: number}[]>([]);

  useEffect(() => {
    // Initial history
    const initialHist = Array.from({length: 10}, (_, i) => ({
        epoch: i, 
        acc: 60 + i * 1.5 + Math.random(), 
        loss: 0.8 - i * 0.03 + Math.random()*0.01 
    }));
    setMetricsHistory(initialHist);
    setEpoch(10);
    setAccuracy(initialHist[9].acc);
    setLoss(initialHist[9].loss);

    const interval = setInterval(() => {
        setEpoch(e => e + 1);
        
        // Simulate Learning Curve
        setAccuracy(prev => {
            const increment = (95 - prev) * 0.05 * Math.random();
            return Math.min(99.9, prev + increment);
        });

        setLoss(prev => {
            const decrement = (prev - 0.01) * 0.05 * Math.random();
            return Math.max(0.001, prev - decrement);
        });

        setMetricsHistory(prev => {
            const last = prev[prev.length - 1];
            // Calc new values based on state logic above essentially, but we need consistency
            // We use the state setters for UI, but calculate for graph here
            const newAcc = Math.min(99.9, last.acc + (95 - last.acc) * 0.05 * Math.random());
            const newLoss = Math.max(0.001, last.loss - (last.loss - 0.01) * 0.05 * Math.random());
            
            const newHist = [...prev, { epoch: last.epoch + 1, acc: parseFloat(newAcc.toFixed(2)), loss: parseFloat(newLoss.toFixed(4)) }];
            if (newHist.length > 30) newHist.shift(); // Keep window size
            return newHist;
        });

    }, 2000); // Fast updates for demo

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-start">
        <div className="flex flex-col space-y-2">
          <h1 className="text-2xl font-bold text-gray-800">Training Sessions</h1>
          <p className="text-gray-500">Real-time model training monitor</p>
        </div>
        <button className="bg-gray-100 text-gray-400 cursor-not-allowed px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
          <Icons.Play size={16} fill="currentColor" /> Training Active
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Current Epoch" value={`#${epoch}`} icon={<Icons.Layers size={24} />} />
        <StatCard label="Status" value="Learning..." icon={<Icons.RefreshCw size={24} className="animate-spin text-blue-500"/>} />
        <StatCard label="Current Loss" value={loss.toFixed(4)} icon={<Icons.TrendingUp size={24} className="text-red-500 transform rotate-180"/>} />
        <StatCard label="Validation Accuracy" value={`${accuracy.toFixed(2)}%`} icon={<Icons.ShieldCheck size={24} className="text-green-500"/>} />
      </div>

      {/* Graphs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
             <h3 className="text-gray-700 font-semibold mb-4">Accuracy Curve</h3>
             <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metricsHistory}>
                        <defs>
                            <linearGradient id="colorAcc" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6"/>
                        <XAxis dataKey="epoch" hide/>
                        <YAxis domain={['auto', 'auto']} tick={{fontSize: 10}}/>
                        <Tooltip />
                        <Area type="monotone" dataKey="acc" stroke="#10b981" fillOpacity={1} fill="url(#colorAcc)" isAnimationActive={false} />
                    </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
             <h3 className="text-gray-700 font-semibold mb-4">Loss Curve</h3>
             <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metricsHistory}>
                         <defs>
                            <linearGradient id="colorLoss" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.1}/>
                                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6"/>
                        <XAxis dataKey="epoch" hide/>
                        <YAxis domain={['auto', 'auto']} tick={{fontSize: 10}}/>
                        <Tooltip />
                        <Area type="monotone" dataKey="loss" stroke="#ef4444" fillOpacity={1} fill="url(#colorLoss)" isAnimationActive={false} />
                    </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
      </div>
    </div>
  );
};

export default Training;