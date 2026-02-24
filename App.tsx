
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CameraView } from './components/CameraView';
import { Overlay } from './components/Overlay';
import { ControlPanel } from './components/ControlPanel';
import { DetectionList } from './components/DetectionList';
import { detectObjectsLocal, loadModel } from './services/detectionService';
import { detectFacesLocal, loadFaceModel } from './services/faceDetectionService';
import { AppStatus, Detection, HistoryEntry } from './types';

// Map common synonyms to COCO-SSD labels
const SYNONYMS: Record<string, string[]> = {
  'cell phone': ['mobile', 'phone', 'smartphone', 'iphone', 'android', 'cellphone'],
  'laptop': ['computer', 'pc', 'notebook', 'macbook'],
  'remote': ['clicker', 'controller'],
  'couch': ['sofa'],
  'potted plant': ['plant', 'flower'],
  'dining table': ['table', 'desk'],
  'cup': ['glass', 'mug', 'coffee'],
  'chair': ['seat', 'stool'],
  'person': ['human', 'man', 'woman', 'child']
};

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [targetObject, setTargetObject] = useState('all');
  const [selectedModel, setSelectedModel] = useState<'objects' | 'faces'>('objects');
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.4);
  const [isBurstMode, setIsBurstMode] = useState(true); // Default to on for better UX
  const [useVoice, setUseVoice] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [analysisResultMsg, setAnalysisResultMsg] = useState<{ text: string, type: 'success' | 'info' | 'warn' } | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const targetObjectRef = useRef(targetObject);

  // Sync ref with state for use in callbacks without triggering recreation
  useEffect(() => {
    targetObjectRef.current = targetObject;
  }, [targetObject]);

  // Memoize camera callbacks to prevent CameraView restarts
  const handleCameraError = useCallback((msg: string) => setError(msg), []);
  const handleCameraReady = useCallback(() => setError(null), []);

  // Pre-load models
  useEffect(() => {
    loadModel().catch(console.error);
    loadFaceModel().catch(console.error);
  }, []);

  const announceDetections = (detections: Detection[]) => {
    if (!useVoice || detections.length === 0) return;

    const labels = detections.map(d => d.label);
    const uniqueLabels = [...new Set(labels)];
    const text = selectedModel === 'faces'
      ? `Found ${detections.length} faces`
      : `Detected: ${uniqueLabels.join(', ')}`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const captureThumbnail = (element?: HTMLVideoElement | HTMLImageElement): string | undefined => {
    const target = element || videoRef.current;
    if (!target) return undefined;

    const canvas = document.createElement('canvas');
    const width = target instanceof HTMLVideoElement ? target.videoWidth : target.width;
    const height = target instanceof HTMLVideoElement ? target.videoHeight : target.height;

    const ratio = width / height;
    canvas.width = 160;
    canvas.height = 160 / ratio;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(target, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.5);
    }
    return undefined;
  };

  const calculateIoU = (boxA: [number, number, number, number], boxB: [number, number, number, number]) => {
    const [y1A, x1A, y2A, x2A] = boxA;
    const [y1B, x1B, y2B, x2B] = boxB;

    const xA = Math.max(x1A, x1B);
    const yA = Math.max(y1A, y1B);
    const xB = Math.min(x2A, x2B);
    const yB = Math.min(y2A, y2B);

    const interArea = Math.max(0, xB - xA) * Math.max(0, yB - yA);
    const boxAArea = (x2A - x1A) * (y2A - y1A);
    const boxBArea = (x2B - x1B) * (y2B - y1B);

    return interArea / (boxAArea + boxBArea - interArea);
  };

  const deduplicateDetections = (allDetections: Detection[]): Detection[] => {
    if (allDetections.length <= 1) return allDetections;

    // Sort by confidence so we keep the best ones
    const sorted = [...allDetections].sort((a, b) => b.confidence - a.confidence);
    const result: Detection[] = [];

    for (const current of sorted) {
      let isDuplicate = false;
      for (const existing of result) {
        if (current.label === existing.label) {
          const iou = calculateIoU(current.box_2d, existing.box_2d);
          if (iou > 0.5) {
            isDuplicate = true;
            break;
          }
        }
      }
      if (!isDuplicate) result.push(current);
    }
    return result;
  };

  const runDetection = useCallback(async (element?: HTMLVideoElement | HTMLImageElement): Promise<Detection[]> => {
    const target = element || videoRef.current;
    if (!target) return [];

    try {
      let results: Detection[] = [];
      if (selectedModel === 'objects') {
        results = await detectObjectsLocal(target);
      } else {
        results = await detectFacesLocal(target);
      }

      const currentFilter = targetObjectRef.current.toLowerCase();
      return results.filter(det => {
        const label = det.label.toLowerCase();
        let isTargetMatch = currentFilter === 'all';
        if (!isTargetMatch) {
          if (label.includes(currentFilter)) {
            isTargetMatch = true;
          } else {
            const synonyms = SYNONYMS[label] || [];
            if (synonyms.some(s => s.includes(currentFilter) || currentFilter.includes(s))) {
              isTargetMatch = true;
            }
          }
        }
        const matchesConfidence = det.confidence >= confidenceThreshold;
        return (selectedModel === 'faces' || isTargetMatch) && matchesConfidence;
      });
    } catch (err) {
      console.error("Detection error:", err);
      return [];
    }
  }, [confidenceThreshold, selectedModel]);

  const performAnalysis = useCallback(async () => {
    if (isAnalyzing) return;
    setPreviewImage(null);
    setIsAnalyzing(true);
    setStatus(AppStatus.SCANNING);

    let combinedResults: Detection[] = [];

    if (isBurstMode) {
      // Capture 3 shots with a tiny delay
      for (let i = 0; i < 3; i++) {
        const results = await runDetection();
        combinedResults = [...combinedResults, ...results];
        // Wait 80ms between shots to allow for minor motion differences
        if (i < 2) await new Promise(resolve => setTimeout(resolve, 80));
      }
      combinedResults = deduplicateDetections(combinedResults);
    } else {
      combinedResults = await runDetection();
    }

    setDetections(combinedResults);

    // Log to history
    const thumbnail = captureThumbnail();
    const newEntry: HistoryEntry = {
      id: `entry-${Date.now()}`,
      timestamp: Date.now(),
      thumbnail,
      detections: combinedResults,
      modelUsed: selectedModel === 'objects' ? 'COCO-SSD' : 'BlazeFace'
    };
    setHistory(prev => [newEntry, ...prev].slice(0, 50));

    // Feedback
    if (combinedResults.length > 0) {
      setAnalysisResultMsg({
        text: `Found ${combinedResults.length} ${combinedResults.length === 1 ? 'object' : 'objects'}`,
        type: 'success'
      });
      announceDetections(combinedResults);
    } else {
      setAnalysisResultMsg({ text: 'No matches found', type: 'warn' });
    }

    setTimeout(() => {
      setIsAnalyzing(false);
      setStatus(AppStatus.IDLE);
      setAnalysisResultMsg(null);
    }, 500);
  }, [runDetection, isAnalyzing, isBurstMode, selectedModel]);

  const handleImageUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const imageData = e.target?.result as string;
      const img = new Image();
      img.onload = async () => {
        setIsAnalyzing(true);
        setStatus(AppStatus.SCANNING);
        setPreviewImage(imageData);
        const results = await runDetection(img);
        setDetections(results);

        const thumbnail = captureThumbnail(img);
        setHistory(prev => [{
          id: `entry-${Date.now()}`,
          timestamp: Date.now(),
          thumbnail,
          detections: results,
          modelUsed: selectedModel === 'objects' ? 'COCO-SSD' : 'BlazeFace'
        }, ...prev].slice(0, 50));

        setTimeout(() => {
          setIsAnalyzing(false);
          setStatus(AppStatus.IDLE);
        }, 500);
      };
      img.src = imageData;
    };
    reader.readAsDataURL(file);
  };

  const exportReport = () => {
    let source: HTMLVideoElement | HTMLImageElement | null = null;
    let width = 0; let height = 0;

    if (previewImage) {
      const img = document.querySelector('#preview-img') as HTMLImageElement;
      if (img) { source = img; width = img.naturalWidth; height = img.naturalHeight; }
    } else if (videoRef.current) {
      source = videoRef.current; width = videoRef.current.videoWidth; height = videoRef.current.videoHeight;
    }

    if (!source || !width || !height) return;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(source, 0, 0);

    detections.forEach(det => {
      const [ymin, xmin, ymax, xmax] = det.box_2d;
      const x = (xmin / 1000) * canvas.width;
      const y = (ymin / 1000) * canvas.height;
      const w = ((xmax - xmin) / 1000) * canvas.width;
      const h = ((ymax - ymin) / 1000) * canvas.height;
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#3b82f6'; ctx.fillRect(x, y - 25, w > 180 ? 180 : w, 25);
      ctx.fillStyle = 'white'; ctx.font = 'bold 14px Arial';
      ctx.fillText(`${det.label.toUpperCase()} (${(det.confidence * 100).toFixed(0)}%)`, x + 5, y - 7);
    });

    const link = document.createElement('a');
    link.download = `VisionGuard-Report-${new Date().toISOString().split('T')[0]}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-hidden bg-slate-950">
      <div className="w-full lg:w-96 border-r border-slate-800 bg-slate-900/50 flex flex-col p-6 space-y-6">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <i className="fas fa-eye text-white text-xl"></i>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">VisionGuard AI</h1>
            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest">Inspection Suite Pro</p>
          </div>
        </div>

        <ControlPanel
          targetObject={targetObject}
          setTargetObject={setTargetObject}
          selectedModel={selectedModel}
          setSelectedModel={setSelectedModel}
          confidenceThreshold={confidenceThreshold}
          setConfidenceThreshold={setConfidenceThreshold}
          isBurstMode={isBurstMode}
          setIsBurstMode={setIsBurstMode}
          useVoice={useVoice}
          setUseVoice={setUseVoice}
          status={status}
          isAnalyzing={isAnalyzing}
          onAnalyze={performAnalysis}
          onUpload={handleImageUpload}
          onExport={exportReport}
          onReset={() => {
            setDetections([]);
            setHistory([]);
            setPreviewImage(null);
          }}
        />

        <div className="flex-1 overflow-hidden flex flex-col pt-2">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Inspection Logs</h2>
            <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">{history.length}</span>
          </div>
          <DetectionList history={history} />
        </div>
      </div>

      <div className="flex-1 relative flex flex-col items-center justify-center p-4 lg:p-8 bg-black/40">
        {error && (
          <div className="absolute top-4 left-4 right-4 bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-lg flex items-center space-x-3 z-50">
            <i className="fas fa-exclamation-triangle"></i>
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

        {analysisResultMsg && (
          <div className={`absolute top-20 px-6 py-2 rounded-full border z-50 flex items-center space-x-2 animate-in fade-in zoom-in duration-300 ${analysisResultMsg.type === 'success' ? 'bg-green-500/10 border-green-500/50 text-green-400 shadow-[0_0_20px_rgba(34,197,94,0.2)]' :
              analysisResultMsg.type === 'warn' ? 'bg-yellow-500/10 border-yellow-500/50 text-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.2)]' :
                'bg-blue-500/10 border-blue-500/50 text-blue-400'
            }`}>
            <i className={`fas ${analysisResultMsg.type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}`}></i>
            <span className="text-sm font-bold uppercase tracking-wider">{analysisResultMsg.text}</span>
          </div>
        )}

        <div className="relative w-full max-w-5xl aspect-video bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)]">
          {previewImage ? (
            <div className="w-full h-full relative flex items-center justify-center bg-black">
              <img id="preview-img" src={previewImage} alt="Analysis Preview" className="max-w-full max-h-full object-contain" />
              <button
                onClick={() => { setPreviewImage(null); setDetections([]); }}
                className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 text-white px-4 py-2 rounded-xl border border-white/10 text-xs font-bold transition-all flex items-center space-x-2 z-40"
              >
                <i className="fas fa-video"></i>
                <span>LIVE CAMERA</span>
              </button>
            </div>
          ) : (
            <CameraView videoRef={videoRef} onError={handleCameraError} onReady={handleCameraReady} />
          )}

          <Overlay detections={detections} isScanning={status === AppStatus.SCANNING || isAnalyzing} />

          <div className="absolute bottom-6 left-6 flex items-center space-x-4 z-30">
            <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/5 text-[10px] font-mono shadow-xl flex items-center space-x-2">
              <span className="text-slate-500 uppercase tracking-wider">Source:</span>
              <span className="text-blue-400 font-bold uppercase">{previewImage ? 'FILE' : 'WEBCAM'}</span>
            </div>
            <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/5 text-[10px] font-mono shadow-xl flex items-center space-x-2">
              <span className="text-slate-500 uppercase tracking-wider">Engine:</span>
              <span className="text-blue-400 font-bold uppercase">{selectedModel} {isBurstMode ? 'BURST' : 'ON-DEMAND'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
