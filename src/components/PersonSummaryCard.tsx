import React, { useState } from 'react';
import { PersonBreakdown } from '../types';
import { ChevronDown, ChevronUp, Copy, Check, Crown } from 'lucide-react';

interface PersonSummaryCardProps {
  breakdown: PersonBreakdown;
  currency: string;
  onSetPayer: (personId: string) => void;
  onRemovePerson?: (personId: string) => void;
}

export const PersonSummaryCard: React.FC<PersonSummaryCardProps> = ({
  breakdown,
  currency,
  onSetPayer,
  onRemovePerson,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const { person, assignedItems, itemsSubtotal, taxShare, tipShare, totalOwed } = breakdown;

  const handleCopy = () => {
    let msg = `${person.name}'s share: ${currency}${totalOwed.toFixed(2)}\n`;
    assignedItems.forEach((it) => {
      msg += `• ${it.item.name} (${it.fraction < 1 ? `1/${Math.round(1 / it.fraction)}` : 'full'}): ${currency}${it.cost.toFixed(2)}\n`;
    });
    msg += `• Tax + Tip: ${currency}${(taxShare + tipShare).toFixed(2)}`;
    navigator.clipboard.writeText(msg);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-700">
      <div className="flex items-center justify-between gap-3">
        {/* Person avatar & details */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white shadow-sm shrink-0"
            style={{ backgroundColor: person.color }}
          >
            {person.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 dark:text-white text-xs truncate">
                {person.name}
              </span>
              {person.isPayer && (
                <span className="inline-flex items-center gap-0.5 text-[9px] bg-amber-500/20 text-amber-400 px-1.5 py-0.2 rounded font-semibold border border-amber-500/30">
                  <Crown className="w-2.5 h-2.5" /> Payer
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              {assignedItems.length} {assignedItems.length === 1 ? 'item' : 'items'}
            </div>
          </div>
        </div>

        {/* Total & Expand button */}
        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-sm font-black text-slate-900 dark:text-emerald-400">
              {currency}{totalOwed.toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">
              Incl. tax/tip
            </div>
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded item details */}
      {isExpanded && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs space-y-2">
          {assignedItems.length === 0 ? (
            <p className="text-slate-400 italic text-[11px] py-1">
              No items assigned to {person.name} yet.
            </p>
          ) : (
            <div className="space-y-1 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
              {assignedItems.map((itemDetail, idx) => (
                <div key={idx} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="truncate pr-2">
                    {itemDetail.item.name}
                    {itemDetail.fraction < 1 && (
                      <span className="text-slate-400 text-[10px] ml-1">
                        (1/{Math.round(1 / itemDetail.fraction)})
                      </span>
                    )}
                  </span>
                  <span className="font-semibold shrink-0">
                    {currency}{itemDetail.cost.toFixed(2)}
                  </span>
                </div>
              ))}

              <div className="pt-1.5 mt-1.5 border-t border-slate-200 dark:border-slate-800 text-[10px] text-slate-400 space-y-0.5">
                <div className="flex justify-between">
                  <span>Food Subtotal</span>
                  <span>{currency}{itemsSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax Share (Proportional)</span>
                  <span>+{currency}{taxShare.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tip Share (Proportional)</span>
                  <span>+{currency}{tipShare.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions for Person */}
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => onSetPayer(person.id)}
              className={`text-[10px] px-2 py-1 rounded-md font-medium transition-colors ${
                person.isPayer
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {person.isPayer ? '✓ Is Upfront Payer' : 'Set as Upfront Payer'}
            </button>

            <button
              onClick={handleCopy}
              className="text-[10px] flex items-center gap-1 text-slate-400 hover:text-emerald-400 transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy Share'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
