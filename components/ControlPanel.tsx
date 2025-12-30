import React, { useState } from 'react';
import { BattleSetup, SimStatus } from '../types';
import { Gauge, Play, Pause, Square, FastForward, Zap } from 'lucide-react';

interface ControlPanelProps {
  onStart: (setup: BattleSetup) => void;
  onNextTurn: () => void;
  onAutoPlay: () => void;
  onFastForward: () => void;
  onReset: () => void;
  status: SimStatus;
  currentDay: number;
  autoPlaySpeed: number;
  onSpeedChange: (speed: number) => void;
  isFastMode: boolean;
  onToggleFastMode: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ 
  onStart, 
  onNextTurn, 
  onAutoPlay, 
  onFastForward,
  onReset, 
  status,
  currentDay,
  autoPlaySpeed,
  onSpeedChange,
  isFastMode,
  onToggleFastMode
}) => {
  const [ideaA, setIdeaA] = useState('Remote Work');
  const [ideaB, setIdeaB] = useState('Return to Office');
  const [community, setCommunity] = useState('Tech Startups');

  const isRunning = status === SimStatus.RUNNING;
  const isFinished = status === SimStatus.FINISHED;
  const isLoading = status === SimStatus.LOADING;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaA || !ideaB || !community) return;
    onStart({ ideaA, ideaB, community });
  };

  if (currentDay > 0 || status !== SimStatus.IDLE) {
    // Active Control Mode
    return (
      <div className="glass-panel p-6 rounded-xl flex flex-col gap-4 h-full justify-center items-center text-center">
        <div className="space-y-1">
            <h2 className="text-2xl font-bold font-mono text-slate-900">DAY {currentDay}</h2>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Simulation Active</p>
        </div>

        <div className="flex flex-col w-full gap-3">
            {!isFinished && (
              <div className="space-y-3">
                 {/* Speed Control */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 w-full transition-all">
                    <div className="flex items-center justify-between mb-3 text-slate-500 text-xs font-bold uppercase px-1">
                    <div className="flex items-center gap-2">
                        <Gauge className="w-3 h-3 text-cyan-600" />
                        <span>Auto-Play Speed</span>
                    </div>
                    <span className="text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded text-[10px] border border-cyan-100">
                        {autoPlaySpeed < 1000 ? 'TURBO' : autoPlaySpeed > 3000 ? 'SLOW' : 'NORMAL'}
                    </span>
                    </div>
                    <div className="flex items-center gap-3 px-1">
                        <span className="text-[10px] text-slate-400 font-bold tracking-wider">SLOW</span>
                        <input
                        type="range"
                        min="200"
                        max="4000"
                        step="100"
                        value={4200 - autoPlaySpeed}
                        onChange={(e) => onSpeedChange(4200 - parseInt(e.target.value))}
                        disabled={isFastMode}
                        className={`flex-1 h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-cyan-600 transition-all ${isFastMode ? 'opacity-50 cursor-not-allowed' : ''}`}
                        />
                        <span className="text-[10px] text-slate-400 font-bold tracking-wider">FAST</span>
                    </div>
                </div>

                {/* Fast Mode Toggle */}
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-600 uppercase flex items-center gap-2">
                        <Zap className={`w-4 h-4 ${isFastMode ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                        Fast Mode (5x)
                    </span>
                    <button 
                        onClick={onToggleFastMode}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 ${isFastMode ? 'bg-cyan-600' : 'bg-slate-300'}`}
                    >
                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${isFastMode ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>
              </div>
            )}

            {!isFinished && (
                <>
                <div className="flex gap-2">
                    <button
                        onClick={onNextTurn}
                        disabled={isRunning || isLoading || isFastMode}
                        className={`flex-1 py-3 px-2 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-sm text-sm border ${
                            isRunning || isLoading || isFastMode
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                    >
                        {isLoading ? '...' : '+1 Day'}
                    </button>
                    
                    <button
                        onClick={onFastForward}
                        disabled={isRunning || isLoading}
                        title="Fast Forward to End"
                        className={`py-3 px-4 rounded-xl font-bold transition-all flex items-center justify-center shadow-sm group relative overflow-hidden ${
                            isRunning || isLoading
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                    >
                        <FastForward className="w-5 h-5 relative z-10" />
                    </button>
                </div>

                <button
                    onClick={onAutoPlay}
                    disabled={isFinished}
                    className={`w-full py-3 px-4 rounded-xl font-bold border-2 transition-all flex items-center justify-center gap-2 shadow-sm ${
                        isRunning
                        ? 'border-red-500 text-red-600 bg-red-50 hover:bg-red-100'
                        : 'border-emerald-500 text-emerald-600 bg-emerald-50 hover:bg-emerald-100'
                    }`}
                >
                    {isRunning ? <><Square className="w-4 h-4 fill-current" /> Stop</> : <><Play className="w-4 h-4 fill-current" /> Start Auto-Play</>}
                </button>
                </>
            )}
            
            <button
                onClick={onReset}
                className="w-full py-2 px-4 rounded-xl text-sm text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
                Reset Simulation
            </button>
        </div>
      </div>
    );
  }

  // Setup Mode
  return (
    <div className="glass-panel p-6 rounded-xl h-full">
      <h2 className="text-xl font-bold mb-4 text-slate-900">
        Setup Battle
      </h2>
      <form onSubmit={handleStart} className="space-y-4">
        <div>
          <label className="block text-xs text-cyan-700 mb-1 font-bold uppercase">Idea A (Challenger)</label>
          <input
            type="text"
            value={ideaA}
            onChange={(e) => setIdeaA(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg p-3 text-slate-900 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10 focus:outline-none transition-all shadow-sm"
            placeholder="e.g. Tabs"
          />
        </div>

        <div>
          <label className="block text-xs text-pink-700 mb-1 font-bold uppercase">Idea B (Incumbent)</label>
          <input
            type="text"
            value={ideaB}
            onChange={(e) => setIdeaB(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg p-3 text-slate-900 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/10 focus:outline-none transition-all shadow-sm"
            placeholder="e.g. Spaces"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1 font-bold uppercase">Target Community</label>
          <input
            type="text"
            value={community}
            onChange={(e) => setCommunity(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg p-3 text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-400/10 focus:outline-none transition-all shadow-sm"
            placeholder="e.g. Engineers"
          />
        </div>

        <button
          type="submit"
          className="w-full mt-4 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl shadow-lg transform transition active:scale-[0.98]"
        >
          Initialize Battle
        </button>
      </form>
    </div>
  );
};

export default ControlPanel;