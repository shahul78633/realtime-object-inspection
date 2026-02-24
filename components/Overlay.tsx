
import React from 'react';
import { Detection } from '../types';

interface OverlayProps {
  detections: Detection[];
  isScanning: boolean;
}

export const Overlay: React.FC<OverlayProps> = ({ detections, isScanning }) => {
  return (
    <div className="absolute inset-0 pointer-events-none z-20">
      {/* Scanning Line Animation */}
      {isScanning && <div className="scanning-line" />}

      <svg className="w-full h-full" viewBox="0 0 1000 1000" preserveAspectRatio="none">
        {detections.map((detection) => {
          const [ymin, xmin, ymax, xmax] = detection.box_2d;
          const width = xmax - xmin;
          const height = ymax - ymin;

          return (
            <g key={detection.id}>
              {/* Animated Bounding Box */}
              <rect
                x={xmin}
                y={ymin}
                width={width}
                height={height}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="4"
                className="transition-all duration-300 ease-in-out"
                style={{
                  filter: 'drop-shadow(0 0 8px rgba(59, 130, 246, 0.5))',
                  strokeDasharray: '20, 10'
                }}
              />
              
              {/* Corner Accents */}
              <path d={`M ${xmin} ${ymin+20} L ${xmin} ${ymin} L ${xmin+20} ${ymin}`} fill="none" stroke="#60a5fa" strokeWidth="8" />
              <path d={`M ${xmax-20} ${ymin} L ${xmax} ${ymin} L ${xmax} ${ymin+20}`} fill="none" stroke="#60a5fa" strokeWidth="8" />
              <path d={`M ${xmax} ${ymax-20} L ${xmax} ${ymax} L ${xmax-20} ${ymax}`} fill="none" stroke="#60a5fa" strokeWidth="8" />
              <path d={`M ${xmin+20} ${ymax} L ${xmin} ${ymax} L ${xmin} ${ymax-20}`} fill="none" stroke="#60a5fa" strokeWidth="8" />

              {/* Label Tag */}
              <foreignObject x={xmin} y={ymin - 40} width="250" height="40">
                <div className="flex items-center">
                  <span className="bg-blue-600 text-white text-[10px] md:text-sm font-bold px-2 py-0.5 rounded-t-md whitespace-nowrap uppercase tracking-wide flex items-center space-x-1">
                    <i className="fas fa-tag text-[8px]"></i>
                    <span>{detection.label} ({(detection.confidence * 100).toFixed(0)}%)</span>
                  </span>
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>

      {/* If no detections but scanning, show some subtle feedback */}
      {isScanning && detections.length === 0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center opacity-30">
          <i className="fas fa-radar text-4xl mb-2 animate-pulse"></i>
          <p className="text-xs font-mono uppercase tracking-[0.2em]">Searching for patterns...</p>
        </div>
      )}
    </div>
  );
};
