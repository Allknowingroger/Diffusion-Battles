import React from 'react';
import { Sparkles, RefreshCw, MessageSquareQuote } from 'lucide-react';

interface AnalystInsightsProps {
  insight: string | null;
  isLoading: boolean;
  onRefresh: () => void;
  day: number;
}

const AnalystInsights: React.FC<AnalystInsightsProps> = ({ insight, isLoading, onRefresh, day }) => {
  if (day === 0 && !insight) return null;

  return (
    <div className="glass-panel p-4 rounded-xl relative overflow-hidden group border border-purple-100">
      {/* Decorative background glow */}
      <div className="absolute -right-10 -top-10 w-32 h-32 bg-purple-100 rounded-full blur-3xl pointer-events-none opacity-50"></div>

      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-purple-50 rounded-lg border border-purple-100">
            <Sparkles className="w-4 h-4 text-purple-600" />
          </div>
          <h3 className="text-sm font-bold text-purple-900 tracking-wide uppercase">Gemini Intelligence</h3>
        </div>
        
        <button 
          onClick={onRefresh}
          disabled={isLoading}
          className="p-1.5 text-slate-400 hover:text-purple-600 transition-colors rounded-md hover:bg-purple-50 disabled:opacity-50"
          title="Refresh Analysis"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="relative min-h-[60px] flex items-center">
        {isLoading ? (
          <div className="flex gap-1 items-center text-slate-400 text-xs">
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"></span>
            <span className="ml-2 font-medium">Analyzing market trends...</span>
          </div>
        ) : (
          <div className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <MessageSquareQuote className="w-6 h-6 text-slate-300 flex-shrink-0 -mt-1 transform scale-x-[-1]" />
            <p className="text-slate-800 text-sm italic leading-relaxed font-medium">
              {insight || "Waiting for enough data to form a prediction..."}
            </p>
          </div>
        )}
      </div>
      
      <div className="mt-3 flex justify-end">
        <span className="text-[10px] text-slate-400 font-mono font-bold">
             {day > 0 ? `MARKET UPDATE · DAY ${day}` : 'PRE-MARKET ANALYSIS'}
        </span>
      </div>
    </div>
  );
};

export default AnalystInsights;