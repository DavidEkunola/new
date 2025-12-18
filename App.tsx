
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchTodayPredictions } from './geminiService';
import { PredictionData, FetchStatus } from './types';
import { PredictionRow } from './PredictionRow';

const ITEMS_PER_PAGE = 30;

const App: React.FC = () => {
  const [predictions, setPredictions] = useState<PredictionData[]>([]);
  const [status, setStatus] = useState<FetchStatus>(FetchStatus.IDLE);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLeagues, setSelectedLeagues] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const loadPredictions = useCallback(async () => {
    setStatus(FetchStatus.LOADING);
    setErrorMsg(null);
    try {
      const data = await fetchTodayPredictions();
      const sortedData = [...data].sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA.getTime() - dateB.getTime();
      });
      setPredictions(sortedData);
      setStatus(FetchStatus.SUCCESS);
      const now = new Date();
      setLastUpdated(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      
      localStorage.setItem('goalpro_predictions', JSON.stringify({
        date: now.toDateString(),
        data: sortedData
      }));
    } catch (error: any) {
      console.error("Load error:", error);
      setErrorMsg(error.message || "A connection error occurred.");
      setStatus(FetchStatus.ERROR);
    }
  }, []);

  useEffect(() => {
    const cached = localStorage.getItem('goalpro_predictions');
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.date === new Date().toDateString() && parsed.data && parsed.data.length > 0) {
        setPredictions(parsed.data);
        setStatus(FetchStatus.SUCCESS);
        setLastUpdated("Cached Today");
        return;
      }
    }
    
    loadPredictions();
    
    // Auto-refresh logic for 12am (Midnight)
    const checkMidnight = setInterval(() => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() < 10) {
        loadPredictions();
      }
    }, 300000); // Check every 5 minutes

    return () => clearInterval(checkMidnight);
  }, [loadPredictions]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedLeagues, selectedDate]);

  const uniqueLeagues = useMemo(() => {
    const leagues = predictions.map(p => p.league);
    return Array.from(new Set(leagues)).sort();
  }, [predictions]);

  const uniqueDates = useMemo(() => {
    const dates = predictions.map(p => p.date);
    return Array.from(new Set(dates)).sort();
  }, [predictions]);

  const toggleLeague = (league: string) => {
    setSelectedLeagues(prev => 
      prev.includes(league) 
        ? prev.filter(l => l !== league) 
        : [...prev, league]
    );
  };

  const filteredPredictions = useMemo(() => {
    return predictions.filter(p => {
      const matchesSearch = 
        p.homeTeam.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.awayTeam.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.league.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesLeague = 
        selectedLeagues.length === 0 || selectedLeagues.includes(p.league);

      const matchesDate = 
        !selectedDate || p.date === selectedDate;

      return matchesSearch && matchesLeague && matchesDate;
    });
  }, [predictions, searchQuery, selectedLeagues, selectedDate]);

  const totalPages = Math.ceil(filteredPredictions.length / ITEMS_PER_PAGE);
  const paginatedPredictions = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPredictions.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPredictions, currentPage]);

  const handlePrevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));
  const handleNextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="sticky top-0 z-50 bg-slate-900 border-b border-slate-800 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-slate-900 shadow-lg shadow-emerald-500/20">
              <i className="fas fa-chart-line"></i>
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg font-black tracking-tighter italic uppercase leading-none">GOALPRO<span className="text-emerald-400">AI</span></h1>
              <span className="text-[8px] uppercase tracking-widest text-slate-500 font-bold">Statarea Global Sync</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-[10px]"></i>
              <input 
                type="text" 
                placeholder="Search teams/leagues..."
                className="bg-slate-800 border border-slate-700 rounded-lg py-1.5 pl-8 pr-4 text-xs focus:ring-1 focus:ring-emerald-500 outline-none w-48"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button 
              onClick={loadPredictions}
              disabled={status === FetchStatus.LOADING}
              className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 text-slate-900 font-black py-1.5 px-4 rounded-lg text-[11px] transition-all uppercase flex items-center gap-2"
            >
              <i className={`fas fa-sync-alt ${status === FetchStatus.LOADING ? 'animate-spin' : ''}`}></i>
              {status === FetchStatus.LOADING ? 'Fetching Statarea...' : 'Deep Sync'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Stats Section */}
      <section className="bg-slate-900/40 py-8 border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <h2 className="text-3xl md:text-4xl font-black mb-2 tracking-tight">Consensus <span className="text-emerald-500">Match Hub</span></h2>
            <p className="text-slate-400 text-sm font-medium">Extracting every match from Statarea and Forebet for comprehensive coverage.</p>
          </div>
          <div className="flex items-center gap-8">
             <div className="flex flex-col items-center">
               <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Database Size</span>
               <span className="text-2xl font-black text-emerald-400">{predictions.length}</span>
             </div>
             <div className="w-[1px] h-10 bg-slate-800"></div>
             <div className="flex flex-col items-center">
               <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Last Sync</span>
               <span className="text-sm font-black text-slate-300 uppercase">{lastUpdated || 'Never'}</span>
             </div>
          </div>
        </div>
      </section>

      {/* Date Filter Bar */}
      {status === FetchStatus.SUCCESS && (
        <div className="bg-slate-950 sticky top-16 z-40 py-3 border-b border-slate-800/50 overflow-x-auto no-scrollbar">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-2 min-w-max">
            <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest mr-2">Timeline:</span>
            <button
              onClick={() => setSelectedDate(null)}
              className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase transition-all border ${!selectedDate ? 'bg-emerald-500 border-emerald-500 text-slate-950 shadow-lg' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'}`}
            >
              All Days
            </button>
            {uniqueDates.map(date => (
              <button
                key={date}
                onClick={() => setSelectedDate(date)}
                className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase transition-all border ${selectedDate === date ? 'bg-emerald-500 border-emerald-500 text-slate-950 shadow-lg' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'}`}
              >
                {new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', weekday: 'short' })}
              </button>
            ))}
          </div>
        </div>
      )}

      <main className="flex-grow max-w-7xl mx-auto px-4 py-8 w-full">
        {status === FetchStatus.LOADING && (
          <div className="flex flex-col items-center justify-center py-24 text-slate-500">
            <div className="relative">
               <div className="w-16 h-16 border-4 border-slate-800 border-t-emerald-500 rounded-full animate-spin"></div>
               <div className="absolute inset-0 flex items-center justify-center">
                 <i className="fas fa-satellite text-emerald-500 text-xl"></i>
               </div>
            </div>
            <p className="mt-6 text-sm font-black uppercase tracking-[0.2em] animate-pulse text-emerald-400">Scanning Statarea Predictions...</p>
            <p className="mt-2 text-[10px] text-slate-600 font-bold uppercase">This may take up to 30 seconds for full extraction</p>
          </div>
        )}

        {status === FetchStatus.ERROR && (
          <div className="max-w-2xl mx-auto py-20 text-center">
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-3xl p-10">
              <i className="fas fa-exclamation-triangle text-rose-500 text-5xl mb-6"></i>
              <h3 className="text-xl font-black mb-3">Sync Operation Failed</h3>
              <p className="text-slate-400 text-sm mb-8 leading-relaxed">
                {errorMsg || "The AI engine encountered an error while scraping the match databases. This often happens due to high traffic or portal changes."}
              </p>
              <button 
                onClick={loadPredictions} 
                className="bg-rose-500 hover:bg-rose-400 text-white font-black py-3 px-10 rounded-xl text-xs uppercase transition-all shadow-xl shadow-rose-500/20"
              >
                Retry Deep Sync
              </button>
            </div>
          </div>
        )}

        {status === FetchStatus.SUCCESS && (
          <div className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
            {/* Table Header */}
            <div className="hidden lg:flex bg-slate-800/80 border-b border-slate-700 text-[10px] font-black uppercase text-slate-500">
              <div className="w-1/4 px-6 py-4 border-r border-slate-700">Match Details</div>
              <div className="flex-grow flex text-center">
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">W/D/W</div>
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">HT/FT</div>
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">Score</div>
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">Corners</div>
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">GG2+</div>
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">O4.5</div>
                 <div className="min-w-[90px] px-2 py-4 border-r border-slate-700">BH1.5</div>
                 <div className="flex-grow px-2 py-4">Probable Variations</div>
              </div>
            </div>
            
            <div className="divide-y divide-slate-800/50">
              {paginatedPredictions.length > 0 ? (
                paginatedPredictions.map((match, idx) => (
                  <PredictionRow key={`${match.homeTeam}-${match.date}-${idx}`} prediction={match} />
                ))
              ) : (
                <div className="py-32 text-center text-slate-500">
                  <i className="fas fa-search mb-4 text-3xl opacity-20"></i>
                  <p className="italic text-sm">No matches found matching your filters.</p>
                </div>
              )}
            </div>

            {/* Pagination */}
            {filteredPredictions.length > ITEMS_PER_PAGE && (
              <div className="p-6 bg-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredPredictions.length)} of {filteredPredictions.length}
                </span>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handlePrevPage} 
                    disabled={currentPage === 1} 
                    className="px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-black uppercase hover:text-emerald-400 disabled:opacity-30 disabled:hover:text-slate-400 transition-all"
                  >
                    Previous
                  </button>
                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                       const p = i + 1;
                       return (
                        <button 
                          key={p} 
                          onClick={() => setCurrentPage(p)}
                          className={`w-8 h-8 rounded-lg text-[10px] font-black transition-all ${currentPage === p ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500 hover:text-slate-200'}`}
                        >
                          {p}
                        </button>
                       )
                    })}
                    {totalPages > 5 && <span className="text-slate-700 px-1">...</span>}
                  </div>
                  <button 
                    onClick={handleNextPage} 
                    disabled={currentPage === totalPages} 
                    className="px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-black uppercase hover:text-emerald-400 disabled:opacity-30 disabled:hover:text-slate-400 transition-all"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="bg-slate-900 border-t border-slate-800 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-slate-900 font-bold">
               <i className="fas fa-chart-line"></i>
            </div>
            <h4 className="text-lg font-black tracking-tighter italic uppercase">GOALPRO<span className="text-emerald-400">AI</span></h4>
          </div>
          <p className="text-[10px] text-slate-600 font-black uppercase tracking-[0.3em] mb-8">
            The World's Most Comprehensive AI Prediction Aggregator.
          </p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-slate-500 text-[11px] font-bold uppercase tracking-widest">
             <a href="https://www.statarea.com" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">Statarea.com</a>
             <a href="https://www.forebet.com" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">Forebet.com</a>
             <a href="https://footystats.org" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">Footystats.org</a>
          </div>
          <p className="mt-10 text-[9px] text-slate-700 font-bold uppercase">
            &copy; {new Date().getFullYear()} GoalPro AI. For educational and entertainment purposes only.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
