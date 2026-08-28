import React, { useState } from 'react';
import { ReceiptData, Person, ItemAssignment, CalculationSummary, ReceiptItem } from '../types';
import { ReceiptItemRow } from './ReceiptItemRow';
import { ReceiptTotalsCard } from './ReceiptTotalsCard';
import { Store, Calendar, Plus, Search, Receipt, Image as ImageIcon } from 'lucide-react';

interface ReceiptLeftPaneProps {
  receipt: ReceiptData;
  assignments: ItemAssignment[];
  people: Person[];
  summary: CalculationSummary;
  onTogglePerson: (itemId: string, personId: string) => void;
  onSplitWithAll: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onOpenAddItem: () => void;
  onUpdateTip: (tipType: 'percentage' | 'fixed', tipValue: number) => void;
  onUpdateTax: (taxValue: number) => void;
  onUpdateDiscount: (discountValue: number) => void;
}

export const ReceiptLeftPane: React.FC<ReceiptLeftPaneProps> = ({
  receipt,
  assignments,
  people,
  summary,
  onTogglePerson,
  onSplitWithAll,
  onDeleteItem,
  onOpenAddItem,
  onUpdateTip,
  onUpdateTax,
  onUpdateDiscount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showImagePreview, setShowImagePreview] = useState(false);

  const filteredItems = receipt.items.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.category && item.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="h-full flex flex-col bg-slate-950/40 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800/80 overflow-hidden">
      {/* Receipt Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800/80 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="font-black text-slate-900 dark:text-white text-lg tracking-tight truncate">
                {receipt.merchantName}
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {receipt.date || 'Recent Receipt'}
              </span>
              <span>•</span>
              <span>{receipt.items.length} line items</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {receipt.imageUrl && (
              <button
                onClick={() => setShowImagePreview(!showImagePreview)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-xs flex items-center gap-1.5 font-medium"
                title="View uploaded receipt photo"
              >
                <ImageIcon className="w-3.5 h-3.5 text-emerald-500" />
                <span className="hidden sm:inline">Photo</span>
              </button>
            )}
            <button
              onClick={onOpenAddItem}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>
        </div>

        {/* Receipt Image Popover/Preview */}
        {showImagePreview && receipt.imageUrl && (
          <div className="mt-3 p-2 bg-slate-900 rounded-xl border border-slate-800 relative">
            <img
              src={receipt.imageUrl}
              alt="Uploaded receipt"
              className="w-full max-h-48 object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
            <button
              onClick={() => setShowImagePreview(false)}
              className="absolute top-3 right-3 text-xs bg-slate-950/80 text-white px-2 py-1 rounded-md"
            >
              Close
            </button>
          </div>
        )}

        {/* Search filter if > 4 items */}
        {receipt.items.length > 4 && (
          <div className="mt-3 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter receipt items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        )}
      </div>

      {/* Itemized List (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            <Receipt className="w-8 h-8 text-slate-500 mx-auto mb-2 opacity-50" />
            <p className="font-semibold text-slate-300">No items match your filter</p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const assignment = assignments.find((a) => a.itemId === item.id);
            return (
              <ReceiptItemRow
                key={item.id}
                item={item}
                assignment={assignment}
                people={people}
                currency={receipt.currency || '$'}
                onTogglePerson={onTogglePerson}
                onSplitWithAll={onSplitWithAll}
                onDeleteItem={onDeleteItem}
              />
            );
          })
        )}
      </div>

      {/* Totals Footer Card */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 bg-white/40 dark:bg-slate-950/80 backdrop-blur-sm shrink-0">
        <ReceiptTotalsCard
          receipt={receipt}
          summary={summary}
          onUpdateTip={onUpdateTip}
          onUpdateTax={onUpdateTax}
          onUpdateDiscount={onUpdateDiscount}
        />
      </div>
    </div>
  );
};
