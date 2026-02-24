
import React from 'react';
import { HistoryEntry } from '../types';

interface DetectionListProps {
  history: HistoryEntry[];
}

export const DetectionList: React.FC<DetectionListProps> = ({ history }) => {
  if (history.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-700 space-y-3 opacity-40 py-10">
        <div className="w-16 h-16 rounded-full border-2 border-dashed border-slate-800 flex items-center justify-center">
          <i className="fas fa-archive text-2xl"></i>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em]">Archive Empty</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
      {history.map((entry) => (
        <div
          key={entry.id}
          className="bg-slate-800/40 border border-slate-800 rounded-2xl p-4 space-y-4 hover:border-slate-700 transition-all group"
        >
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <i className="far fa-clock text-slate-500 text-[10px]"></i>
              <span className="text-[10px] font-mono text-slate-400 font-bold tracking-tighter">
                {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
            <span className="text-[8px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest border border-blue-500/10">
              {entry.modelUsed}
            </span>
          </div>

          <div className="flex space-x-4">
            {entry.thumbnail && (
              <div className="w-24 h-16 rounded-xl overflow-hidden border border-white/5 flex-shrink-0 bg-black shadow-lg shadow-black/40">
                <img src={entry.thumbnail} alt="Scan" className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" />
              </div>
            )}

            <div className="flex-1 flex flex-wrap gap-2 content-start pt-1">
              {entry.detections.length === 0 ? (
                <span className="text-[10px] text-slate-500 italic font-medium">No matches found</span>
              ) : (
                entry.detections.map((det, idx) => (
                  <div
                    key={`${entry.id}-${idx}`}
                    className="flex items-center space-x-2 bg-slate-900/60 border border-white/5 px-2.5 py-1.5 rounded-lg"
                  >
                    <span className="text-[11px] font-bold text-slate-200 capitalize tracking-tight">{det.label}</span>
                    <div className="h-3 w-px bg-slate-700"></div>
                    <span className="text-[9px] font-mono font-bold text-blue-400">{(det.confidence * 100).toFixed(0)}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
