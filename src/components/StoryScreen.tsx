import { useState, useEffect } from 'react';
import { STORY_CHAPTERS } from '../data';
import { PlayerProfile } from '../types';
import { drawPixelArt } from '../pixelArt';
import { sfx } from '../audio';
import { BookOpen, ShieldAlert, Award, Star, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StoryScreenProps {
  player: PlayerProfile;
  setPlayer: (p: PlayerProfile) => void;
  onStartCampaignBattle: (enemyId: string, rewardCallback: () => void) => void;
}

export default function StoryScreen({ player, setPlayer, onStartCampaignBattle }: StoryScreenProps) {
  const [currentChapterId, setCurrentChapterId] = useState<string>('intro');
  const [logText, setLogText] = useState<string>('');
  const [activeChoiceIdx, setActiveChoiceIdx] = useState<number | null>(null);

  const chapter = STORY_CHAPTERS[currentChapterId];

  useEffect(() => {
    // Reset selection log on chapter shift
    setLogText('');
    setActiveChoiceIdx(null);
  }, [currentChapterId]);

  // Handle choice execute
  const handleChoiceSelect = (choice: any, idx: number) => {
    sfx.playSelect();
    setActiveChoiceIdx(idx);
    setLogText(choice.outcomeNarrative);

    // Apply immediate moral karma & resource rewards
    const updatedProfile = { ...player };
    updatedProfile.moralKarma += choice.karmaChange;
    
    if (choice.rewards.gold) updatedProfile.gold += choice.rewards.gold;
    if (choice.rewards.xp) {
      updatedProfile.xp += choice.rewards.xp;
      // Simple level up algorithm
      if (updatedProfile.xp >= updatedProfile.level * 100) {
        updatedProfile.xp -= updatedProfile.level * 100;
        updatedProfile.level += 1;
        sfx.playVictory();
      }
    }

    // Give ingredients
    if (choice.rewards.ingredients) {
      Object.entries(choice.rewards.ingredients).forEach(([ingId, qty]: [string, any]) => {
        updatedProfile.inventory.ingredients[ingId] = 
          (updatedProfile.inventory.ingredients[ingId] || 0) + qty;
      });
    }

    setPlayer(updatedProfile);
  };

  const handleNextStep = () => {
    if (activeChoiceIdx === null) return;
    const choice = chapter.choices[activeChoiceIdx];
    sfx.playSelect();

    const nextId = choice.nextChapterId;

    if (nextId === 'combat_goblin') {
      onStartCampaignBattle('goblin', () => {
        setCurrentChapterId('crypt_golem');
      });
    } else if (nextId === 'combat_knight') {
      onStartCampaignBattle('knight', () => {
        setCurrentChapterId('crypt_golem');
      });
    } else if (nextId.startsWith('ending_')) {
      setCurrentChapterId(nextId);
    } else {
      setCurrentChapterId(nextId);
    }
  };

  const resetCampaign = () => {
    sfx.playSelect();
    setCurrentChapterId('intro');
    // Softly reset karma
    const updated = { ...player, moralKarma: 0 };
    setPlayer(updated);
  };

  // Custom Pixel Canvas for characters
  useEffect(() => {
    const canvas = document.getElementById('story-pixel-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw Hero on the left
    drawPixelArt(ctx, 'hero_idle', 30, 40, 4, Math.floor(Date.now() / 400));

    // Draw opponent or indicator based on narrative
    if (currentChapterId.includes('goblin')) {
      drawPixelArt(ctx, 'goblin', 180, 40, 4, 0, { flipHorizontally: true });
    } else if (currentChapterId.includes('golem') || currentChapterId.includes('crypt')) {
      drawPixelArt(ctx, 'golem', 180, 30, 4.5, 0, { flipHorizontally: true });
    } else if (currentChapterId.includes('shadow') || currentChapterId.includes('cave')) {
      drawPixelArt(ctx, 'knight', 180, 35, 4, 0, { flipHorizontally: true });
    } else if (currentChapterId.startsWith('ending_light')) {
      ctx.fillStyle = '#ffb703';
      ctx.filter = 'blur(10px)';
      ctx.beginPath();
      ctx.arc(220, 80, 35, 0, Math.PI * 2);
      ctx.fill();
      ctx.filter = 'none';
      drawPixelArt(ctx, 'weapon_CelestialStaff', 200, 40, 3);
    } else if (currentChapterId.startsWith('ending_void')) {
      ctx.fillStyle = '#6247aa';
      ctx.filter = 'blur(12px)';
      ctx.beginPath();
      ctx.arc(220, 80, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.filter = 'none';
      drawPixelArt(ctx, 'weapon_ShadowDagger', 200, 40, 3.5);
    } else {
      // Default companion elf symbol (represented by Celestial Staff glow)
      drawPixelArt(ctx, 'weapon_CelestialStaff', 200, 45, 2.5);
    }
  }, [currentChapterId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="view-story-section">
      {/* 2D Dialogue Frame */}
      <div className="col-span-12 lg:col-span-8 flex flex-col bg-[#121214] border border-white/10 rounded-2xl p-6 relative shadow-2xl overflow-hidden min-h-[480px]">
        {/* Floating Aura based on Karma */}
        <div className={`absolute top-0 right-0 w-36 h-36 rounded-full filter blur-[50px] opacity-15 transition-all duration-700 ${player.moralKarma > 10 ? 'bg-[#ffd700]' : player.moralKarma < -10 ? 'bg-purple-600' : 'bg-blue-500'}`} />

        <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-4">
          <BookOpen className="text-[#ffd700] w-5 h-5 animate-pulse" />
          <h2 className="text-xl font-black font-sans tracking-tight text-white uppercase italic">
            {chapter ? chapter.title : 'Petualangan Fantasi'}
          </h2>
          <span className="ml-auto text-xs px-3 py-1 bg-[#09090b] rounded-xl border border-white/10 text-white/60 font-mono">
            Karma: <strong className={player.moralKarma > 0 ? "text-[#ffd700]" : player.moralKarma < 0 ? "text-violet-400" : "text-slate-300"}>{player.moralKarma}</strong>
          </span>
        </div>

        {/* Narrative Sprite Sandbox */}
        <div className="bg-[#09090b] rounded-2xl p-3 border border-white/10 flex justify-center mb-4 relative hover:border-white/20 transition">
          <canvas 
            id="story-pixel-canvas" 
            width={320} 
            height={130} 
            className="w-full max-w-[400px] h-[130px] image-render-pixel"
          />
          <div className="absolute top-3 left-4 bg-[#121214]/90 px-2.5 py-1 text-[9px] uppercase tracking-widest font-mono text-white/50 border border-white/10 rounded-lg">
            Lembah Takdir 2D
          </div>
        </div>

        {/* Story Text Box */}
        <div className="flex-grow bg-[#09090b]/80 border border-white/10 rounded-2xl p-5 font-normal text-white/80 leading-relaxed text-sm md:text-base relative overflow-y-auto max-h-[220px]">
          <AnimatePresence mode="wait">
            {!logText ? (
              <motion.p 
                key={chapter.narrative}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="font-sans"
              >
                {chapter.narrative}
              </motion.p>
            ) : (
              <motion.div 
                key="outcome"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-emerald-300 font-bold font-sans"
              >
                {logText}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Options Row */}
        <div className="mt-5 space-y-3">
          {!logText && chapter.choices.length > 0 ? (
            chapter.choices.map((choice, idx) => (
              <button
                key={idx}
                onClick={() => handleChoiceSelect(choice, idx)}
                id={`btn-choice-${idx}`}
                className="w-full text-left bg-[#09090b] hover:bg-[#16161a] text-zinc-100 hover:text-white border border-white/10 hover:border-[#ffd700]/30 rounded-xl p-3.5 text-xs md:text-sm transition-all duration-200 flex items-start gap-3 shadow-lg group cursor-pointer"
              >
                <div className="mt-1 bg-[#ffd700]/10 text-[#ffd700] group-hover:bg-[#ffd700] group-hover:text-[#09090b] font-black font-mono text-center rounded-lg w-6 h-6 flex items-center justify-center text-xs shadow-inner transition">
                  {idx + 1}
                </div>
                <div className="flex-1 font-sans font-semibold pt-0.5">
                  {choice.text}
                </div>
                <div className="text-[10px] shrink-0 font-mono text-[#ffd700] bg-[#ffd700]/5 px-2.5 py-1 rounded-full border border-[#ffd700]/15 lowercase font-semibold">
                  {choice.karmaChange > 0 ? `+${choice.karmaChange} light` : `${choice.karmaChange} void`}
                </div>
              </button>
            ))
          ) : logText ? (
            <div className="flex gap-4">
              <button
                onClick={handleNextStep}
                id="btn-story-continue"
                className="w-full py-3.5 bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] font-black tracking-widest rounded-xl text-xs uppercase transition-all duration-150 shadow-lg transform active:scale-95 text-center cursor-pointer"
              >
                Lanjutkan Langkah Menembus Takdir
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/10 rounded-2xl bg-[#09090b]/40">
              <Award className="w-12 h-12 text-[#ffd700] mb-2 animate-bounce" />
              <h3 className="text-base font-bold text-white tracking-tight uppercase">Kisah Bab ini Telah Berakhir</h3>
              <p className="text-xs text-white/40 mt-1.5 max-w-md">Keputusan moralmu telah mengkristalisasi garis waktu utama. Tempa senjata surgawi lainnya di Forge untuk petualangan berikutnya!</p>
              <button
                onClick={resetCampaign}
                id="btn-story-restart"
                className="mt-4 px-4 py-2 bg-[#16161a] hover:bg-[#1f1f24] text-white border border-white/10 hover:border-white/20 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Ambil Pilihan Hub Lain (Reset)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Hero Stats Sidecard */}
      <div className="col-span-12 lg:col-span-4 bg-[#121214] border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col justify-between bento-glow-gold-hover transition-all duration-300">
        <div>
          <div className="flex items-center gap-2 border-b border-white/10 pb-4 mb-4">
            <Star className="text-[#ffd700] w-4 h-4" />
            <h3 className="font-bold text-xs text-white/80 uppercase tracking-widest font-mono">Orientasi Moral</h3>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-[10px] font-mono text-white/40 uppercase tracking-widest mb-1.5 font-bold">
                <span>🌑 Void Path</span>
                <span>☀️ Light Path</span>
              </div>
              {/* Range bar */}
              <div className="w-full bg-[#09090b] rounded-full h-4 border border-white/10 p-0.5 overflow-hidden relative">
                {/* Mid line */}
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/20 z-10" />
                
                {/* Dynamically sliding indicators */}
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${player.moralKarma > 0 ? 'bg-gradient-to-r from-yellow-500 to-[#ffd700]' : 'bg-gradient-to-r from-purple-800 to-purple-500'}`}
                  style={{
                    marginLeft: `${player.moralKarma < 0 ? 50 - Math.min(50, Math.abs(player.moralKarma * 1.5)) : 50}%`,
                    width: `${Math.min(50, Math.abs(player.moralKarma * 1.5))}%`
                  }}
                />
              </div>
            </div>

            <div className="bg-[#09090b] p-3.5 rounded-xl border border-white/10 text-xs text-white/70 leading-relaxed font-sans">
              {player.moralKarma > 15 ? (
                <p className="text-[#ffd700]">
                  🛡️ <strong>Kekudusan Terang:</strong> Jiwamu murni bagaikan kristal kuil suci. Senjata tipe <strong>Celestial Staff</strong> mendapatkan tambahan efisiensi stats lifesteal sebesar 15%!
                </p>
              ) : player.moralKarma < -15 ? (
                <p className="text-purple-300 font-sans">
                  🔮 <strong>Dominasi Hampa:</strong> Jiwamu telah dinodai oleh hawa kedinginan hampa abadi. Senjata tipe <strong>Shadow Dagger</strong> dipasok ledakan kerusakan Crit Rate +15%!
                </p>
              ) : (
                <p className="text-white/50 font-sans">
                  ⚖️ <strong>Keselarasan Netral:</strong> Jiwamu stabil di garis tengah penentu kosmis. Pedang tipe <strong>Greatsword</strong> dan <strong>Spellblade</strong> seimbang di segala jenis pertarungan.
                </p>
              )}
            </div>
          </div>

          <div className="mt-6">
            <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono mb-3">Hadiah Bab Aktif</h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[#09090b] p-3 rounded-xl border border-white/10 flex items-center gap-2 select-none">
                <span className="text-lg">🪙</span>
                <div>
                  <span className="text-[9px] text-white/40 block font-mono">Emas</span>
                  <span className="text-xs font-bold font-mono text-[#ffd700]">🪙 {player.gold}</span>
                </div>
              </div>
              <div className="bg-[#09090b] p-3 rounded-xl border border-white/10 flex items-center gap-2 select-none">
                <span className="text-lg">💎</span>
                <div>
                  <span className="text-[9px] text-white/40 block font-mono">Tier Level</span>
                  <span className="text-xs font-bold font-mono text-[#ffd700]">LV {player.level}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-white/10 pt-4 text-[10px] text-white/40 leading-relaxed flex items-start gap-2 font-mono">
          <ShieldAlert className="w-3.5 h-3.5 text-white/40 shrink-0 mt-0.5" />
          <span>Pilihan moral di atas tidak bisa diulangi dalam petualangan aktif kecuali jika kamu mengulang babak murni dari jangkauan menu utama. Pilih dengan seksama keselarasan jiwamu!</span>
        </div>
      </div>
    </div>
  );
}
