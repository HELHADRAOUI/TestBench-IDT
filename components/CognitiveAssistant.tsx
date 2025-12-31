import React, { useState, useRef, useEffect } from 'react';
import { Icons } from './Icons';
import { GoogleGenAI, Type } from "@google/genai";
import { getLiveSystemState, MAINTENANCE_MANUAL_CONTEXT } from '../utils/systemContext';
import html2canvas from 'html2canvas';

interface Message {
  role: 'user' | 'model';
  text: string;
  image?: string;
  sources?: { title: string; uri: string }[];
  isError?: boolean;
  toolCallResult?: { type: 'schematic'; data: string }; // For AI generated UI components
}

// --- SVG Generator for Schematic (Now used by AI Tool) ---
const generateSchematicImage = (component: string): string => {
    // In a real app, this would dynamically generate based on component ID
    const color = component.toLowerCase().includes('motor') ? '#3b82f6' : '#f59e0b';
    
    const svgString = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" style="background-color: white;">
      <defs>
          <marker id="arrow" markerWidth="10" markerHeight="10" refX="0" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L9,3 z" fill="#000" />
          </marker>
      </defs>
      <rect width="100%" height="100%" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
      <text x="20" y="30" font-family="monospace" font-weight="bold" fill="#1e293b">SCHEMATIC: ${component.toUpperCase()}</text>
      
      <!-- Power Line -->
      <line x1="50" y1="50" x2="50" y2="200" stroke="#64748b" stroke-width="2"/>
      <text x="20" y="125" font-family="monospace" font-size="10" fill="#64748b">480V</text>
      
      <!-- Component Box -->
      <rect x="150" y="100" width="100" height="60" fill="white" stroke="${color}" stroke-width="2" rx="4"/>
      <text x="200" y="135" text-anchor="middle" font-family="monospace" font-size="12" fill="#334155">${component}</text>
      
      <!-- Connection -->
      <line x1="50" y1="130" x2="150" y2="130" stroke="#000" stroke-width="2" marker-end="url(#arrow)"/>
      
      <!-- Sensor Output -->
      <line x1="250" y1="130" x2="350" y2="130" stroke="#000" stroke-width="2" stroke-dasharray="5,5"/>
      <text x="300" y="120" text-anchor="middle" font-family="monospace" font-size="10" fill="#64748b">Signal Out</text>
    </svg>
    `;
    return `data:image/svg+xml;base64,${btoa(svgString)}`;
};

const CognitiveAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  
  // --- Feature Toggles ---
  const [useSearch, setUseSearch] = useState(false);
  const [useVoiceOutput, setUseVoiceOutput] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // --- Snipping Tool State ---
  const [isSnipping, setIsSnipping] = useState(false);
  const [selection, setSelection] = useState<{ x: number, y: number, w: number, h: number } | null>(null);
  const startPosRef = useRef<{ x: number, y: number } | null>(null);

  // --- Chat State ---
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Hello. I am your multimodal assistant. I can analyze live data, verify maintenance procedures, and search technical docs. Click the mic to speak.' }
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [attachment, setAttachment] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen, isThinking]);

  // Text-to-Speech
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (useVoiceOutput && lastMsg.role === 'model' && !lastMsg.isError && isOpen) {
      const utterance = new SpeechSynthesisUtterance(lastMsg.text);
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Natural')) || voices[0];
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 1.1;
      window.speechSynthesis.cancel(); 
      window.speechSynthesis.speak(utterance);
    }
  }, [messages, useVoiceOutput, isOpen]);

  // --- Capture/Snipping Handlers ---

  const startSnipping = () => {
    setIsOpen(false); // Hide chat to see screen
    setIsSnipping(true);
    setSelection(null);
    document.body.style.cursor = 'crosshair';
  };

  const onMouseDown = (e: React.MouseEvent) => {
    if (!isSnipping) return;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    setSelection({ x: e.clientX, y: e.clientY, w: 0, h: 0 });
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isSnipping || !startPosRef.current) return;
    
    const currentX = e.clientX;
    const currentY = e.clientY;
    const startX = startPosRef.current.x;
    const startY = startPosRef.current.y;

    const x = Math.min(currentX, startX);
    const y = Math.min(currentY, startY);
    const w = Math.abs(currentX - startX);
    const h = Math.abs(currentY - startY);

    setSelection({ x, y, w, h });
  };

  const onMouseUp = async () => {
    if (!isSnipping || !startPosRef.current || !selection) return;

    // Capture logic
    try {
        // Hide the selection box temporarily so it's not in the screenshot
        setIsSnipping(false);
        document.body.style.cursor = 'default';

        if (selection.w < 10 || selection.h < 10) {
            // Clicked without dragging much, cancel
            setIsOpen(true);
            return;
        }

        // Wait a tick for the overlay to disappear
        await new Promise(r => setTimeout(r, 100));

        const canvas = await html2canvas(document.body, {
            x: selection.x + window.scrollX,
            y: selection.y + window.scrollY,
            width: selection.w,
            height: selection.h,
            useCORS: true,
            ignoreElements: (element) => element.id === 'cognitive-assistant-root' // Avoid capturing the chat itself if visible
        });

        const image = canvas.toDataURL('image/png');
        setAttachment(image);
        setIsOpen(true); // Re-open chat
        if (!input) setInput("Analyze this area of the dashboard.");

    } catch (e) {
        console.error("Capture failed", e);
        setIsOpen(true);
    } finally {
        startPosRef.current = null;
        setSelection(null);
        setIsSnipping(false);
    }
  };

  // --- Voice Handlers ---

  const handleMicClick = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + (prev ? ' ' : '') + transcript);
      setIsListening(false);
    };
    recognition.onerror = (event: any) => {
      setIsListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
          console.warn("Speech error:", event.error);
      }
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) setAttachment(evt.target.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Core AI Handler ---

  const handleSend = async () => {
    if (!input.trim() && !attachment) return;

    const userMsg = input;
    const currentAttachment = attachment;
    
    setInput('');
    setAttachment(null);
    setMessages(prev => [...prev, { role: 'user', text: userMsg, image: currentAttachment || undefined }]);
    setIsThinking(true);

    try {
      const apiKey = process.env.API_KEY || '';
      if (!apiKey) throw new Error("API Key missing");
      const ai = new GoogleGenAI({ apiKey });

      const liveState = JSON.stringify(getLiveSystemState(), null, 2);

      const systemInstruction = `
        You are an Advanced Industrial AI Agent.
        
        CONTEXT:
        Live System State: ${liveState}
        Manuals: ${MAINTENANCE_MANUAL_CONTEXT}

        TOOLS:
        1. display_schematic(component_name: string): Use this tool if the user asks to see a schematic, wiring diagram, or blueprint of a component.
        
        RULES:
        - If the user provides a screen capture, analyze the visual elements (numbers, charts, colors) specifically within that area.
        - If the user asks for a schematic/diagram, YOU MUST call the 'display_schematic' tool. Do not just describe it textually.
        - Be concise and safety-focused.
      `;

      // Define Tools
      const tools = [
          {
              functionDeclarations: [
                  {
                      name: "display_schematic",
                      description: "Generates and displays a technical schematic or wiring diagram for a specific component.",
                      parameters: {
                          type: Type.OBJECT,
                          properties: {
                              component_name: {
                                  type: Type.STRING,
                                  description: "The name of the component (e.g., 'Motor 1', 'Fuse Box', 'Inverter')."
                              }
                          },
                          required: ["component_name"]
                      }
                  }
              ]
          }
      ];

      if (useSearch) {
          tools.push({ googleSearch: {} } as any);
      }

      const contentParts: any[] = [];
      if (currentAttachment) {
          const base64Data = currentAttachment.split(',')[1];
          const mimeType = currentAttachment.includes('image/svg+xml') ? 'image/svg+xml' : 'image/png';
          contentParts.push({ inlineData: { mimeType, data: base64Data } });
      }
      contentParts.push({ text: userMsg });

      // Generate
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ role: 'user', parts: contentParts }],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.2,
          tools: tools
        }
      });

      // Handle Tool Calls (Schematics) or Text
      const candidates = response.candidates;
      if (candidates && candidates.length > 0) {
          const candidate = candidates[0];
          
          // Check for Function Calls
          const functionCalls = candidate.content?.parts?.filter(part => part.functionCall);
          
          if (functionCalls && functionCalls.length > 0) {
              // Handle schematic generation
              const fc = functionCalls[0].functionCall;
              if (fc && fc.name === 'display_schematic') {
                  const compName = (fc.args['component_name'] as string) || 'Component';
                  const schematicSvg = generateSchematicImage(compName);
                  
                  // Add Model message with tool result
                  setMessages(prev => [...prev, { 
                      role: 'model', 
                      text: `Here is the schematic for ${compName}.`,
                      toolCallResult: { type: 'schematic', data: schematicSvg } 
                  }]);
                  setIsThinking(false);
                  return;
              }
          }

          // Handle Text Response
          const text = response.text || "I processed that.";
          let sources: { title: string; uri: string }[] = [];
          
          // Grounding
          const groundingChunks = candidate.groundingMetadata?.groundingChunks;
          if (groundingChunks) {
             groundingChunks.forEach((chunk: any) => {
                 if (chunk.web) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
             });
          }

          setMessages(prev => [...prev, { role: 'model', text, sources }]);
      }

    } catch (error: any) {
      console.error("Agent Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Connection or API Error.", isError: true }]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div id="cognitive-assistant-root">
        {/* Snipping Overlay */}
        {isSnipping && (
            <div 
                className="fixed inset-0 z-[9999] cursor-crosshair bg-black/30"
                onMouseDown={onMouseDown}
                onMouseMove={onMouseMove}
                onMouseUp={onMouseUp}
            >
                {/* Instruction Banner */}
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg pointer-events-none">
                    Drag to select an area to capture
                </div>

                {/* Selection Box */}
                {selection && selection.w > 0 && (
                    <div 
                        className="absolute border-2 border-white bg-white/20 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
                        style={{
                            left: selection.x,
                            top: selection.y,
                            width: selection.w,
                            height: selection.h
                        }}
                    ></div>
                )}
            </div>
        )}

        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">
      
      {isOpen && !isSnipping && (
        <div className="bg-white w-[400px] h-[600px] rounded-2xl shadow-2xl border border-gray-200 flex flex-col mb-4 pointer-events-auto animate-in fade-in slide-in-from-bottom-10 origin-bottom-right overflow-hidden flex-shrink-0">
          
          {/* Header */}
          <div className="bg-gray-900 p-4 flex justify-between items-center text-white">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-600 rounded-lg shadow-lg shadow-blue-900/50">
                 <Icons.BrainCircuit size={18} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-wide">Cognitive Agent</h3>
                <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
                    <span className="text-[10px] text-gray-300">Gemini 2.0 Flash • Connected</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-1">
                <button 
                    onClick={() => { window.speechSynthesis.cancel(); setUseVoiceOutput(!useVoiceOutput); }}
                    className={`p-2 rounded-full transition-all ${useVoiceOutput ? 'bg-white/20 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                    {useVoiceOutput ? <Icons.Volume2 size={16}/> : <Icons.Volume2 size={16} className="opacity-50"/>}
                </button>

                <button 
                    onClick={() => setUseSearch(!useSearch)}
                    className={`p-2 rounded-full transition-all ${useSearch ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                >
                    <Icons.Search size={16}/>
                </button>
                
                <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white p-1 ml-2">
                  <Icons.XCircle size={18} />
                </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50 scrollbar-thin scrollbar-thumb-gray-200">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                
                {msg.image && (
                   <div className="mb-2 max-w-[85%] rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
                       <img src={msg.image} alt="Upload" className="w-full h-auto max-h-40 object-contain p-2" />
                       <div className="bg-gray-50 text-[10px] text-gray-500 px-2 py-1 text-center border-t border-gray-100 font-mono">
                           SCREEN CAPTURE
                       </div>
                   </div>
                )}

                {/* Text Bubble */}
                {msg.text && (
                    <div 
                    className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm leading-relaxed ${
                        msg.role === 'user' 
                        ? 'bg-blue-600 text-white rounded-tr-none' 
                        : msg.isError 
                            ? 'bg-red-50 text-red-600 border border-red-100 rounded-tl-none'
                            : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                    }`}
                    >
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                    </div>
                )}

                {/* Tool Result: Schematic */}
                {msg.toolCallResult?.type === 'schematic' && (
                    <div className="mt-2 max-w-[95%] bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                        <div className="bg-slate-100 px-3 py-1.5 border-b border-gray-200 flex items-center gap-2">
                             <Icons.Layers size={14} className="text-slate-500"/>
                             <span className="text-xs font-bold text-slate-700 uppercase">Generated Schematic</span>
                        </div>
                        <img src={msg.toolCallResult.data} alt="Schematic" className="w-full h-auto p-2" />
                    </div>
                )}

                {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 ml-1 max-w-[85%] flex flex-wrap gap-2">
                        {msg.sources.map((source, i) => (
                            <a 
                                key={i} 
                                href={source.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[10px] bg-white border border-gray-200 px-2 py-1 rounded-full text-blue-600 hover:bg-blue-50 transition-colors"
                            >
                                <Icons.Search size={10} /> {source.title.substring(0, 20)}...
                            </a>
                        ))}
                    </div>
                )}
              </div>
            ))}
            
            {isThinking && (
              <div className="flex justify-start items-center gap-2 pl-1">
                 <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 p-[2px] animate-spin">
                    <div className="w-full h-full bg-white rounded-full"></div>
                 </div>
                 <span className="text-xs text-gray-400 font-medium animate-pulse">
                    {useSearch ? "Searching..." : "Processing..."}
                 </span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-3 bg-white border-t border-gray-200">
             
             {/* Toolbar */}
             <div className="flex items-center gap-2 mb-2 px-1">
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileSelect} 
                />
                
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
                    title="Upload File"
                >
                    <Icons.Image size={16}/> Upload
                </button>
                
                <button 
                    onClick={startSnipping}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-1 text-xs font-medium"
                    title="Snipping Tool"
                >
                    <Icons.Activity size={16}/> Capture
                </button>
                
                {useSearch && (
                    <span className="ml-auto text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">
                        WEB SEARCH ON
                    </span>
                )}
             </div>

             {/* Attachment Preview */}
             {attachment && (
                 <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg mb-2 border border-gray-200">
                     <img src={attachment} alt="Preview" className="w-8 h-8 object-cover rounded bg-white border border-gray-100" />
                     <span className="text-xs text-gray-600 truncate flex-1 font-mono">
                       {attachment.includes('svg') ? 'Schematic.svg' : 'Screen_Capture.png'}
                     </span>
                     <button onClick={() => setAttachment(null)} className="text-gray-400 hover:text-red-500">
                         <Icons.XCircle size={14}/>
                     </button>
                 </div>
             )}

            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-2 py-2 border border-gray-200 focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-300 transition-all">
              <button
                onClick={handleMicClick}
                className={`p-2 rounded-lg transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-200'}`}
              >
                  {isListening ? <Icons.Activity size={16}/> : <Icons.Mic size={16} />} 
              </button>

              <input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder={isListening ? "Listening..." : "Ask (e.g., 'Show schematic for Motor 1')"}
                className="flex-1 bg-transparent text-sm focus:outline-none text-gray-700 min-w-0"
                disabled={isThinking}
              />
              <button 
                onClick={handleSend}
                disabled={(!input.trim() && !attachment) || isThinking}
                className={`p-2 rounded-lg transition-colors flex-shrink-0 ${input.trim() || attachment ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' : 'bg-gray-200 text-gray-400'}`}
              >
                <Icons.ArrowRight size={16} />
              </button>
            </div>
            <div className="text-[10px] text-center text-gray-400 mt-2 flex items-center justify-center gap-1">
                <Icons.ShieldCheck size={10} /> Secure Industrial Environment
            </div>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      {!isSnipping && (
        <button 
            onClick={() => setIsOpen(!isOpen)}
            className={`pointer-events-auto h-14 w-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:scale-105 active:scale-95 border-2 border-white ${isOpen ? 'bg-gray-800 rotate-90' : 'bg-blue-600'}`}
        >
            {isOpen ? (
                <Icons.XCircle className="text-white" size={28} />
            ) : (
                <Icons.BrainCircuit className="text-white" size={28} />
            )}
        </button>
      )}
    </div>
    </div>
  );
};

export default CognitiveAssistant;