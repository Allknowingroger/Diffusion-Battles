import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BattleSetup, BattleState, SimStatus, DailyRecord } from './types';
import { simulateDay, simulateRemainingDays, generateCommentary, generateAnalystInsight } from './services/geminiService';
import BattleChart from './components/BattleChart';
import NewsFeed from './components/NewsFeed';
import ControlPanel from './components/ControlPanel';
import AnalystInsights from './components/AnalystInsights';
import { Zap, TrendingUp, Users, Award } from 'lucide-react';

const TARGET_ADOPTION = 16.0;
const MAX_DAYS = 30;

const App: React.FC = () => {
  const [setup, setSetup] = useState<BattleSetup>({ ideaA: '', ideaB: '', community: '' });
  const [simStatus, setSimStatus] = useState<SimStatus>(SimStatus.IDLE);
  const [battleState, setBattleState] = useState<BattleState>({
    isStarted: false,
    isFinished: false,
    winner: null,
    currentDay: 0,
    adoptionA: 2.5,
    adoptionB: 2.5,
    history: [],
  });
  const [commentary, setCommentary] = useState<string | null>(null);
  const [analystInsight, setAnalystInsight] = useState<string | null>(null);
  const [isAnalystLoading, setIsAnalystLoading] = useState(false);
  const [autoPlaySpeed, setAutoPlaySpeed] = useState(2000);
  const [isFastMode, setIsFastMode] = useState(false);
  
  const autoPlayRef = useRef<number | null>(null);
  const handleNextTurnRef = useRef<() => void>(() => {});

  const handleStart = (newSetup: BattleSetup) => {
    setSetup(newSetup);
    setSimStatus(SimStatus.IDLE);
    setBattleState({
      isStarted: true,
      isFinished: false,
      winner: null,
      currentDay: 0,
      adoptionA: 2.5,
      adoptionB: 2.5,
      history: [],
    });
    setCommentary(null);
    setAnalystInsight("The market is watching closely as these two contenders enter the arena.");
    if (autoPlayRef.current !== null) {
      clearInterval(autoPlayRef.current);
      autoPlayRef.current = null;
    }
  };

  const checkWinCondition = (adoptionA: number, adoptionB: number, day: number) => {
    let winner: 'A' | 'B' | null = null;
    let isFinished = false;

    if (adoptionA >= TARGET_ADOPTION && adoptionB >= TARGET_ADOPTION) {
        winner = adoptionA > adoptionB ? 'A' : 'B';
        isFinished = true;
    } else if (adoptionA >= TARGET_ADOPTION) {
        winner = 'A';
        isFinished = true;
    } else if (adoptionB >= TARGET_ADOPTION) {
        winner = 'B';
        isFinished = true;
    } else if (day >= MAX_DAYS) {
        isFinished = true;
        winner = adoptionA > adoptionB ? 'A' : 'B';
    }
    return { winner, isFinished };
  };

  const triggerAnalystUpdate = useCallback(async (day: number, adA: number, adB: number, headline: string) => {
      setIsAnalystLoading(true);
      try {
        const insight = await generateAnalystInsight(setup, day, adA, adB, headline);
        setAnalystInsight(insight);
      } catch (e) {
        console.error("Analyst update failed", e);
      } finally {
        setIsAnalystLoading(false);
      }
  }, [setup]);

  const handleNextTurn = useCallback(async () => {
    if (battleState.isFinished || simStatus === SimStatus.LOADING) return;

    setSimStatus(SimStatus.LOADING);
    const nextDay = battleState.currentDay + 1;
    const lastRecord = battleState.history[battleState.history.length - 1];

    try {
      const result = await simulateDay(
        setup,
        nextDay,
        battleState.adoptionA,
        battleState.adoptionB,
        lastRecord
      );

      setBattleState((prev) => {
        const newAdoptionA = Math.max(0, prev.adoptionA + result.adoptionChangeA);
        const newAdoptionB = Math.max(0, prev.adoptionB + result.adoptionChangeB);

        const { winner, isFinished } = checkWinCondition(newAdoptionA, newAdoptionB, nextDay);

        if ((nextDay % 4 === 0 || result.eventImpact.includes('BOOST') || result.eventImpact.includes('CRASH')) && !isFinished) {
            triggerAnalystUpdate(nextDay, newAdoptionA, newAdoptionB, result.headline);
        }

        const newRecord: DailyRecord = {
          day: nextDay,
          adoptionA: newAdoptionA,
          adoptionB: newAdoptionB,
          headline: result.headline,
          dramaSnippet: result.dramaSnippet,
          eventImpact: result.eventImpact as any,
        };

        return {
          ...prev,
          currentDay: nextDay,
          adoptionA: newAdoptionA,
          adoptionB: newAdoptionB,
          history: [...prev.history, newRecord],
          isFinished,
          winner,
        };
      });
    } catch (err) {
        console.error("Simulation step failed", err);
    } finally {
        if (autoPlayRef.current !== null) {
            setSimStatus(SimStatus.RUNNING);
        } else {
            setSimStatus(SimStatus.IDLE);
        }
    }
  }, [battleState, setup, simStatus, triggerAnalystUpdate]);

  const handleFastForward = async () => {
    if (battleState.isFinished || simStatus === SimStatus.LOADING) return;
    if (autoPlayRef.current !== null) {
        clearInterval(autoPlayRef.current);
        autoPlayRef.current = null;
    }
    setSimStatus(SimStatus.LOADING);
    try {
        const results = await simulateRemainingDays(setup, battleState.currentDay + 1, battleState.adoptionA, battleState.adoptionB, MAX_DAYS);
        if (results.length === 0) {
            setSimStatus(SimStatus.IDLE);
            return;
        }
        setSimStatus(SimStatus.RUNNING);
        let currentAdoptionA = battleState.adoptionA;
        let currentAdoptionB = battleState.adoptionB;
        let currentDay = battleState.currentDay;
        let index = 0;

        autoPlayRef.current = window.setInterval(() => {
            if (index >= results.length) {
                if (autoPlayRef.current) clearInterval(autoPlayRef.current);
                autoPlayRef.current = null;
                setSimStatus(SimStatus.IDLE);
                return;
            }
            const dayUpdate = results[index];
            index++;
            currentDay++;
            currentAdoptionA = Math.max(0, currentAdoptionA + dayUpdate.adoptionChangeA);
            currentAdoptionB = Math.max(0, currentAdoptionB + dayUpdate.adoptionChangeB);
            const { winner, isFinished } = checkWinCondition(currentAdoptionA, currentAdoptionB, currentDay);
            if (isFinished || index === results.length) {
                triggerAnalystUpdate(currentDay, currentAdoptionA, currentAdoptionB, dayUpdate.headline);
            }
            setBattleState((prev) => {
                 const newRecord: DailyRecord = {
                    day: currentDay,
                    adoptionA: currentAdoptionA,
                    adoptionB: currentAdoptionB,
                    headline: dayUpdate.headline,
                    dramaSnippet: dayUpdate.dramaSnippet,
                    eventImpact: dayUpdate.eventImpact as any
                 };
                 return { ...prev, currentDay, adoptionA: currentAdoptionA, adoptionB: currentAdoptionB, history: [...prev.history, newRecord], isFinished, winner };
            });
            if (isFinished) {
                if (autoPlayRef.current) clearInterval(autoPlayRef.current);
                autoPlayRef.current = null;
                setSimStatus(SimStatus.IDLE);
            }
        }, 150);
    } catch (e) {
        setSimStatus(SimStatus.IDLE);
    }
  };

  useEffect(() => { handleNextTurnRef.current = handleNextTurn; }, [handleNextTurn]);

  useEffect(() => {
    if (battleState.isFinished && !commentary) {
      if (autoPlayRef.current !== null) { clearInterval(autoPlayRef.current); autoPlayRef.current = null; }
      setSimStatus(SimStatus.FINISHED);
      generateCommentary(setup, battleState.winner || 'A', battleState.currentDay).then(setCommentary);
    }
  }, [battleState.isFinished, battleState.winner, battleState.currentDay, setup, commentary]);

  const handleSpeedChange = (speed: number) => {
    setAutoPlaySpeed(speed);
    if (autoPlayRef.current !== null && simStatus === SimStatus.RUNNING) {
        clearInterval(autoPlayRef.current);
        const effectiveSpeed = isFastMode ? Math.max(200, speed / 5) : speed;
        autoPlayRef.current = window.setInterval(() => { handleNextTurnRef.current(); }, effectiveSpeed);
    }
  };

  const handleToggleFastMode = () => {
      const newMode = !isFastMode;
      setIsFastMode(newMode);
      if (autoPlayRef.current !== null && simStatus === SimStatus.RUNNING) {
          clearInterval(autoPlayRef.current);
          const effectiveSpeed = newMode ? Math.max(200, autoPlaySpeed / 5) : autoPlaySpeed;
          autoPlayRef.current = window.setInterval(() => { handleNextTurnRef.current(); }, effectiveSpeed);
      }
  };

  const toggleAutoPlay = () => {
    if (simStatus === SimStatus.RUNNING) {
      if (autoPlayRef.current !== null) { clearInterval(autoPlayRef.current); autoPlayRef.current = null; }
      setSimStatus(SimStatus.IDLE);
    } else {
      setSimStatus(SimStatus.RUNNING);
      handleNextTurn();
      const effectiveSpeed = isFastMode ? Math.max(200, autoPlaySpeed / 5) : autoPlaySpeed;
      autoPlayRef.current = window.setInterval(() => { handleNextTurnRef.current(); }, effectiveSpeed); 
    }
  };

  useEffect(() => { return () => { if (autoPlayRef.current !== null) clearInterval(autoPlayRef.current); }; }, []);

  const handleReset = () => {
      if (autoPlayRef.current !== null) clearInterval(autoPlayRef.current);
      autoPlayRef.current = null;
      setSimStatus(SimStatus.IDLE);
      setSetup({ ideaA: '', ideaB: '', community: '' });
      setIsFastMode(false);
      setBattleState({ isStarted: false, isFinished: false, winner: null, currentDay: 0, adoptionA: 2.5, adoptionB: 2.5, history: [] });
      setCommentary(null);
      setAnalystInsight(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-sans selection:bg-cyan-100 relative overflow-hidden">
      {/* Ambient Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-50 via-slate-50 to-white z-0 pointer-events-none" />
      <div className="absolute inset-0 bg-grid-pattern opacity-10 z-0 pointer-events-none" />

      <div className="relative z-10">
        {/* Header */}
        <header className="max-w-7xl mx-auto mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
            <div className="p-3 bg-slate-900 rounded-2xl shadow-xl shadow-slate-200">
                <Zap className="text-white w-6 h-6" />
            </div>
            <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tighter text-slate-900">
                Diffusion<span className="text-slate-400 font-light">Battles</span>
                </h1>
                <p className="text-[10px] text-slate-500 font-bold tracking-[0.2em] uppercase">Market Adoption Simulator</p>
            </div>
            </div>
            
            {battleState.isStarted && (
                <div className="flex gap-6 text-sm font-mono glass-panel px-6 py-3 rounded-2xl border border-white shadow-sm">
                    <div className="flex flex-col items-center">
                        <span className="text-slate-400 text-[10px] uppercase font-bold">Target</span>
                        <span className="text-amber-600 font-black text-lg">16.0%</span>
                    </div>
                    <div className="w-px bg-slate-100"></div>
                    <div className="flex flex-col items-center">
                        <span className="text-slate-400 text-[10px] uppercase font-bold">Remaining</span>
                        <span className="text-slate-900 font-black text-lg">{MAX_DAYS - battleState.currentDay}d</span>
                    </div>
                </div>
            )}
        </header>

        <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {battleState.isStarted && (
            <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div className={`glass-panel p-6 rounded-2xl border-t-4 border-cyan-500 relative overflow-hidden transition-all duration-500 ${battleState.winner === 'A' ? 'ring-2 ring-cyan-500 shadow-xl shadow-cyan-100 scale-[1.02] bg-white' : ''}`}>
                    <div className="flex justify-between items-start relative z-10">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 mb-1 neon-text-a">{setup.ideaA}</h2>
                            <span className="text-[10px] bg-cyan-50 text-cyan-700 px-2 py-1 rounded-full border border-cyan-100 font-bold uppercase">Challenger</span>
                        </div>
                        <div className="text-right">
                            <div className="text-4xl font-black text-slate-900 tabular-nums">{battleState.adoptionA.toFixed(1)}%</div>
                            <div className="text-[10px] text-slate-400 mt-1 font-bold uppercase">Adoption</div>
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-1.5 bg-slate-100 w-full">
                        <div className="h-full bg-cyan-500 transition-all duration-1000 ease-out" style={{ width: `${Math.min(100, (battleState.adoptionA / TARGET_ADOPTION) * 100)}%` }}></div>
                    </div>
                </div>

                <div className={`glass-panel p-6 rounded-2xl border-t-4 border-pink-500 relative overflow-hidden transition-all duration-500 ${battleState.winner === 'B' ? 'ring-2 ring-pink-500 shadow-xl shadow-pink-100 scale-[1.02] bg-white' : ''}`}>
                    <div className="flex justify-between items-start relative z-10">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 mb-1 neon-text-b">{setup.ideaB}</h2>
                            <span className="text-[10px] bg-pink-50 text-pink-700 px-2 py-1 rounded-full border border-pink-100 font-bold uppercase">Incumbent</span>
                        </div>
                        <div className="text-right">
                            <div className="text-4xl font-black text-slate-900 tabular-nums">{battleState.adoptionB.toFixed(1)}%</div>
                            <div className="text-[10px] text-slate-400 mt-1 font-bold uppercase">Adoption</div>
                        </div>
                    </div>
                    <div className="absolute bottom-0 left-0 h-1.5 bg-slate-100 w-full">
                        <div className="h-full bg-pink-500 transition-all duration-1000 ease-out" style={{ width: `${Math.min(100, (battleState.adoptionB / TARGET_ADOPTION) * 100)}%` }}></div>
                    </div>
                </div>
            </div>
            )}

            <div className="lg:col-span-8 flex flex-col gap-6">
                <div className="glass-panel p-4 rounded-2xl min-h-[300px] flex flex-col bg-white/80">
                    <div className="flex justify-between items-center mb-6 px-2">
                        <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-slate-400" />
                            Trajectory
                        </h3>
                        {battleState.isFinished && (
                            <span className="px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-black rounded-full border border-amber-200">
                                COMPLETE
                            </span>
                        )}
                    </div>
                    {battleState.isStarted ? (
                        <BattleChart history={battleState.history} ideaA={setup.ideaA} ideaB={setup.ideaB} />
                    ) : (
                        <div className="flex-1 flex items-center justify-center flex-col text-slate-300 gap-4">
                            <Users className="w-16 h-16 opacity-30" />
                            <p className="font-semibold text-slate-400">Initialize to view diffusion analytics</p>
                        </div>
                    )}
                </div>
                
                {battleState.isStarted && !battleState.isFinished && (
                    <AnalystInsights insight={analystInsight} isLoading={isAnalystLoading} day={battleState.currentDay} onRefresh={() => { if(battleState.history.length > 0) { const last = battleState.history[battleState.history.length - 1]; triggerAnalystUpdate(last.day, last.adoptionA, last.adoptionB, last.headline); } }} />
                )}

                {battleState.isFinished && (
                    <div className="bg-white border border-slate-100 p-8 rounded-3xl shadow-xl shadow-slate-100 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="flex items-start gap-6">
                            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                                <Award className="w-10 h-10 text-amber-600" />
                            </div>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 mb-3">
                                    Race Winner: <span className={battleState.winner === 'A' ? 'text-cyan-600' : 'text-pink-600'}>
                                        {battleState.winner === 'A' ? setup.ideaA : setup.ideaB}
                                    </span>
                                </h3>
                                <p className="text-slate-600 leading-relaxed font-medium">
                                    {commentary || "Synthesizing market exit data..."}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-6">
                <ControlPanel onStart={handleStart} onNextTurn={handleNextTurn} onAutoPlay={toggleAutoPlay} onFastForward={handleFastForward} onReset={handleReset} status={simStatus} currentDay={battleState.currentDay} autoPlaySpeed={autoPlaySpeed} onSpeedChange={handleSpeedChange} isFastMode={isFastMode} onToggleFastMode={handleToggleFastMode} />
                <NewsFeed history={battleState.history} />
            </div>
        </main>

        <footer className="max-w-7xl mx-auto mt-12 text-center text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-8">
            <p>Intelligence by Gemini · Built for Diffusion Battles</p>
        </footer>
      </div>
    </div>
  );
};

export default App;