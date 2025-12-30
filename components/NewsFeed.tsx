import React, { useRef } from 'react';
import { DailyRecord } from '../types';

interface NewsFeedProps {
  history: DailyRecord[];
}

const NewsFeed: React.FC<NewsFeedProps> = ({ history }) => {
  // Reverse history to show newest at top for a "Feed" feel.
  const reversedHistory = [...history].reverse();

  return (
    <div className="glass-panel rounded-xl p-4 h-full flex flex-col">
      <h3 className="text-lg font-bold mb-4 text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
        </span>
        Live Updates
      </h3>
      
      <div className="overflow-y-auto flex-1 space-y-4 pr-2 custom-scrollbar" style={{ maxHeight: '400px' }}>
        {reversedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-slate-400 italic text-sm">
                <p>Waiting for the race to begin...</p>
            </div>
        ) : (
            reversedHistory.map((record) => (
            <div 
                key={record.day} 
                className={`p-3 rounded-xl border-l-4 animate-slide-in bg-white shadow-sm border ${
                record.eventImpact === 'A_BOOST' || record.eventImpact === 'A_CRASH' ? 'border-l-cyan-500 border-slate-100' :
                record.eventImpact === 'B_BOOST' || record.eventImpact === 'B_CRASH' ? 'border-l-pink-500 border-slate-100' :
                'border-l-slate-300 border-slate-100'
            }`}>
                <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Day {record.day}</span>
                {record.eventImpact !== 'NONE' && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                        ⚠️ VIRAL EVENT
                    </span>
                )}
                </div>
                <h4 className="font-bold text-slate-900 text-sm mb-1 leading-snug">{record.headline}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{record.dramaSnippet}</p>
                
                <div className="mt-2 flex gap-3 text-xs font-mono border-t border-slate-50 pt-2">
                 <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-600"></div>
                    <span className="text-cyan-700 font-semibold">
                        A: {record.adoptionA.toFixed(1)}%
                    </span>
                 </div>
                 <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-pink-600"></div>
                    <span className="text-pink-700 font-semibold">
                        B: {record.adoptionB.toFixed(1)}%
                    </span>
                 </div>
                </div>
            </div>
            ))
        )}
      </div>
    </div>
  );
};

export default NewsFeed;