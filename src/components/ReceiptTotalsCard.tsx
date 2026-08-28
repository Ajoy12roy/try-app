import React, { useState } from 'react';
import { ReceiptData, CalculationSummary } from '../types';
import { Percent, DollarSign, AlertTriangle, CheckCircle2, Sliders } from 'lucide-react';

interface ReceiptTotalsCardProps {
  receipt: ReceiptData;
  summary: CalculationSummary;
  onUpdateTip: (tipType: 'percentage' | 'fixed', tipValue: number) => void;
  onUpdateTax: (taxValue: number) => void;
  onUpdateDiscount: (discountValue: number) => void;
}

export const ReceiptTotalsCard: React.FC<ReceiptTotalsCardProps> = ({
  receipt,
  summary,
  onUpdateTip,
  onUpdateTax,
  onUpdateDiscount,
}) => {
  const [isEditingAdvanced, setIsEditingAdvanced] = useState(false);
  const [customTax, setCustomTax] = useState(receipt.tax.toString());
  const [customDiscount, setCustomDiscount] = useState((receipt.discount || 0).toString());

  const currency = receipt.currency || '$';
  const tipOptions = [15, 18, 20, 25];

  const assignedPercentage =
    summary.subtotal > 0
      ? Math.min(100, Math.round((summary.totalAssignedItemCost / summary.subtotal) * 100))
      : 0;

  const handleSaveAdvanced = () => {
    const taxNum = parseFloat(customTax);
    const discNum = parseFloat(customDiscount);
    if (!isNaN(taxNum)) onUpdateTax(taxNum);
    if (!isNaN(discNum)) onUpdateDiscount(discNum);
    setIsEditingAdvanced(false);
  };

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-lg border border-slate-800">
      {/* Allocation Progress Banner */}
      <div className="mb-4 pb-3 border-b border-slate-800">
        <div className="flex items-center justify-between text-xs mb-1.5 font-medium">
          <span className="flex items-center gap-1 text-slate-300">
            {summary.isFullyAssigned ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            )}
            {summary.isFullyAssigned ? '100% of Items Assigned' : `${assignedPercentage}% Items Assigned`}
          </span>
          <span className="text-slate-400">
            {currency}{summary.totalAssignedItemCost.toFixed(2)} of {currency}{summary.subtotal.toFixed(2)}
          </span>
        </div>
        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              summary.isFullyAssigned ? 'bg-emerald-500' : 'bg-amber-400'
            }`}
            style={{ width: `${assignedPercentage}%` }}
          />
        </div>
        {summary.unassignedItemCost > 0 && (
          <p className="text-[11px] text-amber-300/90 mt-1.5 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            {currency}{summary.unassignedItemCost.toFixed(2)} remaining unallocated ({summary.unassignedItems.length} items)
          </p>
        )}
      </div>

      {/* Tip Quick Buttons */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
          <span>Tip Rate</span>
          <span className="text-emerald-400 font-bold">
            {receipt.tipType === 'percentage' ? `${receipt.tipPercentage}%` : `${currency}${receipt.tip.toFixed(2)}`} ({currency}{summary.tip.toFixed(2)})
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {tipOptions.map((pct) => (
            <button
              key={pct}
              onClick={() => onUpdateTip('percentage', pct)}
              className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
                receipt.tipType === 'percentage' && receipt.tipPercentage === pct
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 scale-[1.02]'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              {pct}%
            </button>
          ))}
          <button
            onClick={() => onUpdateTip('fixed', 0)}
            className={`py-1.5 rounded-lg text-xs font-semibold transition-all ${
              receipt.tip === 0
                ? 'bg-emerald-500 text-slate-950 shadow-md scale-[1.02]'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            0%
          </button>
        </div>
      </div>

      {/* Breakdown lines */}
      <div className="space-y-1.5 text-xs text-slate-300">
        <div className="flex justify-between">
          <span className="text-slate-400">Subtotal</span>
          <span className="font-medium">{currency}{summary.subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Tax (Proportional)</span>
          <span className="font-medium">{currency}{summary.tax.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Tip (Proportional)</span>
          <span className="font-medium text-emerald-400">{currency}{summary.tip.toFixed(2)}</span>
        </div>
        {summary.discount > 0 && (
          <div className="flex justify-between text-rose-400">
            <span>Discount</span>
            <span>-{currency}{summary.discount.toFixed(2)}</span>
          </div>
        )}
        {summary.serviceFee > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-400">Service Fee</span>
            <span>{currency}{summary.serviceFee.toFixed(2)}</span>
          </div>
        )}

        {/* Grand Total */}
        <div className="pt-2 mt-2 border-t border-slate-800 flex items-baseline justify-between">
          <div>
            <span className="text-sm font-bold text-white">Grand Total</span>
            <button
              onClick={() => setIsEditingAdvanced(!isEditingAdvanced)}
              className="ml-2 text-[10px] text-slate-400 hover:text-white underline inline-flex items-center gap-0.5"
            >
              <Sliders className="w-2.5 h-2.5" /> Adjust Tax/Disc
            </button>
          </div>
          <span className="text-lg font-black text-emerald-400 tracking-tight">
            {currency}{summary.totalBill.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Advanced Edit Panel */}
      {isEditingAdvanced && (
        <div className="mt-3 pt-3 border-t border-slate-800/80 bg-slate-950/60 p-3 rounded-xl">
          <h4 className="text-xs font-semibold text-white mb-2">Adjust Totals</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Tax Amount ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={customTax}
                onChange={(e) => setCustomTax(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Discount ({currency})</label>
              <input
                type="number"
                step="0.01"
                value={customDiscount}
                onChange={(e) => setCustomDiscount(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <button
              onClick={() => setIsEditingAdvanced(false)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveAdvanced}
              className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
