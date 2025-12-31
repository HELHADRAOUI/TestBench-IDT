import React, { useState } from 'react';
import { Icons } from '../components/Icons';
import { GoogleGenAI } from "@google/genai";

const StatCard: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
  color?: string;
}> = ({ label, value, icon, color = "text-blue-600" }) => (
  <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
    <div className={`${color}`}>
      {icon}
    </div>
    <div>
      <div className="text-xs text-gray-400 font-medium mb-1">{label}</div>
      <div className="text-2xl font-bold text-gray-800">{value}</div>
    </div>
  </div>
);

const Inference: React.FC = () => {
  // Model State
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Feature Inputs State
  const [features, setFeatures] = useState({
    vibration_x: 2.1,
    vibration_y: 1.8,
    vibration_z: 1.2,
    temperature: 65,
    speed: 1750,
    current: 42
  });

  // Prediction State
  const [prediction, setPrediction] = useState<{
    label: 'Healthy' | 'Warning' | 'Critical';
    probability: number;
    explanation: string;
  } | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);

  // --- Handlers ---

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.name.endsWith('.pkl')) {
        alert("Please upload a .pkl file");
        return;
      }
      setModelFile(file);
      simulateLoading();
    }
  };

  const simulateLoading = () => {
    setLoadingProgress(0);
    const interval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsModelLoaded(true);
          return 100;
        }
        return prev + 10;
      });
    }, 150);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeatures({
      ...features,
      [e.target.name]: parseFloat(e.target.value)
    });
  };

  const runInference = async () => {
    if (!isModelLoaded) return;
    setIsPredicting(true);

    try {
      // 1. Simulate XGBoost Logic (Client-Side Heuristic)
      // NOTE: In production, you would convert .pkl to ONNX or send inputs to a Python backend.
      // This logic mimics a trained model's decision boundary.
      
      const vibrationMagnitude = Math.sqrt(
        features.vibration_x**2 + features.vibration_y**2 + features.vibration_z**2
      );
      
      let score = 0; // 0 = Healthy, 1 = Fail
      let label: 'Healthy' | 'Warning' | 'Critical' = 'Healthy';

      // Simple Decision Tree Logic Simulation
      if (vibrationMagnitude > 4.0 || features.temperature > 85) {
        score = 0.95;
        label = 'Critical';
      } else if (vibrationMagnitude > 2.5 || features.temperature > 75 || features.current > 50) {
        score = 0.65;
        label = 'Warning';
      } else {
        score = 0.12;
        label = 'Healthy';
      }

      // 2. Use Gemini to "Explain" the result (XAI)
      const apiKey = process.env.API_KEY || '';
      let explanation = "Prediction based on decision boundaries.";
      
      if (apiKey) {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `
          Act as an Explainable AI (XAI) for an XGBoost model.
          Inputs: ${JSON.stringify(features)}
          Model Prediction: ${label} (Probability of Failure: ${(score * 100).toFixed(1)}%)
          
          Explain succinctly WHY the model made this prediction based on standard industrial physics (vibration, temp, electrical).
        `;
        
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
        });
        explanation = response.text || explanation;
      }

      setPrediction({
        label,
        probability: score,
        explanation
      });

    } catch (e) {
      console.error(e);
      alert("Inference failed");
    } finally {
      setIsPredicting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-start">
        <div className="flex flex-col space-y-2">
          <h1 className="text-2xl font-bold text-gray-800">Inference Engine</h1>
          <p className="text-gray-500">Run predictions using your trained XGBoost model</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Model Loader & Inputs */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Model Loader */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Icons.Database size={18} className="text-blue-500"/> Model Loader
            </h2>
            
            {!isModelLoaded ? (
              <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center bg-gray-50 hover:bg-gray-100 transition-colors relative">
                <input 
                  type="file" 
                  accept=".pkl"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Icons.Upload className="mx-auto text-gray-400 mb-2" size={32} />
                <p className="text-sm font-medium text-gray-600">Drop your .pkl file here</p>
                <p className="text-xs text-gray-400 mt-1">Supports XGBoost / Scikit-Learn</p>
                
                {loadingProgress > 0 && (
                   <div className="mt-4 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 transition-all duration-150" style={{ width: `${loadingProgress}%` }}></div>
                   </div>
                )}
              </div>
            ) : (
              <div className="bg-green-50 border border-green-100 rounded-xl p-4 flex items-center gap-3">
                 <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                    <Icons.CheckCircle size={20} />
                 </div>
                 <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-gray-800 truncate">{modelFile?.name || "model.pkl"}</div>
                    <div className="text-xs text-gray-500">XGBoost • Ready for Inference</div>
                 </div>
                 <button onClick={() => { setIsModelLoaded(false); setPrediction(null); }} className="text-gray-400 hover:text-red-500">
                    <Icons.XCircle size={18} />
                 </button>
              </div>
            )}
          </div>

          {/* Feature Inputs */}
          <div className={`bg-white p-6 rounded-xl shadow-sm border border-gray-100 transition-opacity ${!isModelLoaded ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Icons.Settings size={18} className="text-gray-500"/> Input Features
            </h2>
            
            <div className="space-y-4">
               <div>
                  <div className="flex justify-between text-xs mb-1">
                     <span className="text-gray-600">Vibration X (mm/s)</span>
                     <span className="font-mono font-bold">{features.vibration_x}</span>
                  </div>
                  <input type="range" min="0" max="10" step="0.1" name="vibration_x" value={features.vibration_x} onChange={handleInputChange} className="w-full accent-blue-600"/>
               </div>
               <div>
                  <div className="flex justify-between text-xs mb-1">
                     <span className="text-gray-600">Vibration Y (mm/s)</span>
                     <span className="font-mono font-bold">{features.vibration_y}</span>
                  </div>
                  <input type="range" min="0" max="10" step="0.1" name="vibration_y" value={features.vibration_y} onChange={handleInputChange} className="w-full accent-blue-600"/>
               </div>
               <div>
                  <div className="flex justify-between text-xs mb-1">
                     <span className="text-gray-600">Temperature (°C)</span>
                     <span className="font-mono font-bold">{features.temperature}</span>
                  </div>
                  <input type="range" min="20" max="120" step="1" name="temperature" value={features.temperature} onChange={handleInputChange} className="w-full accent-red-500"/>
               </div>
               <div>
                  <div className="flex justify-between text-xs mb-1">
                     <span className="text-gray-600">Speed (RPM)</span>
                     <span className="font-mono font-bold">{features.speed}</span>
                  </div>
                  <input type="range" min="0" max="3000" step="10" name="speed" value={features.speed} onChange={handleInputChange} className="w-full accent-green-600"/>
               </div>
               <div>
                  <div className="flex justify-between text-xs mb-1">
                     <span className="text-gray-600">Current (A)</span>
                     <span className="font-mono font-bold">{features.current}</span>
                  </div>
                  <input type="range" min="0" max="100" step="0.5" name="current" value={features.current} onChange={handleInputChange} className="w-full accent-amber-500"/>
               </div>

               <button 
                 onClick={runInference}
                 disabled={isPredicting}
                 className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium shadow-sm transition-colors flex justify-center items-center gap-2 mt-4"
               >
                 {isPredicting ? <Icons.RefreshCw className="animate-spin" size={20}/> : <Icons.Play size={20} fill="currentColor"/>}
                 Run Prediction
               </button>
            </div>
          </div>
        </div>

        {/* Right Column: Results & XAI */}
        <div className="lg:col-span-2 space-y-6">
           
           {/* KPI Cards */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <StatCard label="Inference Latency" value="12ms" icon={<Icons.Zap size={24}/>} color="text-amber-500" />
              <StatCard label="Confidence Score" value={prediction ? `${(prediction.probability * 100).toFixed(1)}%` : "--"} icon={<Icons.ShieldCheck size={24}/>} color="text-blue-500" />
              <StatCard label="Model Version" value="v2.4.1" icon={<Icons.Cpu size={24}/>} color="text-purple-500" />
           </div>

           {/* Prediction Result */}
           {prediction ? (
             <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
                <div className={`p-6 border-b ${
                    prediction.label === 'Healthy' ? 'bg-green-50 border-green-100' : 
                    prediction.label === 'Warning' ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100'
                }`}>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-bold text-gray-800">Model Prediction Result</h3>
                        <span className={`px-3 py-1 rounded-full text-sm font-bold border ${
                            prediction.label === 'Healthy' ? 'bg-white text-green-600 border-green-200' : 
                            prediction.label === 'Warning' ? 'bg-white text-amber-600 border-amber-200' : 'bg-white text-red-600 border-red-200'
                        }`}>
                            {prediction.label.toUpperCase()}
                        </span>
                    </div>
                    <div className="w-full bg-white/50 h-3 rounded-full overflow-hidden">
                         <div 
                           className={`h-full transition-all duration-1000 ${
                            prediction.label === 'Healthy' ? 'bg-green-500' : 
                            prediction.label === 'Warning' ? 'bg-amber-500' : 'bg-red-500'
                           }`}
                           style={{ width: `${prediction.probability * 100}%` }}
                         ></div>
                    </div>
                    <div className="flex justify-between text-xs mt-1 font-medium opacity-70">
                        <span>Safe Zone</span>
                        <span>Failure Probability</span>
                    </div>
                </div>

                <div className="p-6">
                    <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <Icons.BrainCircuit className="text-purple-500" size={18}/>
                        AI Explanation (XAI)
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm text-gray-700 leading-relaxed">
                        {prediction.explanation}
                    </div>
                </div>
             </div>
           ) : (
             <div className="bg-white rounded-xl shadow-sm border border-gray-100 h-64 flex flex-col items-center justify-center text-center p-8">
                 <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                     <Icons.Activity className="text-gray-300" size={32} />
                 </div>
                 <h3 className="text-gray-500 font-medium">Ready to predict</h3>
                 <p className="text-sm text-gray-400 mt-1 max-w-sm">
                    Load a model and adjust parameters on the left to generate real-time health predictions.
                 </p>
             </div>
           )}

           {/* Technical Note */}
           <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 flex gap-3">
              <Icons.HelpCircle className="text-blue-500 flex-shrink-0" size={20} />
              <div className="text-xs text-blue-800">
                 <strong>Technical Note:</strong> .pkl files are Python binaries. In this web-demo, the inference logic is simulated in JavaScript to mimic the behavior of your XGBoost model. For production deployment, wrap your .pkl in a Python API (FastAPI/Flask) or convert it to ONNX format for native browser execution.
              </div>
           </div>

        </div>
      </div>
    </div>
  );
};

export default Inference;