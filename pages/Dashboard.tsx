import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Icons } from '../components/Icons';
import CircularProgress from '../components/CircularProgress';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { saveImageToDB, loadImageFromDB } from '../utils/imageDB';

// --- Types ---
interface ComponentData {
  id: string;
  name: string;
  status: 'Healthy' | 'Warning' | 'Critical';
  health: number;
  temp: number;
  vib: number;
  sensors: number;
  faults: number;
}

interface MetricData {
  value: number;
  trend: number;
  status: 'healthy' | 'warning' | 'critical';
}

// --- Initial Data Generation ---
const generateInitialComponents = (): ComponentData[] => [
  { id: 'm1', name: 'Primary Motor', status: 'Healthy', health: 87, temp: 67.2, vib: 2.34, sensors: 4, faults: 0 },
  { id: 'rg', name: 'Reduction Gear', status: 'Warning', health: 72, temp: 78.5, vib: 4.21, sensors: 6, faults: 1 },
  { id: 'b1', name: 'Bearing #1 (Drive)', status: 'Healthy', health: 91, temp: 65.8, vib: 1.89, sensors: 3, faults: 0 },
  { id: 'b2', name: 'Bearing #2 (Non-D)', status: 'Healthy', health: 84, temp: 72.1, vib: 3.12, sensors: 3, faults: 0 },
  { id: 'a1', name: 'Axle #1', status: 'Warning', health: 76, temp: 69.3, vib: 2.85, sensors: 2, faults: 1 },
  { id: 'a2', name: 'Axle #2', status: 'Healthy', health: 88, temp: 71.8, vib: 2.67, sensors: 2, faults: 0 },
];

const initialChartData = [
  { name: '10:00', value: 2.1 },
  { name: '10:05', value: 2.4 },
  { name: '10:10', value: 2.2 },
  { name: '10:15', value: 2.8 },
  { name: '10:20', value: 2.3 },
  { name: '10:25', value: 2.5 },
  { name: '10:30', value: 2.1 },
];

const MetricCard: React.FC<{
  title: string;
  value: string;
  unit: string;
  status: 'healthy' | 'warning' | 'critical';
  trend: string;
}> = ({ title, value, unit, status, trend }) => {
  // Generate historic data based on current value to create a "live" sparkline effect
  const bars = useMemo(() => {
    const barCount = 20; 
    const baseVal = parseFloat(value);
    
    return Array.from({ length: barCount }, (_, i) => {
      // Create a wave-like pattern with noise centered around the current value
      const noise = (Math.random() - 0.5) * (baseVal * 0.2);
      // Older bars (left) are slightly more random, newest (right) is closer to current value
      let h = baseVal + noise;
      
      // Normalize for display height (0-100%)
      // Assuming max display range is roughly 1.5x base value
      let percent = (h / (baseVal * 1.5)) * 100;
      return Math.min(100, Math.max(10, percent));
    });
  }, [value, title]); // Re-generate bars when value updates

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col justify-between h-48 transition-all duration-500">
      <div>
        <span className="text-gray-500 text-sm font-medium">{title}</span>
        <div className="mt-2 flex items-baseline space-x-1">
          <span className="text-3xl font-bold text-gray-800 transition-all duration-500">{value}</span>
          <span className="text-gray-500">{unit}</span>
        </div>
        <div className="mt-2">
          <span className={`px-2 py-1 text-xs rounded-full font-medium transition-colors duration-500 ${
            status === 'warning' ? 'bg-amber-100 text-amber-700' : 
            status === 'critical' ? 'bg-red-100 text-red-700' :
            'bg-green-100 text-green-700'
          }`}>
            {status.toUpperCase()}
          </span>
        </div>
      </div>
      
      <div>
         <div className="text-xs text-gray-400 mb-2 flex items-center gap-1">
            <Icons.TrendingUp size={12}/>
            {trend}
         </div>
         {/* Small historic histogram */}
         <div className="flex items-end gap-[3px] h-8 w-32">
            {bars.map((h, i) => (
               <div 
                 key={i} 
                 className={`flex-1 rounded-t-[1px] opacity-80 transition-all duration-500 ${
                    status === 'critical' ? 'bg-red-400' : 
                    status === 'warning' ? 'bg-amber-400' : 'bg-blue-400'
                 }`}
                 style={{ height: `${h}%` }} 
               ></div>
            ))}
         </div>
      </div>
    </div>
  );
};

const Dashboard: React.FC = () => {
  // --- State ---
  const [components, setComponents] = useState<ComponentData[]>(generateInitialComponents());
  const [chartData, setChartData] = useState(initialChartData);
  const [testBenchImage, setTestBenchImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const TEST_BENCH_KEY = 'dashboard_test_bench';

  // --- Derived Global Metrics State (updated by effect) ---
  const [globalMetrics, setGlobalMetrics] = useState<{
    vib: MetricData;
    temp: MetricData;
    voltage: MetricData;
    current: MetricData;
  }>({
    vib: { value: 2.3, trend: 0, status: 'warning' },
    temp: { value: 67, trend: 0, status: 'healthy' },
    voltage: { value: 299, trend: 0, status: 'healthy' },
    current: { value: 43.6, trend: 0, status: 'warning' },
  });

  const [gauges, setGauges] = useState({
    healthIndex: 92,
    powerKw: 4.73,
    activeFaults: 1,
    rulHrs: 950,
    affectedCount: 3
  });

  // --- Load Image ---
  useEffect(() => {
    loadImageFromDB(TEST_BENCH_KEY).then((img) => {
      if (img) setTestBenchImage(img);
    });
  }, []);

  // --- Simulation Engine ---
  useEffect(() => {
    const interval = setInterval(() => {
      setComponents(prevComps => {
        // 1. Evolve Components (Random Walk with Physics Constraints)
        const newComps = prevComps.map(comp => {
          // Physics: Temp changes slowly, Vib changes fast
          const tempDelta = (Math.random() - 0.45) * 0.8; // Slight tendency to heat up
          let newTemp = Math.max(20, Math.min(120, comp.temp + tempDelta));
          
          const vibDelta = (Math.random() - 0.5) * 0.4;
          let newVib = Math.max(0, Math.min(10, comp.vib + vibDelta));

          // Calculate Health based on Vib & Temp
          // Base health 100, penalized by excess vib (>1.5) and temp (>60)
          const vibPenalty = Math.max(0, (newVib - 1.5) * 15);
          const tempPenalty = Math.max(0, (newTemp - 60) * 0.5);
          let newHealth = Math.max(0, Math.min(100, 100 - vibPenalty - tempPenalty));

          // Determine Status
          let newStatus: 'Healthy' | 'Warning' | 'Critical' = 'Healthy';
          let faults = 0;
          if (newVib > 4.5 || newTemp > 85) {
             newStatus = 'Critical';
             faults = 1;
          } else if (newVib > 2.5 || newTemp > 75) {
             newStatus = 'Warning';
          }

          return {
            ...comp,
            temp: parseFloat(newTemp.toFixed(1)),
            vib: parseFloat(newVib.toFixed(2)),
            health: Math.round(newHealth),
            status: newStatus,
            faults: faults
          };
        });

        // 2. Derive Global Metrics from Components to maintain coherence
        const maxVib = Math.max(...newComps.map(c => c.vib));
        const avgTemp = newComps.reduce((acc, c) => acc + c.temp, 0) / newComps.length;
        
        // Voltage and Current simulated globally with some correlation to vibration (load)
        // If vibration is high, maybe load is high?
        const loadFactor = maxVib / 2.5; 
        const newVoltage = 300 + (Math.random() - 0.5) * 2; // Stable grid
        const newCurrent = 40 * loadFactor + (Math.random() - 0.5) * 1; 

        setGlobalMetrics(prev => ({
          vib: { 
              value: maxVib, 
              trend: parseFloat((maxVib - prev.vib.value).toFixed(2)), 
              status: maxVib > 4.5 ? 'critical' : maxVib > 2.5 ? 'warning' : 'healthy' 
          },
          temp: { 
              value: parseFloat(avgTemp.toFixed(1)), 
              trend: parseFloat((avgTemp - prev.temp.value).toFixed(1)), 
              status: avgTemp > 75 ? 'warning' : 'healthy' 
          },
          voltage: { 
              value: parseFloat(newVoltage.toFixed(0)), 
              trend: parseFloat((newVoltage - prev.voltage.value).toFixed(1)), 
              status: 'healthy' 
          },
          current: { 
              value: parseFloat(newCurrent.toFixed(1)), 
              trend: parseFloat((newCurrent - prev.current.value).toFixed(1)), 
              status: newCurrent > 50 ? 'warning' : 'healthy' 
          }
        }));

        // 3. Update Global Gauges
        const avgHealth = newComps.reduce((acc, c) => acc + c.health, 0) / newComps.length;
        const totalFaults = newComps.reduce((acc, c) => acc + c.faults, 0);
        const powerCalc = (newVoltage * newCurrent * 1.732 * 0.85) / 1000; // 3-phase power calc approx
        const affected = newComps.filter(c => c.status !== 'Healthy').length;

        setGauges({
            healthIndex: Math.round(avgHealth),
            powerKw: parseFloat(powerCalc.toFixed(2)),
            activeFaults: totalFaults,
            rulHrs: Math.round(950 * (avgHealth / 100)), // Decay RUL with health
            affectedCount: affected
        });

        // 4. Update Chart Data (Shift and Push)
        setChartData(prevChart => {
            const nextTime = new Date();
            const timeLabel = nextTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            const newData = [...prevChart.slice(1), { name: timeLabel, value: maxVib }];
            return newData;
        });

        return newComps;
      });
    }, 5000); // 5 Seconds Interval

    return () => clearInterval(interval);
  }, []);

  const handleNewImage = async (file: File) => {
    try {
      const base64 = await saveImageToDB(TEST_BENCH_KEY, file);
      setTestBenchImage(base64);
    } catch (e) {
      console.error("Failed to save image", e);
      alert("Failed to save image.");
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleNewImage(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleNewImage(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold text-gray-800">System Overview</h1>
        <p className="text-gray-500">Real-time monitoring of vibration test bench performance</p>
      </div>

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <MetricCard 
          title="Max Vibration" 
          value={globalMetrics.vib.value.toFixed(2)} 
          unit="mm/s" 
          status={globalMetrics.vib.status} 
          trend={globalMetrics.vib.trend > 0 ? `+${globalMetrics.vib.trend}` : `${globalMetrics.vib.trend}`}
        />
        <MetricCard 
          title="Avg Temperature" 
          value={globalMetrics.temp.value.toFixed(1)} 
          unit="°C" 
          status={globalMetrics.temp.status} 
          trend={globalMetrics.temp.trend > 0 ? `+${globalMetrics.temp.trend}°` : `${globalMetrics.temp.trend}°`}
        />
        <MetricCard 
          title="Grid Voltage" 
          value={globalMetrics.voltage.value.toFixed(0)} 
          unit="V" 
          status={globalMetrics.voltage.status} 
          trend={`${globalMetrics.voltage.trend}V`}
        />
        <MetricCard 
          title="Total Current" 
          value={globalMetrics.current.value.toFixed(1)} 
          unit="A" 
          status={globalMetrics.current.status} 
          trend={`${globalMetrics.current.trend}A`}
        />

        {/* Image Card */}
        <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 h-48 flex flex-col">
          <div className="flex justify-between items-center mb-2 px-2">
             <span className="text-xs font-medium text-blue-600 flex items-center gap-1">
               <Icons.Activity size={12}/> Test Bench
             </span>
             <button onClick={() => fileInputRef.current?.click()} className="text-gray-400 hover:text-blue-500">
                <Icons.Upload size={14}/>
             </button>
          </div>
          <div 
            className="flex-1 bg-gray-50 rounded-lg overflow-hidden relative cursor-pointer group"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*" 
                onChange={handleFileSelect}
            />
            <img 
                src={testBenchImage || "https://picsum.photos/400/300?grayscale"} 
                alt="Machine" 
                className="w-full h-full object-cover opacity-90 transition-opacity group-hover:opacity-70" 
            />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                 <span className="bg-white/90 text-gray-700 text-xs px-2 py-1 rounded shadow-sm font-medium pointer-events-none">
                    Drop to replace
                 </span>
            </div>
          </div>
        </div>
      </div>

      {/* Health Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
          <span className="text-sm text-gray-500 mb-4">Health Index</span>
          <CircularProgress 
              value={gauges.healthIndex} 
              label="%" 
              subLabel={gauges.healthIndex > 90 ? 'Healthy' : gauges.healthIndex > 70 ? 'Warning' : 'Critical'} 
              color={gauges.healthIndex > 90 ? 'healthy' : gauges.healthIndex > 70 ? 'warning' : 'critical'} 
          />
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
          <span className="text-sm text-gray-500 mb-4">Power Usage</span>
          <CircularProgress 
              value={Math.min(100, Math.round((gauges.powerKw / 7) * 100))} // Assuming 7kW max
              label="%" 
              subLabel="Load" 
              color="warning" 
          />
          <div className="mt-1 text-xs text-gray-400 font-mono">{gauges.powerKw} kW</div>
        </div>
         <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
          <span className="text-sm text-gray-500 mb-4">Active Faults</span>
          <CircularProgress 
              value={Math.min(100, gauges.activeFaults * 25)} 
              label="" 
              subLabel={gauges.activeFaults > 0 ? 'Alert' : 'Clean'} 
              color={gauges.activeFaults > 0 ? 'critical' : 'healthy'} 
          />
          <div className="mt-1 text-xs text-red-500 font-medium">{gauges.activeFaults} alert(s)</div>
        </div>
         <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
          <span className="text-sm text-gray-500 mb-4">RUL Prediction</span>
          <CircularProgress 
              value={Math.round((gauges.rulHrs / 1000) * 100)} 
              label="%" 
              subLabel="Est." 
              color={gauges.rulHrs < 24 ? 'critical' : 'healthy'} 
          />
          <div className="mt-1 text-xs text-gray-400">{gauges.rulHrs} hrs</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
          <span className="text-sm text-gray-500 mb-4">Affected</span>
          <CircularProgress 
              value={Math.round((gauges.affectedCount / components.length) * 100)} 
              label="%" 
              subLabel="Assets" 
              color="critical" 
          />
          <div className="mt-1 text-xs text-red-500 font-medium">{gauges.affectedCount} of {components.length}</div>
        </div>
      </div>

      {/* Component Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {components.map((comp) => (
            <div key={comp.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 transition-all duration-300">
                <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center space-x-2">
                        <Icons.Activity className={comp.status === 'Healthy' ? 'text-blue-500' : comp.status === 'Warning' ? 'text-amber-500' : 'text-red-500'} size={18} />
                        <span className="font-medium text-gray-800">{comp.name}</span>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full transition-colors duration-300 ${
                        comp.status === 'Healthy' ? 'text-green-600 bg-green-50' : 
                        comp.status === 'Warning' ? 'text-amber-600 bg-amber-50' : 'text-red-600 bg-red-50'
                    }`}>
                        {comp.status}
                    </span>
                </div>
                <div className="flex justify-between items-end mb-4">
                    <div>
                        <div className="text-xs text-gray-400">Health</div>
                        <div className="text-2xl font-bold text-gray-800 transition-all">{comp.health}%</div>
                    </div>
                    <div className="text-right">
                        <div className="text-xs text-gray-400">Temp</div>
                        <div className={`font-medium transition-colors ${comp.temp > 75 ? 'text-amber-600' : 'text-gray-700'}`}>{comp.temp}°C</div>
                    </div>
                    <div className="text-right">
                        <div className="text-xs text-gray-400">Vibration</div>
                        <div className={`font-medium transition-colors ${comp.vib > 2.5 ? 'text-amber-600' : 'text-gray-700'}`}>{comp.vib} mm/s</div>
                    </div>
                </div>
                <div className="flex justify-between text-xs text-gray-400 border-t border-gray-50 pt-2">
                    <span>{comp.sensors} sensors</span>
                    <span className={`flex items-center gap-1 ${comp.faults > 0 ? 'text-red-500 font-bold' : ''}`}>
                        {comp.faults > 0 ? <Icons.AlertTriangle size={12}/> : <Icons.CheckCircle size={12}/>} 
                        {comp.faults > 0 ? `${comp.faults} fault` : 'No faults'}
                    </span>
                </div>
            </div>
        ))}
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div className="flex flex-col">
              <span className="font-bold text-gray-800 flex items-center gap-2"><Icons.Activity size={18} className="text-blue-500"/> Live Vibration Trend (Global Max)</span>
            </div>
             <div className="flex space-x-2">
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-100 animate-pulse">
                    Live Update (5s)
                </span>
             </div>
          </div>
          <div className="flex-1 min-h-[200px] flex items-center justify-center bg-gray-50 rounded-lg relative overflow-hidden">
             <div className="absolute inset-0 pt-4">
               <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={globalMetrics.vib.status === 'critical' ? '#ef4444' : '#3b82f6'} stopOpacity={0.1}/>
                        <stop offset="95%" stopColor={globalMetrics.vib.status === 'critical' ? '#ef4444' : '#3b82f6'} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                   <Area 
                       type="monotone" 
                       dataKey="value" 
                       stroke={globalMetrics.vib.status === 'critical' ? '#ef4444' : '#3b82f6'} 
                       strokeWidth={2} 
                       fillOpacity={1} 
                       fill="url(#colorVal)" 
                       isAnimationActive={true}
                       animationDuration={1000}
                   />
                   <XAxis dataKey="name" hide />
                   <YAxis domain={[0, 'auto']} hide />
                   <Tooltip />
                 </AreaChart>
               </ResponsiveContainer>
             </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
           <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-gray-800 flex items-center gap-2"><Icons.AlertTriangle size={18} className="text-gray-700"/> Recent Alerts</span>
           </div>
           
           <div className="space-y-3">
             {gauges.activeFaults > 0 && (
                <div className="p-3 bg-red-50 border-l-4 border-red-500 rounded-r-md animate-in fade-in slide-in-from-right-2">
                    <div className="flex justify-between items-start">
                        <span className="text-sm font-medium text-gray-800">Critical Threshold Exceeded</span>
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">System</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Just now</div>
                </div>
             )}

             <div className="p-3 bg-amber-50 border-l-4 border-amber-500 rounded-r-md">
               <div className="flex justify-between items-start">
                 <span className="text-sm font-medium text-gray-800">Bearing temperature elevated</span>
                 <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">Bearing #2</span>
               </div>
               <div className="text-xs text-gray-500 mt-1">2 minutes ago</div>
             </div>

             <div className="p-3 bg-blue-50 border-l-4 border-blue-500 rounded-r-md">
               <div className="flex justify-between items-start">
                 <span className="text-sm font-medium text-gray-800">Routine maintenance completed</span>
                 <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">Gearbox</span>
               </div>
               <div className="text-xs text-gray-500 mt-1">1 hour ago</div>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;