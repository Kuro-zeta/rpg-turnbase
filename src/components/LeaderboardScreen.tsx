import { useState, useEffect } from 'react';
import { LeaderboardEntry, Clan } from '../types';
import { sfx } from '../audio';
import { Trophy, Shield, RefreshCw, Star, Users } from 'lucide-react';

export default function LeaderboardScreen() {
  const [activeTab, setActiveTab] = useState<'players' | 'clans'>('players');
  const [playersList, setPlayersList] = useState<any[]>([]);
  const [clansList, setClansList] = useState<Clan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = () => {
    setIsLoading(true);
    fetch('/api/leaderboards')
      .then((res) => res.json())
      .then((data) => {
        setPlayersList(data.players || []);
        setClansList(data.clans || []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Fetch leaderboards failed', err);
        setIsLoading(false);
      });
  };

  const handleRefresh = () => {
    sfx.playSelect();
    fetchLeaderboard();
  };

  return (
    <div className="bg-slate-900 border-2 border-slate-700 rounded-xl p-5 shadow-2xl relative" id="view-leaderboard-section">
      
      {/* Upper banner */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 border-b border-slate-800 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <Trophy className="text-yellow-400 w-7 h-7 animate-bounce" />
          <div>
            <h2 className="text-xl font-extrabold text-white font-sans tracking-tight">Papan Peringkat Global RuneVault</h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">Peringkat ksatria dan serikat klan klan terkuat di musim takdir aktif.</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleRefresh}
            className="p-2.5 bg-slate-950 hover:bg-slate-850 hover:text-white text-slate-400 border border-slate-805 rounded-lg transition"
            title="Muat Ulang Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs list Toggle */}
      <div className="flex gap-2 mb-4 bg-slate-950 p-1.5 rounded-lg border border-slate-850">
        <button
          onClick={() => { sfx.playSelect(); setActiveTab('players'); }}
          className={`flex-1 py-2 text-xs font-semibold rounded-md transition flex items-center justify-center gap-2 ${activeTab === 'players' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-450 hover:text-slate-200'}`}
        >
          <Star className="w-3.5 h-3.5" /> 🏆 Ksatria Elite (Pemain)
        </button>
        <button
          onClick={() => { sfx.playSelect(); setActiveTab('clans'); }}
          className={`flex-1 py-2 text-xs font-semibold rounded-md transition flex items-center justify-center gap-2 ${activeTab === 'clans' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-450 hover:text-slate-200'}`}
        >
          <Users className="w-3.5 h-3.5" /> 🛡️ Serikat Terkuat (Klan)
        </button>
      </div>

      {/* Main Table Panel */}
      {isLoading ? (
        <div className="text-center py-20 font-mono text-xs text-slate-500">
          Mengambil peringkat global dari server kuno...
        </div>
      ) : activeTab === 'players' ? (
        /* Top Players list */
        <div className="overflow-x-auto rounded-lg border border-slate-850 bg-slate-950/60">
          <table className="w-full text-left font-mono text-xs text-slate-300">
            <thead className="bg-slate-900 border-b border-slate-850 text-slate-450 uppercase tracking-widest text-[9px] font-bold">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Peringkat</th>
                <th className="py-3 px-4">Nama Ksatria</th>
                <th className="py-3 px-4 text-center">Orientasi Moral</th>
                <th className="py-3 px-4 text-center">Tingkat Level</th>
                <th className="py-3 px-4 text-right">Skor Arena (RP)</th>
              </tr>
            </thead>
            <tbody>
              {playersList.map((p, idx) => {
                const rank = idx + 1;
                const isMedal = rank <= 3;
                
                return (
                  <tr 
                    key={p.id} 
                    className="border-b border-slate-850/60 hover:bg-slate-900/40 transition"
                  >
                    <td className="py-3 px-4 text-center">
                      {isMedal ? (
                        <span className="text-sm font-bold">{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</span>
                      ) : (
                        <span className="text-slate-500 font-semibold">{rank}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-100 font-sans">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                        <span>{p.username}</span>
                        {p.clanName && (
                          <span className="text-[10px] font-mono text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 uppercase tracking-tight shrink-0 mt-0.5 sm:mt-0 font-extrabold text-xs">
                            [{p.clanName.slice(0, 4).toUpperCase()}]
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-bold">
                      <span className={`px-2 py-0.5 bg-slate-900 rounded-full text-[10px] ${p.moralAlignment === 'Light' ? 'text-amber-400 border border-amber-400/20' : p.moralAlignment === 'Void' ? 'text-violet-400 border border-violet-400/20' : 'text-slate-400 border border-slate-800'}`}>
                        {p.moralAlignment || 'Neutral'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-450">LV {p.level}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-amber-400 font-mono">🏆 {p.rankPoints} RP</td>
                  </tr>
                );
              })}

              {playersList.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    Tidak ada ksatria terdaftar untuk papan peringkat aktif ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Top Clans list */
        <div className="overflow-x-auto rounded-lg border border-slate-850 bg-slate-950/60">
          <table className="w-full text-left font-mono text-xs text-slate-300">
            <thead className="bg-slate-900 border-b border-slate-850 text-slate-450 uppercase tracking-widest text-[9px] font-bold">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Peringkat</th>
                <th className="py-3 px-4">Serikat Klan</th>
                <th className="py-3 px-4 text-center">Klan Level</th>
                <th className="py-3 px-4 text-center">Anggota Aktif</th>
                <th className="py-3 px-4 text-right">Aura Guild RP</th>
              </tr>
            </thead>
            <tbody>
              {clansList.map((clan, idx) => {
                const rank = idx + 1;
                const isMedal = rank <= 3;

                return (
                  <tr 
                    key={clan.name} 
                    className="border-b border-slate-850/60 hover:bg-slate-900/40 transition"
                  >
                    <td className="py-3 px-4 text-center">
                      {isMedal ? (
                        <span className="text-sm font-bold">{rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}</span>
                      ) : (
                        <span className="text-slate-500 font-semibold">{rank}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-100 font-sans">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold bg-slate-900 px-1.5 py-0.5 rounded text-amber-400 border border-slate-800 text-[11px] uppercase">
                          [{clan.tag}]
                        </span>
                        <span>{clan.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-405">Level {clan.level || 1}</td>
                    <td className="py-3 px-4 text-center text-slate-450">{clan.membersCount} Satya</td>
                    <td className="py-3 px-4 text-right font-extrabold text-amber-400 font-mono">🏆 {clan.totalRankPoints} RP</td>
                  </tr>
                );
              })}

              {clansList.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    Tidak ada serikat klan yang tercatat di arsip takdir.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-5 text-[10px] font-mono text-slate-500 text-center uppercase tracking-wide">
        🏆 Papan diperbarui otomatis secara real-time setiap kali turn-based mulia disimpulkan!
      </div>
    </div>
  );
}
