import React from 'react';
import { Receipt, Sparkles, Share2, RefreshCw, Upload, FileText } from 'lucide-react';
import { SAMPLE_RECEIPTS } from '../data/sampleReceipts';
import { ReceiptData } from '../types';

interface NavbarProps {
  currentReceipt: ReceiptData;
  onSelectSample: (receipt: ReceiptData) => void;
  onOpenUpload: () => void;
  onOpenShare: () => void;
  onReset: () => void;
  isProcessing?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentReceipt,
  onSelectSample,
  onOpenUpload,
  onOpenShare,
  onReset,
  isProcessing = false,
}) => {
  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white px-4 py-3 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Receipt className="w-5 h-5 text-slate-950 font-bold" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-white">BillSplit</span>
              <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2 py-0.5 rounded-full font-semibold border border-emerald-500/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> AI
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">AI-Parsed Receipt & Smart Chat Splitter</p>
          </div>
        </div>

        {/* Samples & Upload Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Sample Selector */}
          <div className="flex items-center bg-slate-800/80 rounded-lg p-1 border border-slate-700/60 text-xs">
            <span className="text-slate-400 px-2 flex items-center gap-1 hidden md:inline-flex">
              <FileText className="w-3.5 h-3.5" /> Samples:
            </span>
            {SAMPLE_RECEIPTS.map((sample) => (
              <button
                key={sample.id}
                onClick={() => onSelectSample(sample)}
                className={`px-2.5 py-1.5 rounded-md font-medium transition-all ${
                  currentReceipt.id === sample.id
                    ? 'bg-emerald-500 text-slate-950 shadow-sm font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
                title={sample.merchantName}
              >
                {sample.merchantName.split(' ')[0]}
              </button>
            ))}
          </div>

          {/* Upload Button */}
          <button
            onClick={onOpenUpload}
            disabled={isProcessing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload Receipt</span>
            <span className="sm:hidden">Upload</span>
          </button>

          {/* Share / Export */}
          <button
            onClick={onOpenShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium border border-slate-700 transition-all"
            title="Export & Copy Summary"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Share</span>
          </button>

          {/* Reset */}
          <button
            onClick={onReset}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 border border-slate-700 transition-all"
            title="Reset All Assignments"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
