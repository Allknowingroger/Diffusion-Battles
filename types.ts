export interface BattleSetup {
  ideaA: string;
  ideaB: string;
  community: string;
}

export interface DailyRecord {
  day: number;
  adoptionA: number;
  adoptionB: number;
  headline: string;
  dramaSnippet: string;
  eventImpact: 'NONE' | 'A_BOOST' | 'B_BOOST' | 'A_CRASH' | 'B_CRASH';
}

export interface BattleState {
  isStarted: boolean;
  isFinished: boolean;
  winner: 'A' | 'B' | null;
  currentDay: number;
  adoptionA: number;
  adoptionB: number;
  history: DailyRecord[];
}

export enum SimStatus {
  IDLE,
  LOADING,
  RUNNING,
  PAUSED,
  FINISHED
}
