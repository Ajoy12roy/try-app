import React, { useState } from 'react';
import { X, Copy, Check, Share2, Users, DollarSign, Send } from 'lucide-react';
import { ReceiptData, CalculationSummary } from '../types';
import { generateSplitSummaryText } from '../utils/calculator';

interface SettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipt: ReceiptData;
  summary: CalculationSummary;
}

export const SettlementModal: React.FC<SettlementModalProps> = ({
  isOpen,
  onClose,
  receipt,
  summary,
}) => {
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedPersonId, setCopiedPersonId] = useState<string | null>(null);

  if (!isOpen) return null;

  const currency = receipt.currency || '$';
  const fullSummaryText = generateSplitSummaryText(receipt, summary);

  const handleCopyAll = () => {
    navigator.clipboard.writeText(fullSummaryText);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleCopyPerson = (personBreakdown: any) => {
    let text = `Hey ${personBreakdown.person.name}! Here is your share for ${receipt.merchantName}:\n`;
    text += `Total: ${currency}${personBreakdown.totalOwed.toFixed(2)}\n`;
    personBreakdown.assignedItems.forEach((i: any) => {
      const splitNote = i.fraction < 1 ? ` (split)` : '';
      text += `• ${i.item.name}${splitNote}: ${currency}${i.cost.toFixed(2)}\n`;
    });
    text += `• Tax: ${currency}${personBreakdown.taxShare.toFixed(2)} | Tip: ${currency}${personBreakdown.tipShare.toFixed(2)}\n`;
    if (summary.payer) {
      text += `Please send to ${summary.payer.name}!`;
    }

    navigator.clipboard.writeText(text);
    setCopiedPersonId(personBreakdown.person.id);
    setTimeout(() => setCopiedPersonId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl flex flex-col overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Bill Split Summary</h3>
              <p className="text-xs text-slate-400">
                {receipt.merchantName} • {currency}{summary.totalBill.toFixed(2)} total
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Action Bar */}
          <div className="flex items-center justify-between gap-3 bg-slate-800/60 p-3.5 rounded-2xl border border-slate-700/60">
            <div>
              <div className="font-semibold text-xs text-white">Copy Full Group Breakdown</div>
              <div className="text-[11px] text-slate-400">Ready formatted for WhatsApp, iMessage, or Slack</div>
            </div>
            <button
              onClick={handleCopyAll}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
            >
              {copiedAll ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedAll ? 'Copied!' : 'Copy All'}</span>
            </button>
          </div>

          {/* People Breakdown Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" /> Individual Shares
            </h4>

            {summary.peopleBreakdowns.map((p) => {
              const isCopied = copiedPersonId === p.person.id;
              return (
                <div
                  key={p.person.id}
                  className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-4 transition-all hover:border-slate-600"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-sm"
                        style={{ backgroundColor: p.person.color }}
                      >
                        {p.person.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-white flex items-center gap-2">
                          <span>{p.person.name}</span>
                          {p.person.isPayer && (
                            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                              Paid the Bill
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.assignedItems.length} items • Subtotal: {currency}{p.itemsSubtotal.toFixed(2)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-3">
                      <div>
                        <div className="text-base font-black text-emerald-400">
                          {currency}{p.totalOwed.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-400">Total Owed</div>
                      </div>

                      <button
                        onClick={() => handleCopyPerson(p)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
                        title="Copy share message for this person"
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Send className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="bg-slate-900/60 rounded-xl p-2.5 text-xs space-y-1 mt-2">
                    {p.assignedItems.map((itemDetail, idx) => (
                      <div key={idx} className="flex justify-between text-slate-300">
                        <span className="text-slate-400">
                          {itemDetail.item.name}
                          {itemDetail.fraction < 1 && (
                            <span className="text-slate-500 ml-1">
                              (1/{Math.round(1 / itemDetail.fraction)})
                            </span>
                          )}
                        </span>
                        <span className="font-medium text-slate-200">
                          {currency}{itemDetail.cost.toFixed(2)}
                        </span>
                      </div>
                    ))}
                    <div className="pt-1.5 mt-1.5 border-t border-slate-800 flex justify-between text-[11px] text-slate-400">
                      <span>Proportional Tax ({currency}{p.taxShare.toFixed(2)}) + Tip ({currency}{p.tipShare.toFixed(2)})</span>
                      <span className="text-emerald-400">+{currency}{(p.taxShare + p.tipShare).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Raw Text Preview */}
          <div className="pt-4 border-t border-slate-800">
            <h4 className="text-xs font-semibold text-slate-400 mb-2">Message Preview</h4>
            <pre className="bg-slate-950 p-3.5 rounded-xl text-[11px] font-mono text-slate-300 whitespace-pre-wrap border border-slate-800 max-h-40 overflow-y-auto">
              {fullSummaryText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
