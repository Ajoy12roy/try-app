import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Person, CalculationSummary, ReceiptData } from '../types';
import { ChatMessageBubble } from './ChatMessageBubble';
import { PersonSummaryCard } from './PersonSummaryCard';
import {
  Send,
  Sparkles,
  Bot,
  UserPlus,
  Users,
  MessageSquare,
  Calculator,
  Loader2,
  HelpCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface ChatRightPaneProps {
  receipt: ReceiptData;
  messages: ChatMessage[];
  people: Person[];
  summary: CalculationSummary;
  isProcessing: boolean;
  onSendMessage: (text: string) => void;
  onAddPerson: (name: string) => void;
  onSetPayer: (personId: string) => void;
  onRemovePerson: (personId: string) => void;
}

export const ChatRightPane: React.FC<ChatRightPaneProps> = ({
  receipt,
  messages,
  people,
  summary,
  isProcessing,
  onSendMessage,
  onAddPerson,
  onSetPayer,
  onRemovePerson,
}) => {
  const [inputText, setInputText] = useState('');
  const [newPersonName, setNewPersonName] = useState('');
  const [showAddPersonInput, setShowAddPersonInput] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'breakdown'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currency = receipt.currency || '$';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isProcessing) return;
    const text = inputText.trim();
    setInputText('');
    onSendMessage(text);
  };

  const handleAddPersonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    onAddPerson(newPersonName.trim());
    setNewPersonName('');
    setShowAddPersonInput(false);
  };

  // Example prompt suggestions based on current receipt
  const samplePrompts = [
    `Dhruv had the ${receipt.items[0]?.name?.split(' ')[0] || 'appetizer'}`,
    `Sarah and Sue shared the ${receipt.items[1]?.name?.split(' ')[0] || 'pizza'}`,
    `Everyone split the ${receipt.items[receipt.items.length > 2 ? 2 : 0]?.name || 'items'}`,
    `Make tip 20%`,
    `Who owes what so far?`,
  ];

  return (
    <div className="h-full flex flex-col bg-slate-900/60 dark:bg-slate-950 overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm shrink-0">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-sm">
              <Bot className="w-4 h-4 text-slate-950 font-bold" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                <span>AI Split Assistant</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Natural language receipt assignment & live balances
              </p>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                activeTab === 'chat'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat</span>
            </button>
            <button
              onClick={() => setActiveTab('breakdown')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all ${
                activeTab === 'breakdown'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Balances ({people.length})</span>
            </button>
          </div>
        </div>

        {/* Group Members Bar */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
              <Users className="w-3 h-3 text-emerald-400" /> People:
            </span>
            {people.length === 0 ? (
              <span className="text-xs text-slate-400 italic">No people yet (mention names in chat!)</span>
            ) : (
              people.map((p) => {
                const breakdown = summary.peopleBreakdowns.find((b) => b.person.id === p.id);
                return (
                  <span
                    key={p.id}
                    style={{
                      backgroundColor: `${p.color}15`,
                      borderColor: `${p.color}40`,
                      color: p.color,
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full border transition-all"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    <span>{p.name}</span>
                    <span className="text-[11px] opacity-80">
                      ({currency}{breakdown?.totalOwed.toFixed(2) || '0.00'})
                    </span>
                  </span>
                );
              })
            )}
          </div>

          {/* Add person toggle */}
          <div>
            {showAddPersonInput ? (
              <form onSubmit={handleAddPersonSubmit} className="flex items-center gap-1">
                <input
                  type="text"
                  placeholder="Person name"
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  className="px-2 py-1 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddPersonInput(false)}
                  className="px-2 py-1 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <button
                onClick={() => setShowAddPersonInput(true)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/40 px-2 py-1 rounded-lg border border-emerald-500/30 flex items-center gap-1 font-medium transition-colors"
              >
                <UserPlus className="w-3 h-3" />
                <span>Add Person</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content (Chat or Balances) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        {activeTab === 'chat' ? (
          <div className="space-y-3">
            {/* Quick helper tip banner */}
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-200 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Smart Conversational Assignment:</span> Type instructions like{' '}
                <span className="underline decoration-emerald-400/50">"Dhruv had the nachos"</span>,{' '}
                <span className="underline decoration-emerald-400/50">"Sarah & Sue shared the pizza"</span>, or{' '}
                <span className="underline decoration-emerald-400/50">"Everyone split the appetizers"</span>.
              </div>
            </div>

            {/* Chat Messages */}
            {messages.map((msg) => (
              <ChatMessageBubble
                key={msg.id}
                message={msg}
                onSelectSuggestion={(sug) => {
                  onSendMessage(sug);
                }}
              />
            ))}

            {/* Processing Indicator */}
            {isProcessing && (
              <div className="flex items-center gap-2.5 text-xs text-slate-400 py-2">
                <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-700 text-slate-300 animate-pulse">
                  Gemini is updating bill assignments and calculating tax & tip...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        ) : (
          /* Live Balances Tab */
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Live Owed Amounts (Proportional Tax & Tip)
              </h4>
              <span className="text-xs text-emerald-400 font-bold">
                Total: {currency}{summary.totalBill.toFixed(2)}
              </span>
            </div>

            {people.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="font-semibold text-slate-300">No people in group yet</p>
                <p className="text-[11px] mt-1">
                  Type a command in chat or click "+ Add Person" above.
                </p>
              </div>
            ) : (
              summary.peopleBreakdowns.map((breakdown) => (
                <PersonSummaryCard
                  key={breakdown.person.id}
                  breakdown={breakdown}
                  currency={currency}
                  onSetPayer={onSetPayer}
                  onRemovePerson={onRemovePerson}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-4 py-2 bg-slate-950/70 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-400" /> Try:
        </span>
        {samplePrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => onSendMessage(prompt)}
            disabled={isProcessing}
            className="shrink-0 text-xs bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white px-2.5 py-1 rounded-full border border-slate-700/60 transition-colors disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Input Bar */}
      <div className="p-3 sm:p-4 bg-slate-900 border-t border-slate-800 shrink-0">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            placeholder='e.g. "Dhruv had the nachos", "Sarah and Sue split the pizza"...'
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isProcessing}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-2xl px-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isProcessing}
            className="p-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 text-slate-950 disabled:text-slate-600 rounded-2xl font-bold transition-all shadow-md shadow-emerald-500/20 disabled:shadow-none"
            title="Send Command"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
