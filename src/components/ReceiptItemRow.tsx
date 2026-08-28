import React, { useState } from 'react';
import { ReceiptItem, Person, ItemAssignment } from '../types';
import { Users, Plus, Check, Trash2, Tag } from 'lucide-react';

interface ReceiptItemRowProps {
  item: ReceiptItem;
  assignment?: ItemAssignment;
  people: Person[];
  currency: string;
  onTogglePerson: (itemId: string, personId: string) => void;
  onSplitWithAll: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
}

export const ReceiptItemRow: React.FC<ReceiptItemRowProps> = ({
  item,
  assignment,
  people,
  currency,
  onTogglePerson,
  onSplitWithAll,
  onDeleteItem,
}) => {
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);
  const assignedPersonIds = assignment?.personIds || [];
  const assignedPeople = people.filter((p) => assignedPersonIds.includes(p.id));
  const isFullyUnassigned = assignedPeople.length === 0;

  const totalItemCost = item.price * (item.quantity || 1);
  const costPerPerson = assignedPeople.length > 0 ? totalItemCost / assignedPeople.length : totalItemCost;

  return (
    <div
      className={`group relative p-3.5 rounded-xl border transition-all duration-200 ${
        isFullyUnassigned
          ? 'bg-amber-500/5 border-amber-500/30 hover:border-amber-500/50'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        {/* Left item details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
              {item.name}
            </span>
            {item.quantity > 1 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                ×{item.quantity}
              </span>
            )}
            {item.category && (
              <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Tag className="w-2.5 h-2.5" />
                {item.category}
              </span>
            )}
          </div>

          {/* Price display */}
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-900 dark:text-emerald-400 text-sm">
              {currency}{totalItemCost.toFixed(2)}
            </span>
            {item.quantity > 1 && (
              <span className="text-slate-400 text-xs">
                ({currency}{item.price.toFixed(2)} each)
              </span>
            )}
            {assignedPeople.length > 1 && (
              <span className="text-slate-500 dark:text-slate-400 text-[11px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                {currency}{costPerPerson.toFixed(2)} each ({assignedPeople.length} people)
              </span>
            )}
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
          <button
            onClick={() => onSplitWithAll(item.id)}
            title="Split with Everyone in the group"
            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDeleteItem(item.id)}
            title="Delete Item"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Assignment Badges & Quick Click */}
      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          {assignedPeople.length === 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-100/60 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-300/40 dark:border-amber-700/30">
              Unassigned
            </span>
          ) : (
            assignedPeople.map((person) => (
              <span
                key={person.id}
                style={{
                  backgroundColor: `${person.color}18`,
                  borderColor: `${person.color}40`,
                  color: person.color,
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border transition-transform hover:scale-105"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: person.color }}
                />
                {person.name}
              </span>
            ))
          )}
        </div>

        {/* Quick Assign / Toggle Person Dropdown Trigger */}
        <div className="relative">
          <button
            onClick={() => setShowAssignDropdown(!showAssignDropdown)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-2 py-1 rounded-lg transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Assign</span>
          </button>

          {showAssignDropdown && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowAssignDropdown(false)}
              />
              <div className="absolute right-0 bottom-full mb-1 z-20 w-48 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 text-xs">
                <div className="font-semibold text-slate-500 dark:text-slate-400 px-2 py-1 uppercase text-[10px] tracking-wider">
                  Assign to:
                </div>
                {people.length === 0 ? (
                  <p className="px-2 py-2 text-slate-400 italic text-[11px]">
                    No people added yet. Type in chat or add person!
                  </p>
                ) : (
                  people.map((person) => {
                    const isSelected = assignedPersonIds.includes(person.id);
                    return (
                      <button
                        key={person.id}
                        onClick={() => {
                          onTogglePerson(item.id, person.id);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: person.color }}
                          />
                          <span>{person.name}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                    );
                  })
                )}
                <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-700">
                  <button
                    onClick={() => {
                      onSplitWithAll(item.id);
                      setShowAssignDropdown(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors font-medium"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Split with everyone</span>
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
