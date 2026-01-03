
import React, { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { BatteryRecord } from '../types';
import { CheckCircle, Scan, X, ListChecks, ArrowRight } from 'lucide-react';

interface ScannerViewProps {
  onScanSuccess: (data: Partial<BatteryRecord>) => void;
  onClose: () => void;
  currentBatchCount: number;
}

const ScannerView: React.FC<ScannerViewProps> = ({ onScanSuccess, onClose, currentBatchCount }) => {
  const [lastScan, setLastScan] = useState<string | null>(null);
  const [scannedInSession, setScannedInSession] = useState<string[]>([]);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    scannerRef.current = new Html5QrcodeScanner(
      'qr-reader',
      { fps: 15, qrbox: { width: 250, height: 250 } },
      false
    );

    const onScan = (decodedText: string) => {
      // Avoid duplicate scans in the same quick session
      if (!scannedInSession.includes(decodedText)) {
        setLastScan(decodedText);
        setScannedInSession(prev => [decodedText, ...prev]);
        onScanSuccess({ serialNumber: decodedText });
        
        // Brief visual feedback reset
        setTimeout(() => setLastScan(null), 1500);
      }
    };

    scannerRef.current.render(onScan, (err) => {});

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error);
      }
    };
  }, [scannedInSession, onScanSuccess]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 sm:p-6">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b p-5 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-600">
              <Scan className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800 leading-none">Continuous Scan</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Batch Mode Active</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="rounded-full p-2 hover:bg-slate-200 transition-colors"
          >
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <div className="p-6">
          <div id="qr-reader" className="overflow-hidden rounded-2xl border-4 border-slate-100 shadow-inner" />
          
          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="flex-1 rounded-2xl bg-slate-50 p-4 border border-slate-100">
               <div className="flex items-center gap-2">
                 <ListChecks className="h-4 w-4 text-emerald-600" />
                 <span className="text-xs font-black text-slate-400 uppercase">Current Batch</span>
               </div>
               <p className="mt-1 text-2xl font-black text-slate-800">{currentBatchCount} <span className="text-sm font-bold text-slate-400">Batteries</span></p>
            </div>
            
            <button 
              onClick={onClose}
              className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-8 py-5 text-sm font-black text-white shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all active:scale-95"
            >
              Done <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {lastScan && (
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-500 p-4 text-white animate-in zoom-in duration-300">
              <CheckCircle className="h-6 w-6" />
              <div className="flex-1">
                <p className="text-xs font-black uppercase tracking-widest">Added to Batch</p>
                <p className="font-mono text-sm font-bold">{lastScan}</p>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {scannedInSession.map((sn, idx) => (
              <div key={idx} className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-mono font-bold text-slate-500 border border-slate-200">
                {sn}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScannerView;
