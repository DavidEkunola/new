
import React from 'react';
import { PredictionData } from './types';

interface PredictionRowProps {
  prediction: PredictionData;
}

const TipBox: React.FC<{ 
  label: string; 
  pick: string; 
  actual?: string;
}> = ({ label, pick, actual }) => {
  const normalize = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
  const isCorrect = actual && normalize(actual) === normalize(pick);
  
  return (
    <div className="flex flex-col items-center justify-center min-w-[80px] border-r border-slate-700 last:border-r-0 px-2 py-3 group">
      <span className="text-[8px] uppercase text-slate-500 font-black mb-1 tracking-tighter">{label}</span>
      <div className="flex flex-col items-center gap-0.5">
        <span className={`text-[11px] font-black ${isCorrect ? 'text-emerald-400' : 'text-slate-100'}`}>
          {pick}
        </span>
        {actual && (
          <div className="mt-1 pt-1 border-t border-slate-700/50 w-full flex flex-col items-center">
            <span className={`text-[9px] font-black ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
              {actual}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const PredictionRow: React.FC<PredictionRowProps> = ({ prediction }) => {
  const matchDate = new Date(prediction.date);
  const formattedDate = matchDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  return (
    <div className="flex flex-col lg:flex-row items-stretch bg-slate-800 hover:bg-slate-750/50 border-b border-slate-700 transition-all">
      {/* Primary Match Info */}
      <div className="flex items-center px-6 py-4 lg:w-1/4 min-w-[240px] border-b lg:border-b-0 lg:border-r border-slate-700 bg-slate-900/30">
        <div className="flex flex-col w-full">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[10px] font-black text-sky-400 uppercase tracking-widest truncate max-w-[120px]" title={prediction.league}>
              {prediction.league}
            </span>
            <div className="flex items-center gap-1.5 whitespace-nowrap">
               <span className="text-[8px] bg-slate-700 px-1.5 py-0.5 rounded text-slate-400 font-black">{formattedDate}</span>
               <span className="text-[10px] text-slate-300 font-mono font-black">{prediction.time}</span>
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-black text-slate-100 truncate leading-tight">{prediction.homeTeam}</span>
            <span className="text-sm font-black text-slate-100 truncate leading-tight">{prediction.awayTeam}</span>
          </div>
          {prediction.actual?.correctScore && (
            <div className="mt-2 flex items-center gap-2">
              <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-black rounded uppercase">Result: {prediction.actual.correctScore}</span>
            </div>
          )}
        </div>
      </div>

      {/* Predictions Horizontal Bar */}
      <div className="flex flex-nowrap overflow-x-auto no-scrollbar flex-grow bg-slate-900/10">
        <TipBox label="Win/Drw/Win" pick={prediction.winDrawWin} actual={prediction.actual?.winDrawWin} />
        <TipBox label="HT/FT" pick={prediction.htFt} actual={prediction.actual?.htFt} />
        <TipBox label="Corr. Score" pick={prediction.correctScore} actual={prediction.actual?.correctScore} />
        <TipBox label="Total Corners" pick={prediction.totalCorners} actual={prediction.actual?.totalCorners} />
        <TipBox label="GG + O2.5" pick={prediction.gg2Plus} actual={prediction.actual?.gg2Plus} />
        <TipBox label="Over 4.5" pick={prediction.over45} actual={prediction.actual?.over45} />
        <TipBox label="Both 1.5+" pick={prediction.bothHalvesO15} actual={prediction.actual?.bothHalvesO15} />
        
        {/* Probability Variations */}
        <div className="flex flex-col items-center justify-center min-w-[160px] px-4 py-3 bg-slate-950/20">
          <span className="text-[8px] uppercase text-slate-500 font-black mb-2 tracking-widest">Multi-Variations</span>
          <div className="flex flex-wrap justify-center gap-1.5">
            {prediction.multipleCorrectScores.slice(0, 3).map((score, i) => {
              const isMatch = prediction.actual?.correctScore && prediction.actual.correctScore.trim() === score.trim();
              return (
                <span key={i} className={`text-[10px] px-2 py-0.5 rounded font-black border transition-colors ${
                  isMatch ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}>
                  {score}
                </span>
              );
            })}
          </div>
          {prediction.actual?.correctScore && !prediction.multipleCorrectScores.includes(prediction.actual.correctScore) && (
             <span className="text-[7px] mt-1.5 font-black text-rose-500/80 uppercase">Missed: {prediction.actual.correctScore}</span>
          )}
        </div>
      </div>
    </div>
  );
};
