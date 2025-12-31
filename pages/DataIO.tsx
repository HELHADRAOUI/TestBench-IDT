import React, { useState, useEffect } from 'react';
import { Icons } from '../components/Icons';

interface LogEntry {
    id: number;
    time: string;
    type: 'INGEST' | 'EXPORT' | 'SYNC';
    details: string;
    size: string;
}

const DataIO: React.FC = () => {
  const [throughput, setThroughput] = useState(12.5); // MB/s
  const [totalStored, setTotalStored] = useState(450.2); // GB
  const [logs, setLogs] = useState<LogEntry[]>([
      { id: 1, time: new Date().toLocaleTimeString(), type: 'INGEST', details: 'Sensor batch #8841 received', size: '2.4 MB' }
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
        // 1. Wobble Throughput
        setThroughput(prev => {
            const noise = (Math.random() - 0.5) * 5;
            return Math.max(0, parseFloat((prev + noise).toFixed(1)));
        });

        // 2. Increase Storage
        setTotalStored(prev => parseFloat((prev + 0.001).toFixed(3)));

        // 3. Add Log
        setLogs(prev => {
            const types: LogEntry['type'][] = ['INGEST', 'INGEST', 'INGEST', 'SYNC'];
            const type = types[Math.floor(Math.random() * types.length)];
            const newLog: LogEntry = {
                id: Date.now(),
                time: new Date().toLocaleTimeString(),
                type: type,
                details: type === 'INGEST' ? `Sensor batch #${Math.floor(Math.random()*9000)} received` : 'Cloud sync completed',
                size: (Math.random() * 5).toFixed(1) + ' MB'
            };
            const newLogs = [newLog, ...prev];
            if (newLogs.length > 8) newLogs.pop();
            return newLogs;
        });

    }, 2000); // Faster updates for I/O

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-2xl font-bold text-gray-800">Data I/O</h1>
        <p className="text-gray-500">Live data ingestion and storage metrics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Throughput Card */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
                  <Icons.Activity size={24} />
              </div>
              <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wide">Network Throughput</h3>
              <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-gray-800 transition-all font-mono">{throughput}</span>
                  <span className="text-gray-500 font-medium">MB/s</span>
              </div>
              <div className="mt-4 w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-500 h-full transition-all duration-300" style={{ width: `${(throughput / 50) * 100}%` }}></div>
              </div>
          </div>

           {/* Storage Card */}
           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-full mb-3">
                  <Icons.Database size={24} />
              </div>
              <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wide">Total Ingested</h3>
              <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-gray-800 transition-all font-mono">{totalStored}</span>
                  <span className="text-gray-500 font-medium">GB</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">Data Lake v2 (US-East)</p>
          </div>

           {/* Status Card */}
           <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
              <div className="p-3 bg-green-50 text-green-600 rounded-full mb-3 animate-pulse">
                  <Icons.Zap size={24} />
              </div>
              <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wide">Pipeline Status</h3>
              <div className="mt-2">
                  <span className="text-2xl font-bold text-green-600">Healthy</span>
              </div>
              <p className="text-xs text-gray-400 mt-2">0 dropped packets (24h)</p>
          </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Icons.FileText size={18} className="text-gray-500"/> Live Transaction Log
        </h2>
        <div className="overflow-hidden rounded-lg border border-gray-100">
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 font-medium">
                    <tr>
                        <th className="px-4 py-2">Time</th>
                        <th className="px-4 py-2">Type</th>
                        <th className="px-4 py-2">Details</th>
                        <th className="px-4 py-2 text-right">Size</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {logs.map((log) => (
                        <tr key={log.id} className="animate-in fade-in slide-in-from-top-2 duration-300">
                            <td className="px-4 py-3 font-mono text-gray-600 text-xs">{log.time}</td>
                            <td className="px-4 py-3">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${log.type === 'INGEST' ? 'bg-blue-50 text-blue-600' : 'bg-purple-50 text-purple-600'}`}>
                                    {log.type}
                                </span>
                            </td>
                            <td className="px-4 py-3 text-gray-800">{log.details}</td>
                            <td className="px-4 py-3 text-right text-gray-500 font-mono text-xs">{log.size}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default DataIO;