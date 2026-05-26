import { useState, useEffect, useRef } from 'react';
import { WEAPON_BLUEPRINTS, INGREDIENTS_DATABASE } from '../data';
import { Weapon, PlayerProfile, Rarity } from '../types';
import { drawPixelArt } from '../pixelArt';
import { sfx } from '../audio';
import { Hammer, CircleAlert, Flame, Sparkles, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ForgeScreenProps {
  player: PlayerProfile;
  setPlayer: (p: PlayerProfile) => void;
}

export default function ForgeScreen({ player, setPlayer }: ForgeScreenProps) {
  const [selectedBlueprintIdx, setSelectedBlueprintIdx] = useState<number>(0);
  const [isForging, setIsForging] = useState<boolean>(false);
  
  // Forging mini-game states
  const [strikeStep, setStrikeStep] = useState<number>(0); // 0 to 3
  const [sliderPos, setSliderPos] = useState<number>(10); // 10 to 90 %
  const [sliderDirection, setSliderDirection] = useState<'L' | 'R'>('R');
  const [strikeResults, setStrikeResults] = useState<string[]>([]);
  const [qualityScore, setQualityScore] = useState<number>(0); // accumulated bonus
  const [newlyForgedWeapon, setNewlyForgedWeapon] = useState<Weapon | null>(null);

  const blueprint = WEAPON_BLUEPRINTS[selectedBlueprintIdx];
  const requiredMaterials = Object.entries(blueprint.recipe);

  // Check if player has the materials
  const hasMaterials = requiredMaterials.every(([ingId, qty]) => {
    return (player.inventory.ingredients[ingId] || 0) >= qty;
  });

  // Animate the needle slider during the forging mini-game
  useEffect(() => {
    if (!isForging || strikeStep >= 3) return;

    const interval = setInterval(() => {
      setSliderPos((prev) => {
        let speed = 4 + strikeStep * 2; // gets faster each strike!
        let next = prev;
        let dir = sliderDirection;

        if (dir === 'R') {
          next = prev + speed;
          if (next >= 90) {
            next = 90;
            dir = 'L';
          }
        } else {
          next = prev - speed;
          if (next <= 10) {
            next = 10;
            dir = 'R';
          }
        }
        setSliderDirection(dir);
        return next;
      });
    }, 25);

    return () => clearInterval(interval);
  }, [isForging, sliderDirection, strikeStep]);

  const handleStartForge = () => {
    if (!hasMaterials) {
      alert("Material tidak mencukupi untuk menempa senjata ini!");
      return;
    }
    sfx.playSelect();
    setIsForging(true);
    setStrikeStep(0);
    setSliderPos(15);
    setStrikeResults([]);
    setQualityScore(0);
    setNewlyForgedWeapon(null);
  };

  const handleStrike = () => {
    sfx.playClang();
    
    // Calculate accuracy around center (sweet spot is 45% - 55%)
    const centerDist = Math.abs(sliderPos - 50);
    let rating = 'MISS...';
    let addedQuality = 0;

    if (centerDist <= 5) {
      rating = 'PERFECT STRIKE! 🔥';
      addedQuality = 35;
    } else if (centerDist <= 12) {
      rating = 'GOOD HIT! ✨';
      addedQuality = 20;
    } else {
      rating = 'BENTURAN SALAH ❌';
      addedQuality = 5;
    }

    setStrikeResults((prev) => [...prev, rating]);
    setQualityScore((prev) => prev + addedQuality);

    if (strikeStep < 2) {
      setStrikeStep((prev) => prev + 1);
      setSliderPos(15); // reset pos
    } else {
      // 3rd strike complete, forge the weapon!
      finalizeForging(qualityScore + addedQuality);
    }
  };

  const finalizeForging = (finalQuality: number) => {
    setTimeout(() => {
      // Deduct materials
      const updatedProfile = { ...player };
      requiredMaterials.forEach(([ingId, qty]) => {
        updatedProfile.inventory.ingredients[ingId] -= qty;
      });

      // Compute status tier based on strike quality
      let finalRarity: Rarity = blueprint.rarity;
      let statModifier = 1.0;
      let titleSuffix = '';

      if (finalQuality >= 90) {
        finalRarity = 'Legendary';
        statModifier = 1.4;
        titleSuffix = ' [Pusaka Dewa]';
      } else if (finalQuality >= 60) {
        finalRarity = 'Epic';
        statModifier = 1.2;
        titleSuffix = ' [Gagah Perkasa]';
      } else if (finalQuality >= 30) {
        finalRarity = 'Rare';
        statModifier = 1.1;
        titleSuffix = ' [Handal]';
      } else {
        statModifier = 0.95;
        titleSuffix = ' [Tumpul]';
      }

      // Generate forged weapon item
      const newWeapon: Weapon = {
        id: `wpn_${Date.now()}`,
        name: blueprint.name + titleSuffix,
        type: blueprint.type,
        rarity: finalRarity,
        physicalDmg: Math.floor(blueprint.physicalDmg * statModifier),
        magicDmg: Math.floor(blueprint.magicDmg * statModifier),
        critRate: parseFloat((blueprint.critRate * statModifier).toFixed(2)),
        lifesteal: parseFloat((blueprint.lifesteal * statModifier).toFixed(2)),
        skillName: blueprint.skillName,
        skillDescription: blueprint.skillDescription,
        flavorText: blueprint.flavorText,
        moralAlignment: player.moralKarma > 10 ? 'Light' : player.moralKarma < -10 ? 'Void' : 'Neutral'
      };

      updatedProfile.inventory.weapons.push(newWeapon);
      
      // Auto-equip if nothing is equipped yet
      if (!updatedProfile.equippedWeaponId) {
        updatedProfile.equippedWeaponId = newWeapon.id;
      }

      setPlayer(updatedProfile);
      setNewlyForgedWeapon(newWeapon);
      setStrikeStep(3); // Advance to conclusion screen
      sfx.playVictory();
    }, 600);
  };

  const handleEquipWeapon = (wpnId: string) => {
    sfx.playSelect();
    const updated = { ...player, equippedWeaponId: wpnId };
    setPlayer(updated);
  };

  // Draw weapon canvas mockup preview
  useEffect(() => {
    const canvas = document.getElementById('blueprint-preview-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPixelArt(ctx, blueprint.type, 28, 28, 4, 0);
  }, [selectedBlueprintIdx, isForging]);

  useEffect(() => {
    if (newlyForgedWeapon) {
      const canvas = document.getElementById('new-weapon-canvas') as HTMLCanvasElement;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPixelArt(ctx, newlyForgedWeapon.type, 24, 24, 5, Math.floor(Date.now() / 300));
    }
  }, [newlyForgedWeapon]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="view-forge-section">
      {/* Forging Workshop Pane */}
      <div className="col-span-12 lg:col-span-7 bg-[#121214] border border-white/10 p-6 rounded-2xl flex flex-col justify-between shadow-2xl min-h-[500px] bento-glow-gold">
        {/* Step: Choose Blueprint */}
        {!isForging ? (
          <div>
            <div className="flex items-center gap-3 border-b border-white/10 pb-4 mb-4">
              <Hammer className="text-[#ffd700] w-5 h-5 animate-bounce" />
              <h2 className="text-xl font-black text-white font-sans tracking-tight uppercase italic">Kamar Tempa RuneForge</h2>
              <span className="ml-auto text-xs px-2.5 py-1 bg-[#09090b] rounded-xl border border-white/10 text-white/60 font-mono">
                Anvil Level: MAX
              </span>
            </div>

            {/* Selector Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 mb-4">
              {WEAPON_BLUEPRINTS.map((bp, i) => (
                <button
                  key={bp.name}
                  onClick={() => { sfx.playSelect(); setSelectedBlueprintIdx(i); }}
                  className={`p-3 rounded-xl border text-left transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer ${selectedBlueprintIdx === i ? 'bg-[#ffd700]/10 border-[#ffd700] text-white shadow-lg shadow-[#ffd700]/5' : 'bg-[#09090b] border-white/5 text-white/50 hover:border-white/20 hover:text-white'}`}
                >
                  <span className="text-xl mb-1.5">{bp.type === 'Greatsword' ? '🗡️' : bp.type === 'Spellblade' ? '🔥' : bp.type === 'Shadow Dagger' ? '⚔️' : '🪄'}</span>
                  <span className="text-[11px] font-bold block leading-tight font-sans truncate w-full">{bp.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            {/* Blueprint details */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#09090b] rounded-2xl p-4.5 border border-white/10">
              <div className="md:col-span-4 flex items-center justify-center bg-[#121214] rounded-xl p-2 border border-white/5">
                <canvas id="blueprint-preview-canvas" width={112} height={112} className="w-[112px] h-[112px] image-render-pixel" />
              </div>

              <div className="md:col-span-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-2.5 py-0.5 bg-[#ffd700]/10 border border-[#ffd700]/25 text-[#ffd700] font-mono font-bold rounded-full uppercase">
                      {blueprint.type}
                    </span>
                    <span className="text-[10px] font-mono text-white/40">
                      Rarity Dasar: {blueprint.rarity}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-2 font-sans">{blueprint.name}</h3>
                  <p className="text-xs text-white/50 font-mono mt-1 italic leading-relaxed">{blueprint.flavorText}</p>
                </div>

                <div className="mt-4 border-t border-white/5 pt-3 grid grid-cols-2 gap-2 text-xs text-white/70 font-mono">
                  <div>🔥 Fisik DMG: <strong className="text-[#ffd700]">{blueprint.physicalDmg}</strong></div>
                  <div>⚡ Sihir DMG: <strong className="text-sky-400">{blueprint.magicDmg}</strong></div>
                  <div>🎯 Crit Rate: <strong className="text-emerald-400">{Math.round(blueprint.critRate * 100)}%</strong></div>
                  <div>🧛 Lifesteal: <strong className="text-rose-400">{Math.round(blueprint.lifesteal * 100)}%</strong></div>
                </div>
              </div>
            </div>

            {/* Materials Checklist */}
            <div className="mt-6">
              <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono mb-2.5">Bahan Baku Pembuatan:</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {requiredMaterials.map(([ingId, qty]) => {
                  const dbIng = INGREDIENTS_DATABASE[ingId];
                  const currentQty = player.inventory.ingredients[ingId] || 0;
                  const satisfied = currentQty >= qty;

                  return (
                    <div 
                      key={ingId} 
                      className={`p-3 rounded-xl border text-xs flex justify-between items-center bg-[#09090b] ${satisfied ? 'border-white/10' : 'border-red-500/30 bg-red-500/5'}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{dbIng?.pixelArtType === 'ore' ? '🪨' : dbIng?.pixelArtType === 'obsidian' ? '🖤' : dbIng?.pixelArtType === 'dragonscale' ? '🐉' : dbIng?.pixelArtType === 'moonstone' ? '🌙' : '🧪'}</span>
                        <div className="min-w-0">
                          <strong className="block text-white font-sans text-xs truncate w-[85px]">{dbIng?.name}</strong>
                          <span className={`text-[10px] font-mono block mt-0.5 ${satisfied ? 'text-white/40' : 'text-red-400 font-extrabold'}`}>
                            {currentQty} / {qty}
                          </span>
                        </div>
                      </div>
                      {satisfied ? (
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <CircleAlert className="w-4 h-4 text-red-500 shrink-0 animate-pulse" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <button
                onClick={handleStartForge}
                id="btn-trigger-forge"
                disabled={!hasMaterials}
                className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer border ${hasMaterials ? 'bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] border-[#ffd700] hover:shadow-[0_0_15px_rgba(255,215,0,0.2)] shadow-lg' : 'bg-[#09090b] text-white/20 border-white/5 cursor-not-allowed'}`}
              >
                {hasMaterials ? '🔥 MULAI MENEMPA SENJATA (MINI-GAME) 🔥' : 'KUMPULKAN BAHAN KHUSUS UNTUK MENEMPA'}
              </button>
            </div>
          </div>
        ) : strikeStep < 3 ? (
          /* Step: Interactive Mini-Game */
          <div className="flex flex-col justify-between h-full py-8 text-center" id="forge-mini-game-stage">
            <div>
              <Flame className="w-12 h-12 text-orange-500 mx-auto animate-bounce" />
              <h3 className="text-lg font-black text-white mt-3 font-sans uppercase">Menempa {blueprint.name} ...</h3>
              <p className="text-xs text-white/50 mt-1.5 max-w-sm mx-auto leading-relaxed">
                Tekan tombol hantam tepat di kotak api merah <strong>[🔥 SWEET SPOT]</strong> untuk meningkatkan kekuatan stats akhir senjata!
              </p>
            </div>

            {/* Rhythmic Hit Bar Panel */}
            <div className="my-8 px-4">
              <div className="text-xs font-mono text-white/40 uppercase tracking-wider mb-2.5">
                Hantaman: <strong className="text-white">{strikeStep + 1} / 3</strong> | Kualitas: <strong className="text-[#ffd700]">{qualityScore}</strong>
              </div>

              <div className="w-full bg-[#09090b] h-10 rounded-2xl border border-white/10 relative overflow-hidden flex items-center justify-center p-1">
                {/* Visual Sweet Spot center indicator */}
                <div className="absolute left-[45%] right-[45%] top-0 bottom-0 bg-red-600/70 z-10 flex items-center justify-center text-[10px] font-bold border-l border-r border-[#ffd700] text-white select-none">
                  🔥
                </div>

                {/* Oscillating needle needle slide */}
                <div 
                  className="absolute w-4 h-[90%] bg-[#ffd700] rounded-lg border border-[#09090b] z-20 shadow-lg transform -translate-x-1/2 cursor-pointer outline-none"
                  style={{ left: `${sliderPos}%` }}
                />
              </div>

              <div className="flex justify-between font-mono text-[10px] text-white/30 uppercase tracking-widest mt-2 px-1">
                <span>Lambat</span>
                <span className="text-[#ffd700] font-black">PUSAT TEMPA</span>
                <span>Cepat</span>
              </div>
            </div>

            {/* Result ticks */}
            <div className="flex justify-center gap-3 my-2 min-h-[30px]">
              {strikeResults.map((res, i) => (
                <span key={i} className="text-xs bg-[#09090b] border border-white/10 px-3 py-1 rounded-full font-mono text-[#ffd700] shadow">
                  {res}
                </span>
              ))}
            </div>

            <div className="mt-4">
              <button
                onClick={handleStrike}
                id="btn-strike-hammer"
                className="w-48 h-16 bg-[#ffd700] text-[#09090b] hover:bg-yellow-400 font-extrabold rounded-full shadow-lg border border-yellow-300 active:scale-90 hover:scale-105 transition transform text-center text-sm md:text-base cursor-pointer tracking-wider flex items-center justify-center gap-2 mx-auto"
              >
                🔨 HANTAM SEKARANG!
              </button>
            </div>
          </div>
        ) : (
          /* Step: Newly Forged Weapon Revealed */
          <div className="flex flex-col justify-between h-full py-4 text-center">
            <div>
              <Sparkles className="w-12 h-12 text-yellow-404 mx-auto animate-pulse" />
              <h2 className="text-xl font-bold bg-[#ffd700] hover:bg-yellow-300 text-slate-950 mt-2 rounded">Menempaan Sukses Sempurna!</h2>
              <p className="text-xs text-slate-400">Senjata pusaka takdirmu telah siap untuk menebas monster dan lawan arena.</p>
            </div>

            {/* Rendered Canvas for Epic Forged item */}
            <div className="my-5 flex flex-col items-center">
              <div className="bg-[#09090b] p-4 border border-white/10 rounded-2xl flex items-center justify-center relative shadow-lg">
                <canvas id="new-weapon-canvas" width={128} height={128} className="w-[128px] h-[128px] image-render-pixel" />
                
                {/* Floating tags */}
                <div className="absolute -top-3 px-3 py-0.5 bg-[#ffd700] text-slate-950 font-bold font-mono text-xs rounded-full uppercase shadow">
                  {newlyForgedWeapon?.rarity}
                </div>
              </div>

              <h3 className="text-lg font-bold text-white mt-4">{newlyForgedWeapon?.name}</h3>
              <p className="text-xs text-slate-400 max-w-sm mt-1 px-4">{newlyForgedWeapon?.flavorText}</p>
            </div>

            {/* Stats list of Newly forged weapon */}
            {newlyForgedWeapon && (
              <div className="bg-[#09090b]/80 rounded-2xl p-4.5 max-w-sm mx-auto border border-white/10 grid grid-cols-2 gap-2 text-xs font-mono text-left">
                <div className="text-slate-300">💥 Fisik DMG: <span className="text-amber-400 font-bold">{newlyForgedWeapon.physicalDmg}</span></div>
                <div className="text-slate-300">🪄 Sihir DMG: <span className="text-sky-400 font-bold">{newlyForgedWeapon.magicDmg}</span></div>
                <div className="text-slate-300">🎯 Crit Rate: <span className="text-emerald-400 font-bold">{Math.round(newlyForgedWeapon.critRate * 100)}%</span></div>
                <div className="text-slate-300">🧛 Lifesteal: <span className="text-rose-400 font-bold">{Math.round(newlyForgedWeapon.lifesteal * 100)}%</span></div>
                <div className="col-span-2 text-xs text-sky-300 border-t border-slate-850 pt-2 font-sans mt-1">
                  💡 <strong>Skill:</strong> {newlyForgedWeapon.skillName} (<em>{newlyForgedWeapon.skillDescription}</em>)
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  if (newlyForgedWeapon) handleEquipWeapon(newlyForgedWeapon.id);
                  setIsForging(false);
                }}
                id="btn-equip-close"
                className="w-full py-4 bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] font-black uppercase rounded-xl text-xs tracking-widest cursor-pointer transition shadow-lg"
              >
                Pasang Senjata Baru & Kembali
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Forged Weapons Inventory Sidecard */}
      <div className="col-span-12 lg:col-span-5 bg-[#121214] border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 border-b border-white/10 pb-4 mb-4">
            <Flame className="text-[#ffd700] w-4 h-4" />
            <h3 className="font-bold text-sm text-slate-200 uppercase tracking-wider font-mono">Simpanan Senjatamu</h3>
            <span className="ml-auto text-xs font-mono text-white/40">Total: {player.inventory.weapons.length}</span>
          </div>

          {/* Weapons Roster List */}
          <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
            {player.inventory.weapons.map((wpn) => {
              const isEquipped = player.equippedWeaponId === wpn.id;

              return (
                <div 
                  key={wpn.id} 
                  className={`p-3 rounded-xl border flex flex-col justify-between relative shadow-sm ${isEquipped ? 'bg-[#ffd700]/5 border-[#ffd700]' : 'bg-[#09090b] border-white/10'}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-[#121214] border border-white/5 rounded text-slate-400 uppercase">
                          {wpn.type}
                        </span>
                        <span className={`text-[9px] font-bold font-mono px-1.5 rounded uppercase ${wpn.rarity === 'Legendary' || wpn.rarity === 'Mythic' ? 'bg-[#ffd700]/20 text-[#ffd700]' : wpn.rarity === 'Epic' ? 'bg-purple-500/10 text-purple-400' : 'bg-white/5 text-white/50 border border-white/5'}`}>
                          {wpn.rarity}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white mt-1.5">{wpn.name}</h4>
                    </div>
                    
                    {!isEquipped && (
                      <button
                        onClick={() => handleEquipWeapon(wpn.id)}
                        className="px-2.5 py-1 bg-[#121214] hover:bg-[#16161a] border border-white/10 hover:border-[#ffd700]/30 text-white rounded text-[10px] font-mono tracking-wide transition cursor-pointer"
                      >
                        Pasang
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-4 gap-1 border-t border-white/10 mt-2.5 pt-2 text-[10px] font-mono text-white/40">
                    <div>🗡️ AD: <span className="text-white/80">{wpn.physicalDmg}</span></div>
                    <div>🪄 AP: <span className="text-white/80">{wpn.magicDmg}</span></div>
                    <div>🎯 CRT: <span className="text-white/80">{Math.round(wpn.critRate * 100)}%</span></div>
                    <div>🧛 LFS: <span className="text-white/80">{Math.round(wpn.lifesteal * 100)}%</span></div>
                  </div>

                  {isEquipped && (
                    <div className="absolute top-2 right-2 bg-gradient-to-r from-yellow-500 to-[#ffd700] p-0.5 rounded-full shadow border border-[#09090b]">
                      <Check className="w-2.5 h-2.5 text-[#09090b]" />
                    </div>
                  )}
                </div>
              );
            })}

            {player.inventory.weapons.length === 0 && (
              <div className="text-center py-10 border border-dashed border-white/10 rounded-lg text-white/30 text-xs font-mono">
                Tidak ada senjata tersimpan. Seleksi satu resep diatas dan mulai tempa sekarang!
              </div>
            )}
          </div>
        </div>

        <div className="bg-[#09090b] p-3 rounded-lg border border-white/10 text-[10px] font-mono text-white/40 mt-4 leading-relaxed">
          💡 <strong>Tips Penempa:</strong> Hantaman pada sweet spot di mini-game bernilai 35 poin, sedangkan hantaman biasa hanya 20 poin. kumpulkan minimal 90 poin untuk menaklukkan takdir dan mengekstrak senjata ber-kategori <strong>Mythic/Legendary Pusaka Dewa!</strong>
        </div>
      </div>
    </div>
  );
}
