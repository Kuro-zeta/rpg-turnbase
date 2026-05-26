import React, { useState, useEffect } from 'react';
import { PlayerProfile, Clan } from '../types';
import { sfx } from '../audio';
import { Shield, Users, Trophy, Award, Plus, Coins, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ClanScreenProps {
  player: PlayerProfile;
  setPlayer: (p: PlayerProfile) => void;
}

export default function ClanScreen({ player, setPlayer }: ClanScreenProps) {
  const [clansList, setClansList] = useState<Clan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  // Registration States
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [clanName, setClanName] = useState<string>('');
  const [clanTag, setClanTag] = useState<string>('');
  const [clanDesc, setClanDesc] = useState<string>('');
  const [regError, setRegError] = useState<string>('');

  useEffect(() => {
    fetchClans();
  }, []);

  const fetchClans = () => {
    setIsLoading(true);
    fetch('/api/clans')
      .then((res) => res.json())
      .then((data) => {
        setClansList(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Fetch clans failed', err);
        setIsLoading(false);
      });
  };

  const handleCreateClan = (e: React.FormEvent) => {
    e.preventDefault();
    sfx.playSelect();
    setRegError('');

    if (player.gold < 500) {
      setRegError('Kekurangan emas! Menempa klan membutuhkan minimal 500 Emas.');
      return;
    }
    if (clanTag.length < 2 || clanTag.length > 4) {
      setRegError('Tag klan harus berkisar antar 2 samapai 4 karakter.');
      return;
    }

    fetch('/api/clans/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clanName: clanName.trim(),
        tag: clanTag.trim().toUpperCase(),
        description: clanDesc.trim(),
        leaderName: player.username,
        playerId: player.id
      })
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal mendaftarkan klan');
        }
        sfx.playVictory();
        
        // Deduct initial price and bind player profile
        const updated = { ...player };
        updated.gold -= 500;
        updated.clanName = data.clan.name;
        updated.clanRole = 'Leader' as const;
        setPlayer(updated);

        setShowCreateModal(false);
        fetchClans();
      })
      .catch((err: any) => {
        setRegError(err.message);
      });
  };

  const handleJoinClan = (targetClanName: string) => {
    sfx.playSelect();
    fetch('/api/clans/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clanName: targetClanName,
        playerId: player.id
      })
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal bergabung klan');
        }
        sfx.playVictory();

        // Bind player state locally
        const updated = { ...player };
        updated.clanName = targetClanName;
        updated.clanRole = 'Member' as const;
        setPlayer(updated);

        fetchClans();
      })
      .catch((err: any) => {
        alert(err.message);
      });
  };

  const handleLeaveClan = () => {
    sfx.playSelect();
    const confirm = window.confirm("Apakah Anda yakin ingin meninggalkan klan aktif ini?");
    if (!confirm) return;

    // Soft leave resetting profile binding
    const updated = { ...player };
    updated.clanName = null;
    updated.clanRole = null;
    setPlayer(updated);
    
    setTimeout(() => fetchClans(), 200);
  };

  // Find user's active clan details
  const myClan = clansList.find((c) => c.name === player.clanName);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="view-clan-section">
      
      {/* Tab Header Banner */}
      <div className="col-span-12 bg-slate-950 p-6 rounded-xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border border-yellow-500/20 text-yellow-500 rounded-full">
            <Shield className="w-8 h-8 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white font-sans tracking-tight">Kastil Guild & Klan Komunitas</h2>
            <p className="text-xs text-slate-400 mt-1 max-w-lg leading-relaxed">
              Berkumpul bersama ksatria sekutu, bangun reputasi klan, tunjukkan persatuan tangguh di jajaran liga dewa, dan dapatkan material bonus setiap musim baru!
            </p>
          </div>
        </div>

        {/* Create Clan trigger */}
        {!player.clanName ? (
          <button
            onClick={() => { sfx.playSelect(); setShowCreateModal(true); setRegError(''); }}
            id="btn-trigger-clan-register"
            className="px-5 py-3.5 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-900 hover:scale-105 active:scale-95 transition font-black tracking-wide rounded-lg text-xs uppercase flex items-center gap-2 cursor-pointer shadow-lg"
          >
            <Plus className="w-4 h-4" /> Tempa Klan Sendiri (🪙 500)
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-500">Klan aktif Anda: </span>
            <span className="bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded text-amber-400 font-extrabold font-mono text-sm uppercase">
              [{myClan?.tag || 'MEMBER'}] {player.clanName}
            </span>
            <button
              onClick={handleLeaveClan}
              className="px-3 py-1.5 bg-red-650/10 hover:bg-red-650/20 text-red-400 border border-red-500/20 hover:border-red-500/40 rounded text-xs transition font-mono"
            >
              Keluar
            </button>
          </div>
        )}
      </div>

      {/* CLAN CREATION MODAL OVERLAY */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950 bg-opacity-80 flex items-center justify-center p-4 z-50 backdrop-blur-xs"
          >
            <motion.form 
              onSubmit={handleCreateClan}
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border-2 border-slate-705 rounded-xl p-6 w-full max-w-md shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h3 className="font-bold text-slate-100 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-amber-450" /> Tempa Klan Ksatria Ke-Tujuh
                </h3>
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  className="text-slate-400 hover:text-white font-bold"
                >
                  ✕
                </button>
              </div>

              {regError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-405 font-mono">
                  ⚠️ {regError}
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] uppercase text-slate-450 font-mono mb-1">Nama Klan:</label>
                  <input
                    type="text"
                    required
                    value={clanName}
                    onChange={(e) => setClanName(e.target.value)}
                    placeholder="Contoh: Sang Penjaga Cakrawala"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase text-slate-450 font-mono mb-1">Tag Klan (3-4 Karakter):</label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={clanTag}
                      onChange={(e) => setClanTag(e.target.value.toUpperCase())}
                      placeholder="CONTOH: SGPC"
                      className="w-full bg-slate-950 border border-slate-800 rounded p-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase text-slate-450 font-mono mb-1">Biaya Pembuatan:</label>
                    <div className="bg-slate-950 border border-slate-800 rounded p-2.5 text-sm text-amber-400 font-mono font-bold flex items-center gap-1">
                      🪙 500 Emas
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase text-slate-450 font-mono mb-1">Visi & Deskripsi Klan:</label>
                  <textarea
                    rows={3}
                    value={clanDesc}
                    onChange={(e) => setClanDesc(e.target.value)}
                    placeholder="Tulis sumpah klan, batasan rekrutmen, atau motto klan di sini..."
                    className="w-full bg-slate-950 border border-slate-805 rounded p-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="w-1/2 py-2.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 hover:text-white transition text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  id="btn-submit-clan-form"
                  className="w-1/2 py-2.5 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 font-bold rounded hover:from-yellow-400 hover:to-amber-400 transition text-xs uppercase"
                >
                  TEMPA KLAN SEKARANG
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CLAN LIST ROSTER PANEL */}
      <div className="col-span-12 lg:col-span-8 space-y-4">
        <h3 className="text-md font-bold uppercase tracking-wider font-mono text-slate-350 flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-400" /> Daftar Serikat Terdaftar di Peluru Server
        </h3>

        {isLoading ? (
          <div className="text-center py-20 border border-slate-800 rounded-lg bg-slate-950/40 font-mono text-xs text-slate-500">
            Mengunduh berkas klan...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clansList.map((clan) => {
              const amMember = player.clanName === clan.name;

              return (
                <div 
                  key={clan.name} 
                  className={`p-4 bg-slate-900 border rounded-xl flex flex-col justify-between hover:border-slate-750 transition-all shadow-sm ${amMember ? 'border-amber-500/60 ring-1 ring-amber-500/20' : 'border-slate-800'}`}
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="font-mono font-extrabold bg-slate-950 text-slate-400 px-2 py-0.5 rounded text-xs border border-slate-850 uppercase">
                        [{clan.tag}]
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        Level Serikat: {clan.level || 1}
                      </span>
                    </div>

                    <h4 className="text-sm font-black text-slate-100 flex items-center gap-2 mt-2 font-sans">
                      {clan.name} {amMember && <span className="text-[10px] bg-amber-500 text-slate-950 font-mono font-extrabold px-1.5 py-0.5 rounded">ANGGOTA</span>}
                    </h4>
                    
                    <p className="text-xs text-slate-450 mt-1.5 leading-relaxed italic truncate">
                      "{clan.description}"
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-950 pt-3 flex items-center justify-between">
                    <div className="flex gap-4 text-xs font-mono text-slate-400">
                      <div>
                        <span className="block text-[9px] text-slate-550 leading-none">ANGGOTA</span>
                        <strong className="text-slate-300">{clan.membersCount} Satya</strong>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-550 leading-none">TOTAL RP</span>
                        <strong className="text-amber-400">🏆 {clan.totalRankPoints}</strong>
                      </div>
                    </div>

                    {!player.clanName && (
                      <button
                        onClick={() => handleJoinClan(clan.name)}
                        className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-450 text-slate-900 font-bold rounded text-xs tracking-wide transition cursor-pointer"
                      >
                        Gabung Ranks
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {clansList.length === 0 && (
              <div className="col-span-2 text-center py-12 border border-dashed border-slate-855 rounded-lg text-slate-500 text-xs font-mono">
                Belum ada klan yang lahir di server ini. Jadilah pelopor tempa klan pertamamu sekarang!
              </div>
            )}
          </div>
        )}
      </div>

      {/* CLAN PERFORMA HUB SIDECARD */}
      <div className="col-span-12 lg:col-span-4 space-y-4">
        <h3 className="text-md font-bold uppercase tracking-wider font-mono text-slate-350 flex items-center gap-2">
          <Award className="w-4 h-4 text-slate-400" /> Pusat Guild & Statistik
        </h3>

        {player.clanName && myClan ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
            <div className="flex flex-col items-center text-center pb-4 border-b border-slate-850">
              <span className="text-3xl">🛡️</span>
              <h4 className="text-base font-black text-white mt-2">[{myClan.tag}] {myClan.name}</h4>
              <span className="text-[10px] font-mono text-slate-500 mt-1 uppercase">Pimpinan: {myClan.leader} • Peran Anda: {player.clanRole}</span>
            </div>

            <div className="space-y-2 text-xs font-mono text-slate-300">
              <div className="flex justify-between">
                <span>🏆 Total Rank Points:</span>
                <span className="text-amber-400 font-semibold">{myClan.totalRankPoints} RP</span>
              </div>
              <div className="flex justify-between">
                <span>📦 Guild XP:</span>
                <span>{myClan.xp} XP</span>
              </div>
              <div className="flex justify-between">
                <span>🧩 Anggota Serikat:</span>
                <span>{myClan.membersCount} Ksatria</span>
              </div>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5 mb-1 text-slate-300">
                <Info className="w-3.5 h-3.5 text-amber-500" />
                <strong className="uppercase">Panduan Sumbangih</strong>
              </div>
              Bawa panji klanmu bertarung di <strong>Arena Duel Takdir Real-time</strong>. Setiap kemenangan mulia mendaftarkan 20 RP tambahan langsung di kas global poin klanmu!
            </div>
          </div>
        ) : (
          <div className="bg-slate-905 border border-dashed border-slate-805 rounded-xl p-6 text-center text-slate-500 text-xs font-mono">
            Ksatria belum memiliki sayap klan terdaftar. Bergabunglah dengan salah satu guild di kiri atau bangun serikat pribadimu demi menguasai musim puji!
          </div>
        )}
      </div>
    </div>
  );
}
