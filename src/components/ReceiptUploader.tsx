import React, { useState, useRef } from 'react';
import { Upload, Camera, FileImage, Sparkles, X, Loader2, AlertCircle } from 'lucide-react';

interface ReceiptUploaderProps {
  isOpen: boolean;
  onClose: () => void;
  onReceiptParsed: (receiptData: any) => void;
}

export const ReceiptUploader: React.FC<ReceiptUploaderProps> = ({
  isOpen,
  onClose,
  onReceiptParsed,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessImage = async (base64Image: string, mimeType: string) => {
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/parse-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Image,
          mimeType,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to parse receipt image');
      }

      const receipt = await response.json();
      receipt.imageUrl = base64Image;
      onReceiptParsed(receipt);
      onClose();
    } catch (err: any) {
      console.error('OCR Error:', err);
      setErrorMsg(err.message || 'Could not parse receipt image with Gemini. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreviewImage(result);
      handleProcessImage(result, file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Upload Receipt Image</h3>
              <p className="text-xs text-slate-400">Gemini will extract items, prices, and tax automatically</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isProcessing ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="relative mb-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center animate-pulse">
                  <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                </div>
                <Sparkles className="w-5 h-5 text-amber-400 absolute -top-1 -right-1 animate-bounce" />
              </div>
              <h4 className="font-bold text-white text-sm mb-1">Analyzing Receipt with Gemini...</h4>
              <p className="text-xs text-slate-400 max-w-xs">
                Scanning line items, prices, quantities, taxes, and merchant details.
              </p>
            </div>
          ) : (
            <>
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-700 bg-slate-800/40 hover:border-slate-500 hover:bg-slate-800/80'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                />

                <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-300 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Upload className="w-6 h-6 text-emerald-400" />
                </div>
                <p className="font-semibold text-sm text-slate-200">
                  Drag and drop your receipt image here
                </p>
                <p className="text-xs text-slate-400 mt-1">or click to browse from your device</p>
                <span className="mt-3 text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                  PNG, JPG, JPEG, WEBP up to 25MB
                </span>
              </div>

              {/* Sample Receipts Quick Load */}
              <div className="mt-6 pt-5 border-t border-slate-800">
                <p className="text-xs font-semibold text-slate-400 mb-2.5">
                  Don't have a photo handy? Try a demo receipt:
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() => {
                      onReceiptParsed({
                        id: `receipt-sample-1`,
                        merchantName: 'Olive Garden Italian Kitchen',
                        date: '2026-08-28 20:30',
                        currency: '$',
                        items: [
                          { id: 'og-1', name: 'Tour of Italy Trio', price: 21.99, quantity: 1, category: 'Mains' },
                          { id: 'og-2', name: 'Chicken Alfredo Fettuccine', price: 19.49, quantity: 1, category: 'Mains' },
                          { id: 'og-3', name: 'Shrimp Carbonara Pasta', price: 20.99, quantity: 1, category: 'Mains' },
                          { id: 'og-4', name: 'Stuffed Ziti Fritta', price: 9.79, quantity: 1, category: 'Appetizer' },
                          { id: 'og-5', name: 'Italian Margarita', price: 8.50, quantity: 2, category: 'Drinks' },
                          { id: 'og-6', name: 'Black Tie Mousse Cake', price: 9.29, quantity: 1, category: 'Dessert' },
                        ],
                        subtotal: 98.55,
                        tax: 8.87,
                        tip: 17.74,
                        tipType: 'percentage',
                        tipPercentage: 18,
                        discount: 0,
                        serviceFee: 0,
                        total: 125.16,
                      });
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-left border border-slate-700 transition-colors"
                  >
                    <div className="font-semibold text-slate-200">Olive Garden Dinner</div>
                    <div className="text-[11px] text-slate-400">$125.16 • 6 items</div>
                  </button>

                  <button
                    onClick={() => {
                      onReceiptParsed({
                        id: `receipt-sample-2`,
                        merchantName: 'Blue Bottle Cafe & Bakery',
                        date: '2026-08-28 09:15',
                        currency: '$',
                        items: [
                          { id: 'bb-1', name: 'New Orleans Iced Coffee', price: 6.00, quantity: 2, category: 'Coffee' },
                          { id: 'bb-2', name: 'Avocado Toast with Zaatar', price: 12.50, quantity: 1, category: 'Food' },
                          { id: 'bb-3', name: 'Almond Croissant', price: 5.50, quantity: 2, category: 'Bakery' },
                          { id: 'bb-4', name: 'Matcha Latte with Oat Milk', price: 7.00, quantity: 1, category: 'Tea' },
                        ],
                        subtotal: 42.50,
                        tax: 3.82,
                        tip: 6.38,
                        tipType: 'percentage',
                        tipPercentage: 15,
                        discount: 0,
                        serviceFee: 0,
                        total: 52.70,
                      });
                      onClose();
                    }}
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-left border border-slate-700 transition-colors"
                  >
                    <div className="font-semibold text-slate-200">Blue Bottle Coffee</div>
                    <div className="text-[11px] text-slate-400">$52.70 • 4 items</div>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
