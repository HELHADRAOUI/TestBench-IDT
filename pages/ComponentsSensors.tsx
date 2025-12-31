import React, { useState, useMemo, useEffect } from 'react';
import { Icons } from '../components/Icons';
import { ResponsiveContainer, LineChart, Line, YAxis } from 'recharts';

// --- Types ---
type SensorCategory = 'Vibration' | 'Voltage' | 'Current' | 'Speed' | 'Temperature';
type SensorStatus = 'Healthy' | 'Warning' | 'Critical';

interface SensorItem {
  id: string;
  name: string;
  category: SensorCategory;
  value: number;
  unit: string;
  status: SensorStatus;
  rms?: number;
  peak?: number;
  phaseBalance?: number;
  imbalance?: number;
}

// --- Data Generation Helper ---
const generateSparklineData = (baseValue: number, category: SensorCategory, status: SensorStatus) => {
  const points = 20;
  return Array.from({ length: points }, (_, i) => {
    let val = baseValue;
    
    if (category === 'Vibration') {
      // Vibration: High frequency noise. 
      // Critical = larger amplitude spikes.
      const volatility = status === 'Critical' ? 0.5 : status === 'Warning' ? 0.25 : 0.08;
      const noise = (Math.random() - 0.5) * 2 * (baseValue * volatility);
      val += noise;
    } else if (category === 'Temperature') {
      // Temperature: Slow moving, less noise.
      // Critical might show an upward trend.
      const noise = (Math.random() - 0.5) * 0.5; // Small jitter
      const trend = status === 'Critical' ? (i * 0.2) : (Math.sin(i * 0.5) * 0.5);
      val += noise + trend;
    } else if (category === 'Voltage') {
      // Voltage: Very stable, tiny jitter.
      // 300V +/- 1V usually.
      const noise = (Math.random() - 0.5) * 2; // +/- 1V
      val += noise;
    } else if (category === 'Current') {
       // Current: Moderate jitter depending on load.
       // Critical might be higher variance or huge spikes.
       const volatility = status === 'Critical' ? 0.1 : 0.02;
       const noise = (Math.random() - 0.5) * baseValue * volatility;
       val += noise;
    } else {
       // Speed etc
       const noise = (Math.random() - 0.5) * (baseValue * 0.01);
       val += noise;
    }

    return { value: val };
  });
};

const generateSensors = (): SensorItem[] => {
  const sensors: SensorItem[] = [];

  // 1. Vibration Sensors
  const vibNames = [
    'Vib-reducteur', 'Vib2-bearing1', 'Vib1-bearing1', 
    'Vib1-axle', 'Vib1-bearing2', 'Vib2-bearing2'
  ];

  vibNames.forEach((name, i) => {
    const rand = Math.random();
    let status: SensorStatus = 'Healthy';
    let val = 0.2 + Math.random() * 0.3; // 0.2 - 0.5g (Healthy)

    if (rand > 0.85) {
      status = 'Critical';
      val = 1.5 + Math.random() * 0.8; // > 1.5g
    } else if (rand > 0.7) {
      status = 'Warning';
      val = 0.8 + Math.random() * 0.4; // 0.8 - 1.2g
    }

    sensors.push({
      id: `vib-${i}`,
      name,
      category: 'Vibration',
      value: parseFloat(val.toFixed(2)),
      unit: 'g',
      status,
      rms: parseFloat((val * 0.7).toFixed(2)),
      peak: parseFloat((val * 1.41).toFixed(2))
    });
  });

  // 2. Motor Voltages (Coherent: ~300V)
  const voltageBase = 300;
  ['V1-motor', 'V2-motor', 'V3-motor'].forEach((name, i) => {
    const val = voltageBase + (Math.random() * 4 - 2); // 298 - 302
    sensors.push({
      id: `volt-${i}`,
      name,
      category: 'Voltage',
      value: parseFloat(val.toFixed(2)),
      unit: 'V',
      status: 'Healthy',
      phaseBalance: parseFloat((99 + Math.random()).toFixed(1))
    });
  });

  // 3. Motor Currents (Coherent: ~40A)
  const currentBase = 40;
  ['I1-motor', 'I2-motor', 'I3-motor'].forEach((name, i) => {
    const isWarning = i === 1 && Math.random() > 0.7; // Occasional warning
    const val = currentBase + (Math.random() * 2 - 1) + (isWarning ? 8 : 0);
    
    sensors.push({
      id: `curr-${i}`,
      name,
      category: 'Current',
      value: parseFloat(val.toFixed(2)),
      unit: 'A',
      status: isWarning ? 'Warning' : 'Healthy',
      imbalance: parseFloat((isWarning ? 4.5 + Math.random() : 0.5 + Math.random()).toFixed(1))
    });
  });

  // 4. Speed
  sensors.push({
    id: 'speed-1',
    name: 'Main Shaft Speed',
    category: 'Speed',
    value: Math.floor(1750 + Math.random() * 20),
    unit: 'rpm',
    status: 'Healthy'
  });

  // 5. Temperature
  ['Bearing 1 Temp', 'Motor Temp', 'Gearbox Temp'].forEach((name, i) => {
    let val = 45 + Math.random() * 10; // 45 - 55 C
    let status: SensorStatus = 'Healthy';
    
    // Force one critical for demo diversity if needed
    if (name === 'Gearbox Temp' && Math.random() > 0.6) {
        val = 78 + Math.random() * 5;
        status = 'Critical';
    } else if (val > 65) {
        status = 'Warning';
    }

    sensors.push({
      id: `temp-${i}`,
      name,
      category: 'Temperature',
      value: parseFloat(val.toFixed(1)),
      unit: '°C',
      status
    });
  });

  return sensors;
};

// --- Components ---

const SensorCard: React.FC<{ data: SensorItem }> = ({ data }) => {
  // Pass category and status to generate specific sparkline shapes
  const sparklineData = useMemo(() => 
    generateSparklineData(data.value, data.category, data.status), 
  [data.value, data.category, data.status]);
  
  let color = "#3b82f6"; // Blue
  let statusBg = "bg-white";
  let statusBadge = <span className="text-[10px] text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full border border-green-100">Healthy</span>;

  if (data.status === 'Warning') {
    color = "#f59e0b"; // Amber
    statusBg = "bg-amber-50/40";
    statusBadge = <span className="text-[10px] text-amber-700 font-medium bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">Warning</span>;
  } else if (data.status === 'Critical') {
    color = "#ef4444"; // Red
    statusBg = "bg-red-50/40";
    statusBadge = <span className="text-[10px] text-red-700 font-medium bg-red-100 px-2 py-0.5 rounded-full border border-red-200">Critical</span>;
  }

  // Determine Y-axis domain padding based on category to make charts look good
  const domainPadding = data.category === 'Voltage' ? 5 : 'auto'; 

  return (
    <div className={`p-4 rounded-xl shadow-sm border border-gray-200 bg-white relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow ${statusBg}`}>
      <div>
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2">
             <input type="checkbox" className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4" />
             <span className="text-sm text-gray-700 font-semibold truncate" title={data.name}>{data.name}</span>
          </div>
          {statusBadge}
        </div>
        
        <div className="flex items-baseline gap-1 mb-2">
          <span className="text-2xl font-bold text-gray-800 transition-all duration-300">{data.value}</span>
          <span className="text-sm text-gray-500 font-medium">{data.unit}</span>
        </div>

        <div className="grid grid-cols-2 gap-y-1 gap-x-2 mb-3">
          {data.rms !== undefined && (
              <div>
                  <div className="text-[10px] text-gray-400 uppercase font-semibold">RMS</div>
                  <div className="text-xs text-gray-600 font-mono transition-all">{data.rms} {data.unit}</div>
              </div>
          )}
          {data.peak !== undefined && (
              <div>
                  <div className="text-[10px] text-gray-400 uppercase font-semibold">Peak</div>
                  <div className="text-xs text-gray-600 font-mono transition-all">{data.peak} {data.unit}</div>
              </div>
          )}
           {data.phaseBalance !== undefined && (
              <div className="col-span-2">
                  <div className="text-[10px] text-gray-400 uppercase font-semibold">Phase Balance</div>
                  <div className="text-xs text-gray-600 font-mono transition-all">{data.phaseBalance}%</div>
              </div>
          )}
           {data.imbalance !== undefined && (
              <div className="col-span-2">
                  <div className="text-[10px] text-gray-400 uppercase font-semibold">Imbalance</div>
                  <div className={`text-xs font-mono transition-all ${data.status !== 'Healthy' ? 'text-amber-600 font-bold' : 'text-gray-600'}`}>{data.imbalance}%</div>
              </div>
          )}
        </div>
      </div>

      <div className="h-16 w-full -mx-2 mt-auto">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sparklineData}>
             {/* Use YAxis domain to auto-scale but keep voltage stable looking */}
            <YAxis domain={['auto', 'auto']} hide />
            <Line 
              type={data.category === 'Vibration' ? "linear" : "monotone"} 
              dataKey="value" 
              stroke={color} 
              strokeWidth={2} 
              dot={false} 
              isAnimationActive={false} 
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const ComponentsSensors: React.FC = () => {
  // --- State for filters and Data ---
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('All Types');
  const [selectedStatus, setSelectedStatus] = useState<string>('All Status');
  const [selectedDateRange, setSelectedDateRange] = useState<string>('All History');
  
  // Live Data State
  const [allSensors, setAllSensors] = useState<SensorItem[]>(() => generateSensors());

  // --- Simulation Engine ---
  useEffect(() => {
    const interval = setInterval(() => {
      setAllSensors(currentSensors => {
        return currentSensors.map(s => {
          let nextVal = s.value;
          let nextStatus = s.status;
          let nextRms = s.rms;
          let nextPeak = s.peak;
          
          // Logic based on category to ensure coherence
          switch(s.category) {
              case 'Vibration':
                  // Random walk with drift
                  const vibDelta = (Math.random() - 0.5) * 0.15;
                  nextVal = Math.max(0.05, nextVal + vibDelta);
                  
                  // Elastic Boundary: Keep it mostly within realistic bounds [0.1, 2.5]
                  if (nextVal > 2.8) nextVal -= 0.15;
                  if (nextVal < 0.1) nextVal += 0.1;
                  
                  // Update Status based on threshold
                  if (nextVal > 1.5) nextStatus = 'Critical';
                  else if (nextVal > 0.8) nextStatus = 'Warning';
                  else nextStatus = 'Healthy';
                  
                  // Derive Coherent Metrics
                  nextRms = parseFloat((nextVal * 0.707).toFixed(2));
                  nextPeak = parseFloat((nextVal * 1.414).toFixed(2));
                  break;
                  
              case 'Voltage':
                  // Stable around 300V, elastic pull
                  const voltDelta = (Math.random() - 0.5) * 1.5;
                  nextVal = nextVal + voltDelta;
                  nextVal = nextVal + (300 - nextVal) * 0.1; // Pull to 300
                  nextStatus = 'Healthy';
                  break;

              case 'Current':
                  // Fluctuates with load (simulated random), elastic pull to 40A
                  const currDelta = (Math.random() - 0.5) * 2.0;
                  nextVal = Math.max(0, nextVal + currDelta);
                  nextVal = nextVal + (40 - nextVal) * 0.05;
                  
                  if (nextVal > 55) nextStatus = 'Critical';
                  else if (nextVal > 48) nextStatus = 'Warning';
                  else nextStatus = 'Healthy';
                  break;
                  
              case 'Temperature':
                   // Slow thermal inertia
                   const tempDelta = (Math.random() - 0.4) * 0.5; // Slight trend upward naturally
                   nextVal = Math.max(20, nextVal + tempDelta);
                   
                   // Boundary check
                   if (nextVal > 95) nextVal -= 0.5;

                   if (nextVal > 90) nextStatus = 'Critical';
                   else if (nextVal > 75) nextStatus = 'Warning';
                   else nextStatus = 'Healthy';
                   break;
                   
              case 'Speed':
                  // Stable operation around 1750
                  const speedDelta = (Math.random() - 0.5) * 15;
                  nextVal = Math.max(0, nextVal + speedDelta);
                  nextVal = nextVal + (1750 - nextVal) * 0.1;
                  break;
          }

          return {
              ...s,
              value: parseFloat(nextVal.toFixed(s.category === 'Speed' ? 0 : 2)),
              status: nextStatus,
              rms: nextRms,
              peak: nextPeak,
              // Jitter derived metrics slightly
              phaseBalance: s.phaseBalance ? parseFloat((s.phaseBalance + (Math.random() - 0.5) * 0.2).toFixed(1)) : undefined,
              imbalance: s.imbalance ? parseFloat((s.imbalance + (Math.random() - 0.5) * 0.1).toFixed(1)) : undefined
          };
        });
      });
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  // Filter Logic using the live `allSensors` state
  const filteredSensors = useMemo(() => {
    return allSensors.filter(sensor => {
      const matchesSearch = sensor.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = selectedType === 'All Types' || sensor.category === selectedType;
      const matchesStatus = selectedStatus === 'All Status' || sensor.status === selectedStatus;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [allSensors, searchTerm, selectedType, selectedStatus]);

  // Grouping for Display
  const groupedSensors = {
    Vibration: filteredSensors.filter(s => s.category === 'Vibration'),
    Voltage: filteredSensors.filter(s => s.category === 'Voltage'),
    Current: filteredSensors.filter(s => s.category === 'Current'),
    Other: filteredSensors.filter(s => s.category === 'Speed' || s.category === 'Temperature')
  };

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold text-gray-800">Components & Sensors</h1>
        <p className="text-gray-500">Monitor real-time sensor readings with advanced filtering</p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-200 sticky top-0 z-10">
        <div className="relative flex-1">
          <Icons.Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search by sensor name..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
          <div className="relative w-full sm:w-48">
             <select 
               value={selectedType}
               onChange={(e) => setSelectedType(e.target.value)}
               className="w-full appearance-none pl-4 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer hover:bg-white"
             >
               <option>All Types</option>
               <option value="Vibration">Vibration</option>
               <option value="Voltage">Voltage</option>
               <option value="Current">Current</option>
               <option value="Temperature">Temperature</option>
               <option value="Speed">Speed</option>
             </select>
             <Icons.ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16}/>
          </div>

          <div className="relative w-full sm:w-48">
             <select 
               value={selectedStatus}
               onChange={(e) => setSelectedStatus(e.target.value)}
               className="w-full appearance-none pl-4 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer hover:bg-white"
             >
               <option>All Status</option>
               <option value="Healthy">Healthy</option>
               <option value="Warning">Warning</option>
               <option value="Critical">Critical</option>
             </select>
             <Icons.ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16}/>
          </div>
          
          <div className="relative w-full sm:w-48">
            <select
                value={selectedDateRange}
                onChange={(e) => setSelectedDateRange(e.target.value)}
                className="w-full appearance-none pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer hover:bg-white"
            >
                <option>All History</option>
                <option>Last 7 Days</option>
                <option>Last 24 Hours</option>
                <option>Last Hour</option>
            </select>
            <Icons.Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none" size={18} />
            <Icons.ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16}/>
          </div>
        </div>
      </div>

      {/* Live Data Badge */}
      <div className="flex justify-end">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full border border-green-200 animate-pulse">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              Live Stream (5s)
          </div>
      </div>

      {/* No Results State */}
      {filteredSensors.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-gray-200 border-dashed">
          <div className="p-4 bg-gray-50 rounded-full mb-4">
             <Icons.Search className="text-gray-400" size={32} />
          </div>
          <h3 className="text-lg font-medium text-gray-800">No sensors found</h3>
          <p className="text-gray-500 text-sm">Try adjusting your filters or search term.</p>
          <button 
             onClick={() => { setSearchTerm(''); setSelectedType('All Types'); setSelectedStatus('All Status'); }}
             className="mt-4 text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* 1. Vibration Sensors */}
      {groupedSensors.Vibration.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
            <Icons.Activity className="text-blue-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Vibration Sensors</h2>
            <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full ml-auto">{groupedSensors.Vibration.length} sensors</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {groupedSensors.Vibration.map(sensor => (
              <SensorCard key={sensor.id} data={sensor} />
            ))}
          </div>
        </div>
      )}

       {/* 2. Motor Voltages */}
       {groupedSensors.Voltage.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
            <Icons.Zap className="text-amber-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Motor Voltages</h2>
            <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full ml-auto">{groupedSensors.Voltage.length} sensors</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {groupedSensors.Voltage.map(sensor => (
              <SensorCard key={sensor.id} data={sensor} />
            ))}
          </div>
        </div>
      )}

       {/* 3. Motor Currents */}
       {groupedSensors.Current.length > 0 && (
        <div className="space-y-4">
           <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
            <Icons.Zap className="text-blue-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Motor Currents</h2>
            <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full ml-auto">{groupedSensors.Current.length} sensors</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {groupedSensors.Current.map(sensor => (
              <SensorCard key={sensor.id} data={sensor} />
            ))}
          </div>
        </div>
      )}

       {/* 4. Other Monitors */}
       {groupedSensors.Other.length > 0 && (
        <div className="space-y-4">
           <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
            <Icons.Gauge className="text-purple-500" size={20} />
            <h2 className="text-lg font-semibold text-gray-800">Temperature & Speed</h2>
            <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full ml-auto">{groupedSensors.Other.length} sensors</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
             {groupedSensors.Other.map(sensor => (
              <SensorCard key={sensor.id} data={sensor} />
            ))}
          </div>
        </div>
       )}
    </div>
  );
};

export default ComponentsSensors;