import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { DailyRecord } from '../types';

interface BattleChartProps {
  history: DailyRecord[];
  ideaA: string;
  ideaB: string;
}

const BattleChart: React.FC<BattleChartProps> = ({ history, ideaA, ideaB }) => {
  return (
    <div className="w-full h-64 sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={history}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorA" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0891b2" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#0891b2" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorB" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#db2777" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#db2777" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis 
            dataKey="day" 
            stroke="#64748b" 
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            label={{ value: 'Day', position: 'insideBottomRight', offset: -5, fill: '#94a3b8', fontSize: 12 }}
          />
          <YAxis 
            stroke="#64748b" 
            domain={[0, 'auto']} 
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            label={{ value: 'Adoption %', angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 12 }}
          />
          <Tooltip 
            contentStyle={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                borderColor: '#e2e8f0', 
                borderRadius: '12px',
                color: '#0f172a',
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)'
            }}
            itemStyle={{ color: '#334155', fontSize: '13px', padding: '2px 0' }}
            labelStyle={{ color: '#64748b', marginBottom: '8px', fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #f1f5f9', paddingBottom: '4px' }}
          />
          <ReferenceLine y={16} label={{ value: "CHASM (16%)", fill: "#d97706", fontSize: 10, fontWeight: 'bold', position: 'top' }} stroke="#f59e0b" strokeDasharray="5 5" strokeOpacity={1} />
          
          <Area 
            type="monotone" 
            dataKey="adoptionA" 
            name={ideaA} 
            stroke="#0891b2" // Cyan-600
            fillOpacity={1} 
            fill="url(#colorA)" 
            strokeWidth={3}
            animationDuration={500}
            activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff', fill: '#0891b2' }}
          />
          <Area 
            type="monotone" 
            dataKey="adoptionB" 
            name={ideaB} 
            stroke="#db2777" // Pink-600
            fillOpacity={1} 
            fill="url(#colorB)" 
            strokeWidth={3}
            animationDuration={500}
            activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff', fill: '#db2777' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BattleChart;