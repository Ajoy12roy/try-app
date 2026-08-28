import React from 'react';
import { ChatMessage } from '../types';
import { Bot, User, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  onSelectSuggestion?: (suggestion: string) => void;
}

export const ChatMessageBubble: React.FC<ChatMessageBubbleProps> = ({
  message,
  onSelectSuggestion,
}) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <div className="bg-slate-800/80 text-slate-400 text-xs px-3 py-1 rounded-full border border-slate-700/60">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-start gap-2.5 my-3 ${
        isUser ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* Avatar */}
      <div
        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold shadow-sm ${
          isUser
            ? 'bg-slate-700 text-white'
            : 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black'
        }`}
      >
        {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
      </div>

      {/* Message Body */}
      <div className={`max-w-[85%] sm:max-w-[80%] space-y-2`}>
        <div
          className={`p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
            isUser
              ? 'bg-emerald-600 text-white rounded-tr-xs'
              : message.isError
              ? 'bg-rose-950/40 border border-rose-500/30 text-rose-200 rounded-tl-xs'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-xs'
          }`}
        >
          <div className="whitespace-pre-wrap">{message.content}</div>

          {/* Action pills if AI performed updates */}
          {message.actions && message.actions.length > 0 && (
            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-emerald-400" /> Actions Applied:
              </div>
              {message.actions.map((act, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-1.5 text-[11px] bg-slate-50 dark:bg-slate-800/80 px-2 py-1 rounded-md text-emerald-700 dark:text-emerald-300 font-medium"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>{act.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Suggested Follow-Ups */}
        {message.suggestedFollowUps && message.suggestedFollowUps.length > 0 && onSelectSuggestion && (
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <span className="text-[10px] text-slate-400 font-medium mr-1">Suggestions:</span>
            {message.suggestedFollowUps.map((sug, idx) => (
              <button
                key={idx}
                onClick={() => onSelectSuggestion(sug)}
                className="text-[11px] bg-slate-100 dark:bg-slate-800/90 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 dark:hover:text-emerald-300 text-slate-600 dark:text-slate-300 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700/60 transition-all flex items-center gap-1 shadow-xs"
              >
                <span>{sug}</span>
                <ArrowRight className="w-2.5 h-2.5 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
