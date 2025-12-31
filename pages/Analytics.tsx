import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Icons } from '../components/Icons';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceLine } from 'recharts';

type TimeRange = '24h' | '7d' | '14d' | '30d';

const ranges: { key: TimeRange; label: string; points: number }[] = [
  { key: '24h', label: 'Last 24 hours', points: 96 }, 
  { key: '7d', label: 'Last 7 days', points: 168 },   
  { key: '14d', label: 'Last 14 days', points: 336 }, 
  { key: '30d', label: 'Last 30 days', points: 300 }, 
];

// Physics state for simulation continuity
interface SimState {
    temp: number;
    speed: number;
    vib: number;
}

const generateInitialData = (range: TimeRange, pointCount: number) => {
  const now = new Date();
  const data = [];
  
  let durationMs = 24 * 60 * 60 * 1000; // Default 24h
  if (range === '7d') durationMs = 7 * 24 * 60 * 60 * 1000;
  else if (range === '14d') durationMs = 14 * 24 * 60 * 60 * 1000;
  else if (range === '30d') durationMs = 30 * 24 * 60 * 60 * 1000;

  const intervalMs = durationMs / pointCount;
  const startTime = now.getTime() - durationMs;

  let state: SimState = { temp: 45, speed: 1750, vib: 2.1 };

  for (let i = 0; i < pointCount; i++) {
    const timestamp = startTime + (i * intervalMs);
    
    // Simulate physics evolution for history
    const targetSpeed = 1800;
    state.speed = state.speed + (targetSpeed - state.speed) * 0.1 + (Math.random() - 0.5) * 20;
    
    const targetTemp = 65 + (state.speed / 1800) * 5;
    state.temp = state.temp + (targetTemp - state.temp) * 0.05 + (Math.random() - 0.5) * 0.2;
    
    const targetVib = (state.speed / 1800) * 2.2;
    state.vib = targetVib + (Math.random() - 0.5) * 0.5;

    data.push(formatDataPoint(timestamp, state, range));
  }
  
  return { data, lastState: state };
};

const formatDataPoint = (timestamp: number, state: SimState, range: TimeRange) => {
    const dateObj = new Date(timestamp);
    let timeLabel;
    if (range === '24h') timeLabel = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    else timeLabel = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit' });

    // Derive 3 axes from base vib
    const vibX = Math.max(0, state.vib * 0.9 + (Math.random()-0.5)*0.2);
    const vibY = Math.max(0, state.vib * 1.1 + (Math.random()-0.5)*0.3);
    const vibZ = Math.max(0, state.vib * 0.7 + (Math.random()-0.5)*0.1);

    // Derived stats
    const rms = Math.sqrt((vibX**2 + vibY**2 + vibZ**2)/3);
    const peak = Math.max(vibX, vibY, vibZ) * 1.41;
    const kurtosis = 3 + (Math.random()-0.5)*0.5;

    return {
      timestamp,
      timeLabel,
      vibX: parseFloat(vibX.toFixed(2)),
      vibY: parseFloat(vibY.toFixed(2)),
      vibZ: parseFloat(vibZ.toFixed(2)),
      temp: parseFloat(state.temp.toFixed(1)),
      speed: Math.round(state.speed),
      rms: parseFloat(rms.toFixed(2)),
      peak: parseFloat(peak.toFixed(2)),
      kurtosis: parseFloat(kurtosis.toFixed(2)),
    };
};

const Analytics: React.FC = () => {
  const [selectedRange, setSelectedRange] = useState<TimeRange>('24h');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // State for Chart Data
  const [chartData, setChartData] = useState<any[]>([]);
  const simState = useRef<SimState>({ temp: 65, speed: 1750, vib: 2.2 });
  const currentRangeConfig = ranges.find(r => r.key === selectedRange)!;

  // Initialize Data on Range Change
  useEffect(() => {
    const { data, lastState } = generateInitialData(selectedRange, currentRangeConfig.points);
    setChartData(data);
    simState.current = lastState;
  }, [selectedRange, currentRangeConfig]);

  // Live Update Effect
  useEffect(() => {
    const interval = setInterval(() => {
      setChartData(prevData => {
        if (prevData.length === 0) return prevData;

        // 1. Evolve Physics State
        const currentState = simState.current;
        
        // Random Walk Logic
        // Speed fluctuates around 1800
        const speedNoise = (Math.random() - 0.5) * 15;
        let nextSpeed = currentState.speed + speedNoise;
        nextSpeed = nextSpeed + (1800 - nextSpeed) * 0.05; // Elastic pull to setpoint

        // Temp follows speed with lag
        const targetTemp = 65 + (nextSpeed/1800) * 10; // 65-75C range
        let nextTemp = currentState.temp + (targetTemp - currentState.temp) * 0.02; // High thermal inertia
        nextTemp += (Math.random() - 0.5) * 0.1; // Sensor noise

        // Vibration follows speed squared loosely + noise
        const targetVib = (nextSpeed/1800) * 2.5; 
        let nextVib = targetVib + (Math.random() - 0.5) * 0.8; // High noise
        if (nextVib < 0) nextVib = 0;

        // Update Ref
        simState.current = { speed: nextSpeed, temp: nextTemp, vib: nextVib };

        // 2. Create New Data Point
        const lastTime = prevData[prevData.length - 1].timestamp;
        // Determine time step based on range (approximate for visual smoothness)
        let timeStep = 15 * 60 * 1000; // 24h default
        if (selectedRange === '7d') timeStep = 60 * 60 * 1000;
        
        const newTime = lastTime + timeStep;
        const newPoint = formatDataPoint(newTime, simState.current, selectedRange);

        // 3. Slide Window
        return [...prevData.slice(1), newPoint];
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedRange]);
  
  if (chartData.length === 0) return <div className="p-6">Loading...</div>;

  const startTime = chartData[0].timeLabel;
  const endTime = chartData[chartData.length - 1].timeLabel;

  return (
    <div className="p-6 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex flex-col space-y-1">
            <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Trends Analysis</h1>
            <p className="text-gray-500 text-sm">Multi-signal time series analysis with live feature extraction</p>
        </div>
        
        <div className="flex space-x-3 relative z-20">
            <div className="relative">
                <button 
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 font-medium hover:bg-gray-50 bg-white shadow-sm transition-all"
                >
                    {currentRangeConfig.label} <Icons.ChevronDown size={16} className={`transition-transform text-gray-400 ${isMenuOpen ? 'rotate-180' : ''}`}/>
                </button>
                
                {isMenuOpen && (
                    <>
                        <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)}></div>
                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-100 z-20 py-2 animate-in fade-in zoom-in duration-100 ring-1 ring-black ring-opacity-5">
                            {ranges.map((range) => (
                                <button
                                    key={range.key}
                                    onClick={() => {
                                        setSelectedRange(range.key);
                                        setIsMenuOpen(false);
                                    }}
                                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 flex items-center justify-between ${selectedRange === range.key ? 'text-blue-600 font-medium bg-blue-50/50' : 'text-gray-700'}`}
                                >
                                    {range.label}
                                    {selectedRange === range.key && <Icons.CheckCircle size={16} />}
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>
            
             <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 font-medium animate-pulse">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                Live
            </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between h-24">
             <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Data Points</div>
             <div className="flex items-end gap-2">
                 <Icons.BarChart2 size={24} className="text-blue-500 mb-1"/>
                 <span className="text-3xl font-bold text-gray-900">{chartData.length}</span>
             </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between h-24">
             <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Sampling Rate</div>
             <div className="flex items-end gap-2">
                 <Icons.Clock size={24} className="text-blue-500 mb-1"/>
                 <span className="text-3xl font-bold text-gray-900">1 Hz</span>
             </div>
        </div>
         <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between h-24 relative overflow-hidden">
             <div className="flex justify-between items-start">
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Active Sensors</div>
                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200">Online</span>
             </div>
             <div className="flex items-end gap-2">
                 <span className="text-3xl font-bold text-gray-900">12</span>
             </div>
        </div>
         <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col justify-between h-24 relative overflow-hidden">
             <div className="flex justify-between items-start">
                <div className="text-xs font-medium text-gray-500 uppercase tracking-wide">Data Quality</div>
                <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200">Good</span>
             </div>
             <div className="flex items-end gap-2">
                 <span className="text-3xl font-bold text-gray-900">99.9%</span>
             </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Chart 1: Vibration */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
            <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-2">
                    <Icons.Activity className="text-blue-600" size={18}/>
                    <h3 className="font-semibold text-gray-800">Vibration Levels (mm/s)</h3>
                </div>
                <span className="text-xs text-gray-400 font-medium">Threshold 3</span>
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f3f4f6" />
                        <XAxis 
                            dataKey="timeLabel" 
                            tick={{fontSize: 10, fill: '#9ca3af'}} 
                            tickMargin={10}
                            axisLine={false}
                            tickLine={false}
                            minTickGap={30}
                        />
                        <YAxis 
                            domain={[0, 4.5]} 
                            tick={{fontSize: 10, fill: '#9ca3af'}}
                            axisLine={false}
                            tickLine={false}
                        />
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                            labelStyle={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}
                        />
                        <ReferenceLine y={3} stroke="#e5e7eb" strokeDasharray="3 3" />
                        <Line type="monotone" dataKey="vibX" stroke="#10b981" strokeWidth={2} dot={false} name="X-Axis" isAnimationActive={false} />
                        <Line type="monotone" dataKey="vibY" stroke="#f59e0b" strokeWidth={2} dot={false} name="Y-Axis" isAnimationActive={false} />
                        <Line type="monotone" dataKey="vibZ" stroke="#8b5cf6" strokeWidth={2} dot={false} name="Z-Axis" isAnimationActive={false} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                    </LineChart>
                </ResponsiveContainer>
            </div>
             <div className="flex justify-between text-[10px] text-gray-400 mt-2 px-1 font-mono">
                <span>{startTime}</span>
                <span>{endTime}</span>
            </div>
        </div>

        {/* Chart 2: Temperature */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
             <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-2">
                    <Icons.Thermometer className="text-blue-600" size={18}/>
                    <h3 className="font-semibold text-gray-800">Temperature (C)</h3>
                </div>
                <span className="text-xs text-gray-400 font-medium">Threshold 75</span>
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                         <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f3f4f6" />
                        <XAxis 
                            dataKey="timeLabel" 
                            tick={{fontSize: 10, fill: '#9ca3af'}} 
                            tickMargin={10}
                            axisLine={false}
                            tickLine={false}
                            minTickGap={30}
                        />
                        <YAxis domain={[15, 90]} tick={{fontSize: 10, fill: '#9ca3af'}} axisLine={false} tickLine={false}/>
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                            labelStyle={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}
                        />
                        <ReferenceLine y={75} stroke="#e5e7eb" strokeDasharray="3 3" />
                        <Line type="monotone" dataKey="temp" stroke="#0ea5e9" strokeWidth={2} dot={false} name="Bearing Temp." isAnimationActive={false} />
                         <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                    </LineChart>
                </ResponsiveContainer>
            </div>
             <div className="flex justify-between text-[10px] text-gray-400 mt-2 px-1 font-mono">
                <span>{startTime}</span>
                <span>{endTime}</span>
            </div>
        </div>

        {/* Chart 3: Speed */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
             <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-2">
                    <Icons.Gauge className="text-blue-600" size={18}/>
                    <h3 className="font-semibold text-gray-800">Speed (RPM)</h3>
                </div>
                <span className="text-xs text-gray-400 font-medium">Threshold 1900</span>
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                         <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f3f4f6" />
                        <XAxis 
                            dataKey="timeLabel" 
                            tick={{fontSize: 10, fill: '#9ca3af'}} 
                            tickMargin={10}
                            axisLine={false}
                            tickLine={false}
                            minTickGap={30}
                        />
                        <YAxis domain={[0, 2000]} tick={{fontSize: 10, fill: '#9ca3af'}} axisLine={false} tickLine={false}/>
                        <Tooltip 
                             contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                             labelStyle={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}
                        />
                        <ReferenceLine y={1900} stroke="#e5e7eb" strokeDasharray="3 3" />
                        <Line type="monotone" dataKey="speed" stroke="#ef4444" strokeWidth={2} dot={false} name="RPM" isAnimationActive={false} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
             <div className="flex justify-between text-[10px] text-gray-400 mt-2 px-1 font-mono">
                <span>{startTime}</span>
                <span>{endTime}</span>
            </div>
        </div>

        {/* Chart 4: Statistical Features */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
             <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-2">
                    <Icons.BarChart2 className="text-blue-600" size={18}/>
                    <h3 className="font-semibold text-gray-800">Statistical Features</h3>
                </div>
            </div>
            <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={true} horizontal={true} stroke="#f3f4f6" />
                        <XAxis 
                            dataKey="timeLabel" 
                            tick={{fontSize: 10, fill: '#9ca3af'}} 
                            tickMargin={10}
                            axisLine={false}
                            tickLine={false}
                            minTickGap={30}
                        />
                        <YAxis hide domain={[0, 6]} />
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                            labelStyle={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}
                        />
                        <Line type="monotone" dataKey="rms" stroke="#3b82f6" strokeWidth={2} dot={false} name="RMS" isAnimationActive={false} />
                        <Line type="monotone" dataKey="kurtosis" stroke="#0ea5e9" strokeWidth={2} dot={false} name="Kurtosis" isAnimationActive={false} />
                        <Line type="monotone" dataKey="peak" stroke="#f59e0b" strokeWidth={2} dot={false} name="Peak" isAnimationActive={false} />
                         <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                    </LineChart>
                </ResponsiveContainer>
            </div>
             <div className="flex justify-between text-[10px] text-gray-400 mt-2 px-1 font-mono">
                <span>{startTime}</span>
                <span>{endTime}</span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;