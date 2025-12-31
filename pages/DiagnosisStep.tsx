import React, { useState, useRef, useEffect } from 'react';
import { Icons } from '../components/Icons';
import { Link } from 'react-router-dom';
import { saveImageToDB, loadAllImagesFromDB } from '../utils/imageDB';

// Data structure for the 9 steps
const stepsData = [
  {
    id: 1,
    title: "Remove Motor 2",
    instruction: "Remove bolts then slide horizontally",
    subSteps: [
      "Confirm LOTO and power OFF",
      "Remove Motor 2 mounting bolts (35–36 Nm)",
      "Displace Motor 2 horizontally to clear mounts"
    ],
    torque: "35–36 Nm",
    image: "/step1.png" 
  },
  {
    id: 2,
    title: "Support Bracket Removal",
    instruction: "Unbolt and lift vertically",
    subSteps: [
      "Place lifting support under bracket",
      "Remove bracket bolts (28–32 Nm)",
      "Lift bracket vertically and store safely"
    ],
    torque: "28–32 Nm",
    image: "/step2.png"
  },
  {
    id: 3,
    title: "Bearing Housing 1 Removal",
    instruction: "Unbolt and lift vertically",
    subSteps: [
      "Mark bearing orientation",
      "Remove Bearing 1 housing bolts (25–30 Nm)",
      "Lift housing vertically"
    ],
    torque: "25–30 Nm",
    image: "/step3.png"
  },
  {
    id: 4,
    title: "Bearing Housing 2 Removal",
    instruction: "Unbolt and lift vertically",
    subSteps: [
      "Mark bearing orientation",
      "Remove Bearing 2 housing bolts (25–30 Nm)",
      "Lift housing vertically"
    ],
    torque: "25–30 Nm",
    image: "/step4.png"
  },
  {
    id: 5,
    title: "Bearing Housing 3 Removal",
    instruction: "Unbolt and lift vertically",
    subSteps: [
      "Mark bearing orientation",
      "Remove Bearing 3 housing bolts (25–30 Nm)",
      "Lift housing vertically"
    ],
    torque: "25–30 Nm",
    image: "/step5.png"
  },
  {
    id: 6,
    title: "Coupling Bolt Removal",
    instruction: "Remove in cross sequence",
    subSteps: [
      "Secure coupling against rotation",
      "Loosen bolts in cross pattern",
      "Remove bolts and store"
    ],
    torque: "Per spec",
    image: "/step6.png"
  },
  {
    id: 7,
    title: "Disk Extraction",
    instruction: "Extract intermediate disks",
    subSteps: [
      "Check disk for wear or damage",
      "Slide disk out carefully",
      "Store in clean container"
    ],
    torque: null,
    image: "/step7.png"
  },
  {
    id: 8,
    title: "Axle Release",
    instruction: "Support and slide along axis",
    subSteps: [
      "Ensure all housings are free",
      "Support axle weight",
      "Slide axially to release"
    ],
    torque: null,
    image: "/step8.png"
  },
  {
    id: 9,
    title: "Remove Axle & Close Worklog",
    instruction: "Move to inspection and log",
    subSteps: [
      "Transport axle to inspection bench",
      "Clean mounting surfaces",
      "Complete maintenance log"
    ],
    torque: null,
    image: "/step9.png"
  }
];

const DiagnosisStep: React.FC = () => {
  const [currentStepId, setCurrentStepId] = useState(1);
  const [showFeedback, setShowFeedback] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [localImages, setLocalImages] = useState<Record<string | number, string>>({});
  const [isLoadingImages, setIsLoadingImages] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  
  const stepListRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentStepIndex = currentStepId - 1;
  const currentStep = stepsData[currentStepIndex];
  const progressPercentage = (currentStepId / stepsData.length) * 100;

  // Load saved images on mount
  useEffect(() => {
    let mounted = true;
    loadAllImagesFromDB().then((savedImages) => {
      if (mounted) {
        setLocalImages(savedImages);
        setIsLoadingImages(false);
      }
    });
    return () => { mounted = false; };
  }, []);

  const currentImageSrc = localImages[currentStepId] || currentStep.image;
  
  // Reset error state whenever the image source changes.
  useEffect(() => {
    setImgError(false);
  }, [currentImageSrc, currentStepId]);

  // Scroll to step in list
  useEffect(() => {
    if (stepListRef.current) {
      const activeElement = stepListRef.current.querySelector(`[data-step-id="${currentStepId}"]`);
      if (activeElement) {
        activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [currentStepId]);

  // Clear save status after 2 seconds
  useEffect(() => {
      if (saveStatus === 'saved' || saveStatus === 'error') {
          const timer = setTimeout(() => setSaveStatus('idle'), 3000);
          return () => clearTimeout(timer);
      }
  }, [saveStatus]);

  const handleNext = () => {
    if (currentStepId < stepsData.length) {
      setCurrentStepId(prev => prev + 1);
    } else {
        alert("Diagnosis Session Completed!");
    }
  };

  const handleBack = () => {
    if (currentStepId > 1) {
      setCurrentStepId(prev => prev - 1);
    }
  };

  const handleNo = () => {
    setShowFeedback(true);
  };

  const submitFeedback = () => {
      setShowFeedback(false);
      alert("Feedback submitted. Maintenance team notified.");
  };

  const handleNewImage = async (file: File) => {
    setSaveStatus('saving');
    try {
      // 1. Compress and Save to DB
      const base64 = await saveImageToDB(currentStepId, file);
      
      // 2. Update state to show immediately
      setLocalImages(prev => ({ ...prev, [currentStepId]: base64 }));
      setImgError(false);
      setSaveStatus('saved');
    } catch (error) {
      console.error("Failed to save image", error);
      setSaveStatus('error');
      alert("Failed to save image permanently. Is your browser storage full? The image will persist until you refresh.");
      
      // Fallback: Show it anyway for this session
      const reader = new FileReader();
      reader.onload = (e) => {
          if (e.target?.result) {
               setLocalImages(prev => ({ ...prev, [currentStepId]: e.target!.result as string }));
               setImgError(false);
          }
      };
      reader.readAsDataURL(file);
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

  // Determine if we should show the upload UI
  const shouldShowUpload = !isLoadingImages && imgError && !localImages[currentStepId];

  return (
    <div className="flex flex-col h-full relative">
      {/* Feedback Modal */}
      {showFeedback && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-gray-100 animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Icons.AlertTriangle className="text-amber-500" size={20} />
                        Report Issue
                    </h3>
                    <button onClick={() => setShowFeedback(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <Icons.XCircle size={20} />
                    </button>
                </div>
                
                <p className="text-sm text-gray-500 mb-4">
                    Please describe why the operation cannot proceed or what issue you encountered at step {currentStepId}.
                </p>
                
                <div className="space-y-3 mb-6">
                    <label className="block text-sm font-medium text-gray-700">Issue Type</label>
                    <select className="w-full border border-gray-200 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50">
                        <option>Component Damaged</option>
                        <option>Tool Missing</option>
                        <option>Instruction Unclear</option>
                        <option>Safety Concern</option>
                        <option>Other</option>
                    </select>
                    
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea 
                        className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none h-32 bg-gray-50 resize-none" 
                        placeholder="Type your feedback details here..."
                        autoFocus
                    ></textarea>
                </div>

                <div className="flex gap-3">
                    <button 
                        onClick={() => setShowFeedback(false)} 
                        className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={submitFeedback} 
                        className="flex-1 px-4 py-2 bg-blue-600 rounded-lg text-white font-medium hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        Submit Report
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center space-x-6">
            <h1 className="text-xl font-bold text-gray-800 uppercase">3D Guided Diagnosis</h1>
            <span className="h-6 w-px bg-gray-300 hidden md:block"></span>
            <h2 className="text-lg font-medium text-gray-600 hidden md:block">Drivetrain Emulator – Main Axle</h2>
          </div>
          <span className="text-sm font-medium text-gray-500">Step {currentStepId} of {stepsData.length}</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Column: Safety & 3D View */}
          <div className="flex-1 flex flex-col gap-4">
            <div className="bg-red-50 border border-red-100 p-4 rounded-lg flex items-center gap-3 text-red-700">
              <Icons.Lock size={20} className="flex-shrink-0" />
              <span className="font-medium text-sm">Ensure power is OFF before starting operations</span>
            </div>
            
            <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 p-2 min-h-[400px] flex flex-col">
               <div 
                 className="relative flex-1 bg-gray-100 rounded-lg overflow-hidden group border-2 border-transparent hover:border-blue-100 transition-colors"
                 onDragOver={(e) => e.preventDefault()}
                 onDrop={handleDrop}
               >
                  {isLoadingImages ? (
                    <div className="w-full h-full flex items-center justify-center bg-gray-50">
                        <Icons.RefreshCw className="animate-spin text-blue-500" size={32} />
                        <span className="ml-2 text-sm text-gray-500">Loading assets...</span>
                    </div>
                  ) : (
                    !shouldShowUpload ? (
                     <>
                      <img 
                        key={currentImageSrc} /* Force re-render on src change */
                        src={currentImageSrc} 
                        alt={`Figure ${currentStepId}`} 
                        className="w-full h-full object-contain bg-gray-50" 
                        onError={() => {
                            if (!localImages[currentStepId]) {
                                setImgError(true);
                            }
                        }}
                      />
                      <div className="absolute top-4 left-4 bg-black/60 text-white px-3 py-1.5 rounded-md text-xs backdrop-blur-md font-medium flex items-center gap-2">
                        <Icons.Box size={14}/> Interactive 3D View
                      </div>
                      
                      <div className="absolute bottom-4 right-4 flex items-center gap-2 pointer-events-none">
                        {saveStatus === 'saving' && (
                            <div className="bg-white/90 text-blue-600 px-3 py-1.5 rounded-md text-xs font-bold border border-blue-100 shadow-sm flex items-center gap-2 animate-pulse">
                                <Icons.RefreshCw size={12} className="animate-spin"/> Saving...
                            </div>
                        )}
                        {saveStatus === 'saved' && (
                            <div className="bg-green-50 text-green-700 px-3 py-1.5 rounded-md text-xs font-bold border border-green-200 shadow-sm flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                                <Icons.CheckCircle size={12}/> Image Saved
                            </div>
                        )}
                         {saveStatus === 'error' && (
                            <div className="bg-red-50 text-red-700 px-3 py-1.5 rounded-md text-xs font-bold border border-red-200 shadow-sm flex items-center gap-2">
                                <Icons.AlertTriangle size={12}/> Save Failed
                            </div>
                        )}
                        
                        <div className="text-xs text-gray-500 bg-white/80 px-2 py-1 rounded backdrop-blur-sm border border-gray-200 shadow-sm">
                            {localImages[currentStepId] ? "Image active" : "Drag & drop to replace"}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div 
                        className="w-full h-full flex flex-col items-center justify-center bg-gray-50 text-gray-400 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*"
                            onChange={handleFileSelect}
                        />
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm text-blue-500">
                           <Icons.Upload size={28} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-700 mb-1">Insert Image for Step {currentStepId}</h3>
                        <p className="text-sm text-gray-500 mb-4 max-w-xs text-center">
                           Drag & drop the image for this step here. It will be saved permanently.
                        </p>
                        <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm">
                            Select File
                        </button>
                    </div>
                  ))}
               </div>
            </div>
          </div>

          {/* Right Column: Instructions & Steps */}
          <div className="w-full lg:w-[450px] flex flex-col gap-4">
            
            {/* Active Step Details */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-gray-800">{currentStep.title}</h3>
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shadow-md shadow-blue-200">
                  {currentStep.id}
                </div>
              </div>
              <p className="text-sm text-gray-400 font-medium mb-6">{currentStep.instruction}</p>
              
              <div className="space-y-4 mb-6">
                {currentStep.subSteps.map((subStep, idx) => (
                  <div key={idx} className="flex gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-xs font-bold shrink-0 border border-blue-100">
                      {idx + 1}
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">{subStep}</p>
                  </div>
                ))}
              </div>

              {currentStep.torque && (
                <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100 text-blue-800 text-sm font-semibold flex items-center gap-2">
                  <Icons.Wrench size={16} />
                  Torque: {currentStep.torque}
                </div>
              )}
            </div>

            {/* Steps List */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex-1 flex flex-col min-h-0">
               <h3 className="font-semibold text-gray-800 mb-3 text-sm uppercase tracking-wide">All Steps</h3>
              
              <div 
                ref={stepListRef}
                className="overflow-y-auto flex-1 pr-2 space-y-2 max-h-[250px] scrollbar-thin scrollbar-thumb-gray-200"
              >
                {stepsData.map((step) => {
                  const isActive = step.id === currentStepId;
                  const isCompleted = step.id < currentStepId;
                  
                  return (
                    <div 
                      key={step.id} 
                      data-step-id={step.id}
                      onClick={() => setCurrentStepId(step.id)}
                      className={`p-3 rounded-lg border flex justify-between items-center cursor-pointer transition-all ${
                        isActive 
                          ? 'bg-blue-50 border-blue-200 shadow-sm' 
                          : isCompleted 
                            ? 'bg-gray-50 border-gray-100 opacity-60' 
                            : 'bg-white border-gray-100 hover:bg-gray-50'
                      }`}
                    >
                      <span className={`text-sm font-medium ${isActive ? 'text-blue-700' : 'text-gray-600'}`}>
                        {step.id}. {step.title}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        isActive 
                          ? 'bg-white text-blue-600 border border-blue-100 font-bold' 
                          : 'bg-gray-100 text-gray-400'
                      }`}>
                        {step.id}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-medium text-gray-500">Progress</span>
                  <span className="text-xs font-medium text-gray-900">{currentStepId}/{stepsData.length}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-4">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-500 ease-out"
                    style={{ width: `${progressPercentage}%` }}
                  ></div>
                </div>
                
                <p className="text-center text-sm font-medium text-gray-700 mb-3">Is the operation going accordingly?</p>
                <div className="flex gap-3">
                  <button 
                    onClick={handleNext} 
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Icons.CheckCircle size={16}/> YES
                  </button>
                  <button 
                    onClick={handleNo}
                    className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Icons.XCircle size={16}/> NO
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
      
       {/* Footer Navigation Bar */}
      <div className="bg-white border-t border-gray-200 p-4 px-8 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex gap-2">
            <Link to="/" className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
              <Icons.Home size={20} />
            </Link>
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
              <Icons.Settings size={20} />
            </button>
          </div>

          <div className="flex gap-4">
            <button 
              onClick={handleBack}
              disabled={currentStepId === 1}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                currentStepId === 1 
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 shadow-sm'
              }`}
            >
              <Icons.ArrowLeft size={16} /> Back
            </button>
            <button 
              onClick={handleNext}
              disabled={currentStepId === stepsData.length}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                currentStepId === stepsData.length 
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 shadow-sm'
              }`}
            >
              Next <Icons.ArrowRight size={16} />
            </button>
          </div>

          <div className="flex gap-2">
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
              <Icons.Volume2 size={20} />
            </button>
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors border border-gray-200">
              <Icons.HelpCircle size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiagnosisStep;