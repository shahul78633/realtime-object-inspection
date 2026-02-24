
import React from 'react';
import { AppStatus } from '../types';

interface ControlPanelProps {
  targetObject: string;
  setTargetObject: (val: string) => void;
  selectedModel: 'objects' | 'faces';
  setSelectedModel: (val: 'objects' | 'faces') => void;
  confidenceThreshold: number;
  setConfidenceThreshold: (val: number) => void;
  isBurstMode: boolean;
  setIsBurstMode: (val: boolean) => void;
  useVoice: boolean;
  setUseVoice: (val: boolean) => void;
  status: AppStatus;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  onUpload: (file: File) => void;
  onExport: () => void;
  onReset: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  targetObject,
  setTargetObject,
  selectedModel,
  setSelectedModel,
  confidenceThreshold,
  setConfidenceThreshold,
  isBurstMode,
  setIsBurstMode,
  useVoice,
  setUseVoice,
  status,
  isAnalyzing,
  onAnalyze,
  onUpload,
  onExport,
  onReset
}) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Target & Settings */}
      <div className="space-y-4">
        {/* Model Selector */}
        <div className="flex p-1 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <button
            onClick={() => setSelectedModel('objects')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-[10px] font-bold transition-all ${selectedModel === 'objects' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            <i className="fas fa-cube text-[8px]"></i>
            <span className="uppercase tracking-widest">Objects</span>
          </button>
          <button
            onClick={() => setSelectedModel('faces')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-[10px] font-bold transition-all ${selectedModel === 'faces' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
          >
            <i className="fas fa-smile text-[8px]"></i>
            <span className="uppercase tracking-widest">Faces</span>
          </button>
        </div>

        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={handleFileChange}
        />

        {selectedModel === 'objects' && (
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Analysis Target</label>
            <div className="relative">
              <input
                type="text"
                value={targetObject}
                onChange={(e) => setTargetObject(e.target.value)}
                disabled={isAnalyzing}
                className="w-full bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="e.g. mobile, computer, cup, person"
              />
              <i className="fas fa-bullseye absolute right-4 top-1/2 -translate-y-1/2 text-slate-600"></i>
            </div>
          </div>
        )}

        {/* Confidence Threshold */}
        <div className="space-y-3 p-4 bg-slate-800/40 border border-slate-700/50 rounded-2xl">
          <div className="flex justify-between items-center">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Min Confidence</label>
            <span className="text-xs font-mono font-bold text-blue-400">{(confidenceThreshold * 100).toFixed(0)}%</span>
          </div>
          <input
            type="range"
            min="0.1"
            max="0.95"
            step="0.05"
            value={confidenceThreshold}
            onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
            className="w-full h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
        </div>

        {/* Intelligence Options */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setIsBurstMode(!isBurstMode)}
            className={`flex flex-col items-start p-3 border rounded-2xl transition-all ${isBurstMode ? 'bg-blue-500/10 border-blue-500/40' : 'bg-slate-800/40 border-slate-700/50'}`}
          >
            <div className="flex items-center space-x-2 mb-1">
              <i className={`fas fa-bolt text-[10px] ${isBurstMode ? 'text-blue-400' : 'text-slate-500'}`}></i>
              <span className={`text-[10px] font-bold uppercase tracking-tighter ${isBurstMode ? 'text-blue-400' : 'text-slate-400'}`}>Burst Mode</span>
            </div>
            <span className="text-[9px] text-slate-500 font-medium leading-tight">3x sampling for move accuracy</span>
          </button>

          <button
            onClick={() => setUseVoice(!useVoice)}
            className={`flex flex-col items-start p-3 border rounded-2xl transition-all ${useVoice ? 'bg-indigo-500/10 border-indigo-500/40' : 'bg-slate-800/40 border-slate-700/50'}`}
          >
            <div className="flex items-center space-x-2 mb-1">
              <i className={`fas fa-microphone text-[10px] ${useVoice ? 'text-indigo-400' : 'text-slate-500'}`}></i>
              <span className={`text-[10px] font-bold uppercase tracking-tighter ${useVoice ? 'text-indigo-400' : 'text-slate-400'}`}>Voice Alert</span>
            </div>
            <span className="text-[9px] text-slate-500 font-medium leading-tight">Audio readout of results</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex space-x-2">
          <button
            onClick={onAnalyze}
            disabled={isAnalyzing}
            className={`flex-1 flex items-center justify-center space-x-3 px-6 py-4 rounded-xl font-bold transition-all transform active:scale-95 ${isAnalyzing
                ? 'bg-blue-600/50 text-white cursor-wait'
                : selectedModel === 'faces' ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20'
              }`}
          >
            <i className={`fas ${isAnalyzing ? 'fa-spinner fa-spin' : 'fa-search'}`}></i>
            <span className="tracking-wide uppercase">{isAnalyzing ? (isBurstMode ? 'Burst Scanning...' : 'Analyzing...') : `Analyze ${selectedModel === 'objects' ? 'Objects' : 'Faces'}`}</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isAnalyzing}
            className="bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 w-14 rounded-xl transition-all border border-slate-700 flex items-center justify-center shadow-lg"
            title="Upload Image"
          >
            <i className="fas fa-upload text-sm"></i>
          </button>

          <button
            onClick={onExport}
            className="bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 w-14 rounded-xl transition-all border border-slate-700 flex items-center justify-center shadow-lg"
            title="Export Report"
          >
            <i className="fas fa-file-export text-sm"></i>
          </button>
        </div>

        <button
          onClick={onReset}
          className="w-full bg-slate-900 border border-slate-800 text-slate-400 py-3 rounded-xl text-[10px] font-bold hover:bg-slate-800 hover:text-slate-200 transition-all flex items-center justify-center space-x-2 uppercase tracking-widest"
        >
          <i className="fas fa-trash-alt text-[8px]"></i>
          <span>Reset Analysis Session</span>
        </button>
      </div>
    </div>
  );
};
