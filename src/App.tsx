import { useState, useEffect } from 'react';
import { PlayerProfile, Weapon, BattleCharacter, EnemyTemplate } from './types';
import { ENEMY_TEMPLATES, HERO_CLASSES, HeroClass } from './data';
import { sfx } from './audio';
import { drawPixelArt } from './pixelArt';
import { motion, AnimatePresence } from 'motion/react';

// Interactive Screen Component Imports
import StoryScreen from './components/StoryScreen';
import ForgeScreen from './components/ForgeScreen';
import MultiplayerScreen from './components/MultiplayerScreen';
import ClanScreen from './components/ClanScreen';
import LeaderboardScreen from './components/LeaderboardScreen';

// Lucide icon assets
import { 
  Users, 
  Swords, 
  Hammer, 
  BookOpen, 
  Trophy, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Coins, 
  Star, 
  ShieldAlert, 
  Compass, 
  Gift, 
  UserRound,
  Gamepad2,
  ListRestart
} from 'lucide-react';

export default function App() {
  // 1. Initial State Seeded with gold & elements to guarantee immediate playable fun!
  const [player, setPlayer] = useState<PlayerProfile>({
    id: `u_${Math.floor(Math.random() * 100000)}`,
    username: 'KsatriaRune',
    level: 1,
    xp: 0,
    gold: 300,
    moralKarma: 0,
    inventory: {
      ingredients: {
        'ore_iron': 5,
        'ore_obsidian': 2,
        'scale_dragon': 1,
        'mana_rune': 1
      },
      weapons: [
        {
          id: 'wpn_starter',
          name: 'Belati Besi Lapis Ringan',
          type: 'Shadow Dagger',
          rarity: 'Common',
          physicalDmg: 15,
          magicDmg: 2,
          critRate: 0.1,
          lifesteal: 0,
          skillName: 'Sabetan Cepat',
          skillDescription: 'Mereset jeda dengan 100% damage fisik.',
          flavorText: 'Belati usang penjelajah awal, sedikit berkarat namun aman.'
        }
      ]
    },
    equippedWeaponId: 'wpn_starter',
    clanName: null,
    clanRole: null,
    rankPoints: 1000,
    seasonCompletedQuests: [],
    selectedClassId: 'rune_knight',
    unlockedClassIds: ['rune_knight', 'arcane_mage', 'shadow_rogue', 'moon_priest']
  });

  const [activeTab, setActiveTab] = useState<'tavern' | 'story' | 'forge' | 'arena' | 'clan' | 'leaderboard'>('tavern');

  // Background Synth Sound State
  const [isPlayingTheme, setIsPlayingTheme] = useState<boolean>(false);
  const [soundTrack, setSoundTrack] = useState<'tavern' | 'battle'>('tavern');
  const [isAudioInitialized, setIsAudioInitialized] = useState<boolean>(false);

  // Campaign wilderness combat state
  const [activeWildernessCombat, setActiveWildernessCombat] = useState<any | null>(null);
  const [campaignVictoryCallback, setCampaignVictoryCallback] = useState<(() => void) | null>(null);

  // Initialize soundtrack selection
  useEffect(() => {
    if (!isAudioInitialized) return;
    if (activeTab === 'arena' || activeTab === 'story' && activeWildernessCombat) {
      setSoundTrack('battle');
      sfx.startMusic('battle');
    } else {
      setSoundTrack('tavern');
      sfx.startMusic('tavern');
    }
  }, [activeTab, isAudioInitialized, activeWildernessCombat]);

  const toggleSoundtrack = () => {
    sfx.resumeContext();
    setIsAudioInitialized(true);
    if (isPlayingTheme) {
      sfx.stopMusic();
      setIsPlayingTheme(false);
    } else {
      sfx.startMusic(soundTrack);
      setIsPlayingTheme(true);
    }
  };

  const handleStartCampaignBattle = (enemyId: string, onVictory: () => void) => {
    sfx.playSelect();
    const template = ENEMY_TEMPLATES[enemyId];
    if (!template) return;

    setCampaignVictoryCallback(() => onVictory);

    const activeClass = HERO_CLASSES.find(c => c.id === (player.selectedClassId || 'rune_knight')) || HERO_CLASSES[0];

    // Initialize turn combat data
    const combatState = {
      enemyTemplate: template,
      playerHp: activeClass.baseMaxHp + player.level * 10,
      playerMaxHp: activeClass.baseMaxHp + player.level * 10,
      playerMp: activeClass.baseMaxMp + player.level * 5,
      playerMaxMp: activeClass.baseMaxMp + player.level * 5,
      enemyHp: template.maxHp,
      enemyMaxHp: template.maxHp,
      turn: 'player' as 'player' | 'enemy' | 'victory' | 'defeat',
      defendActive: false,
      enemyDefendActive: false,
      logs: [`⚔️ Pertarungan Kampanye dimulai melawan ${template.name}!`],
      // Animation state variables
      animAttacker: null as 'player' | 'enemy' | null,
      animFlashed: null as 'player' | 'enemy' | null,
      animXOffsetPlayer: 0,
      animXOffsetEnemy: 0,
      animVfxColor: null as string | null
    };

    setActiveWildernessCombat(combatState);
  };

  const handleCampaignCombatAction = (action: 'attack' | 'skill' | 'spell' | 'defend') => {
    if (!activeWildernessCombat || activeWildernessCombat.turn !== 'player') return;

    const equipped = player.inventory.weapons.find(w => w.id === player.equippedWeaponId);
    const activeClass = HERO_CLASSES.find(c => c.id === (player.selectedClassId || 'rune_knight')) || HERO_CLASSES[0];
    let logText = '';
    let dmg = 0;
    
    let nextEnemyDefend = activeWildernessCombat.enemyDefendActive;
    let nextPlayerDefend = false;

    if (action === 'attack') {
      const baseDmg = equipped?.physicalDmg || 20;
      dmg = Math.floor(baseDmg * (1 + Math.random() * 0.2) * activeClass.physicalPower);
      if (activeWildernessCombat.enemyDefendActive) {
        dmg = Math.floor(dmg * 0.4);
      }
      logText = `Kamu menyerang dengan gesit ([${activeClass.name}] Affinity), menghasilkan ${dmg} DMG!`;
    } else if (action === 'skill') {
      if (activeWildernessCombat.playerMp < activeClass.signatureSkill.mpCost) {
        alert(`Mana tidak mencukupi! Butuh ${activeClass.signatureSkill.mpCost} MP untuk jurus ${activeClass.signatureSkill.name}.`);
        return;
      }
      const baseDmg = equipped?.physicalDmg || 20;
      dmg = Math.floor(baseDmg * activeClass.signatureSkill.baseDamageMult * activeClass.physicalPower);
      if (activeWildernessCombat.enemyDefendActive) {
        dmg = Math.floor(dmg * 0.4);
      }
      
      if (activeClass.signatureSkill.type === 'shield') {
        logText = `Kamu memicu [${activeClass.signatureSkill.name}], melukai lawan ${dmg} DMG dan memunculkan perisai tameng kokoh!`;
      } else if (activeClass.signatureSkill.type === 'heal') {
        logText = `Kamu mengalirkan mantra [${activeClass.signatureSkill.name}], melukai musuh ${dmg} DMG dan memulihkan vitalitas diri!`;
      } else if (activeClass.signatureSkill.type === 'lifesteal') {
        const stolen = Math.floor(dmg * 0.25);
        logText = `Kamu melepaskan sabetan penyerapan [${activeClass.signatureSkill.name}], melukai musuh ${dmg} DMG dan menyerap ${stolen} HP darah!`;
      } else {
        logText = `Kamu melepaskan jurus legendaris [${activeClass.signatureSkill.name}], menghasilkan ${dmg} DMG dahsyat!`;
      }
    } else if (action === 'spell') {
      if (activeWildernessCombat.playerMp < 20) {
        alert("Mana tidak mencukupi!");
        return;
      }
      const baseDmg = equipped?.magicDmg || 10;
      dmg = Math.floor((baseDmg * 1.8 + Math.random() * 6) * activeClass.magicPower);
      logText = `Kamu melemparkan bola api neon purba ([${activeClass.name}] Affinity), membakar musuh sebesar ${dmg} DMG!`;
    } else if (action === 'defend') {
      nextPlayerDefend = true;
      logText = `Kamu bersikap protektif melindungi titik vital tubuhmu!`;
    }

    const nextPlayHp_Pre = activeWildernessCombat.playerHp;
    let nextPlayerHp = nextPlayHp_Pre;
    if (action === 'skill') {
      if (activeClass.signatureSkill.type === 'heal') {
        nextPlayerHp = Math.min(activeWildernessCombat.playerMaxHp, nextPlayHp_Pre + 25);
      } else if (activeClass.signatureSkill.type === 'lifesteal') {
        const stolen = Math.floor(dmg * 0.25);
        nextPlayerHp = Math.min(activeWildernessCombat.playerMaxHp, nextPlayHp_Pre + stolen);
      } else if (activeClass.signatureSkill.type === 'shield') {
        nextPlayerHp = Math.min(activeWildernessCombat.playerMaxHp, nextPlayHp_Pre + 15);
      }
    }

    const nextEnemyHp = action === 'defend' ? activeWildernessCombat.enemyHp : Math.max(0, activeWildernessCombat.enemyHp - dmg);
    const nextPlayerMp = action === 'skill' ? activeWildernessCombat.playerMp - activeClass.signatureSkill.mpCost : action === 'spell' ? activeWildernessCombat.playerMp - 20 : activeWildernessCombat.playerMp;

    const baseLog = [...activeWildernessCombat.logs, logText];

    const updatedState = {
      ...activeWildernessCombat,
      playerHp: nextPlayerHp,
      enemyHp: nextEnemyHp,
      playerMp: nextPlayerMp,
      defendActive: nextPlayerDefend,
      enemyDefendActive: false, // Reset enemy defend
      logs: baseLog,
      // Play Attack animations immediately
      animAttacker: 'player' as 'player' | 'enemy' | null,
      animFlashed: null as 'player' | 'enemy' | null,
      animXOffsetPlayer: 45,
      animXOffsetEnemy: 0,
      animVfxColor: action === 'skill' ? activeClass.signatureSkill.vfxColor : action === 'spell' ? '#00b4d8' : '#ffffff'
    };

    setActiveWildernessCombat(updatedState);

    // 1. Highlight hit impact after 220ms
    setTimeout(() => {
      sfx.playHit();
      setActiveWildernessCombat((curr: any) => {
        if (!curr) return null;
        return {
          ...curr,
          animFlashed: 'enemy',
          animXOffsetPlayer: 52
        };
      });
    }, 220);

    // 2. Return slide back after 450ms
    setTimeout(() => {
      setActiveWildernessCombat((curr: any) => {
        if (!curr) return null;
        return {
          ...curr,
          animAttacker: null,
          animFlashed: null,
          animXOffsetPlayer: 0,
          animVfxColor: null
        };
      });
    }, 450);

    if (nextEnemyHp <= 0) {
      setTimeout(() => {
        // Victory in Wilderness fight!
        sfx.playVictory();
        setActiveWildernessCombat((curr: any) => {
          if (!curr) return null;
          return {
            ...curr,
            logs: [...curr.logs, `🎉 Kemenangan Gemilang! ${curr.enemyTemplate.name} telah tumbang!`],
            turn: 'victory'
          };
        });
        
        // Roll Loot rewards
        const rewards = activeWildernessCombat.enemyTemplate.rewards;
        const gainedGold = rewards.gold;
        const gainedXp = rewards.xp;

        const earnedIngredients: Record<string, number> = {};
        rewards.materials.forEach((mat: any) => {
          if (Math.random() <= mat.chance) {
            const qty = Math.floor(Math.random() * (mat.qty[1] - mat.qty[0] + 1)) + mat.qty[0];
            earnedIngredients[mat.ingredientId] = qty;
          }
        });

        // Update Player profile state
        const updatedProfile = { ...player };
        updatedProfile.gold += gainedGold;
        updatedProfile.xp += gainedXp;
        
        Object.entries(earnedIngredients).forEach(([id, qty]) => {
          updatedProfile.inventory.ingredients[id] = (updatedProfile.inventory.ingredients[id] || 0) + qty;
        });

        if (updatedProfile.xp >= updatedProfile.level * 100) {
          updatedProfile.xp -= updatedProfile.level * 100;
          updatedProfile.level++;
        }

        setPlayer(updatedProfile);

        // Trigger story advance callback
        if (campaignVictoryCallback) {
          campaignVictoryCallback();
        }
      }, 700);
      return;
    }

    // Switch to enemy turn on delay
    setTimeout(() => {
      setActiveWildernessCombat((curr: any) => {
        if (!curr || curr.enemyHp <= 0) return curr;
        return {
          ...curr,
          turn: 'enemy'
        };
      });

      // Simulated simple enemy choice logic (1 sec delay)
      setTimeout(() => {
        setActiveWildernessCombat((currentState: any) => {
          if (!currentState || currentState.turn !== 'enemy') return currentState;

          const enemy = currentState.enemyTemplate;
          let enemyLogText = '';
          let enemyDmg = 0;

          const isSpell = Math.random() > 0.6;
          if (isSpell) {
            enemyDmg = Math.floor(enemy.magicDmg * 1.5);
            if (currentState.defendActive) {
              enemyDmg = Math.floor(enemyDmg * 0.4);
              enemyLogText = `${enemy.name} melancarkan gempa kabut jahat! Berhasil dilindungi perisaimu, menerima ${enemyDmg} DMG.`;
            } else {
              enemyLogText = `${enemy.name} membentuk pilar badai sihir dingin, menyambar jiwamu dengan keras sebesar ${enemyDmg} DMG!`;
            }
          } else {
            enemyDmg = Math.floor(enemy.physicalDmg * (1 + Math.random() * 0.2));
            if (currentState.defendActive) {
              enemyDmg = Math.floor(enemyDmg * 0.4);
              enemyLogText = `${enemy.name} mengayunkan gada besarnya! Ditahan tameng pertahananmu, tersisa ${enemyDmg} DMG.`;
            } else {
              enemyLogText = `${enemy.name} melibas cakarnya mengenai pelat dadamu menghasilkan ${enemyDmg} DMG!`;
            }
          }

          const nextPlHp = Math.max(0, currentState.playerHp - enemyDmg);
          const logsList = [...currentState.logs, enemyLogText];

          const animColor = isSpell ? '#00b4d8' : '#e63946';

          const stateWithEnemyAnim = {
            ...currentState,
            logs: logsList,
            animAttacker: 'enemy' as 'player' | 'enemy' | null,
            animFlashed: null as 'player' | 'enemy' | null,
            animXOffsetEnemy: -45,
            animVfxColor: animColor
          };

          // Hit impact on player after 220ms
          setTimeout(() => {
            sfx.playHit();
            setActiveWildernessCombat((curr: any) => {
              if (!curr) return null;
              return {
                ...curr,
                animFlashed: 'player',
                animXOffsetEnemy: -52
              };
            });
          }, 220);

          // Return enemy back
          setTimeout(() => {
            setActiveWildernessCombat((curr: any) => {
              if (!curr) return null;
              return {
                ...curr,
                animAttacker: null,
                animFlashed: null,
                animXOffsetEnemy: 0,
                animVfxColor: null
              };
            });
          }, 450);

          if (nextPlHp <= 0) {
            setTimeout(() => {
              sfx.playDefeat();
              setActiveWildernessCombat((curr: any) => {
                if (!curr) return null;
                return {
                  ...curr,
                  playerHp: 0,
                  logs: [...curr.logs, `💀 Pingsan! Anda dikalahkan oleh monster penjarah Wilderness. Kembalilah untuk mengasah takdir di Kamar Tempa!`],
                  turn: 'defeat'
                };
              });
            }, 600);
            return stateWithEnemyAnim;
          }

          return {
            ...stateWithEnemyAnim,
            playerHp: nextPlHp,
            defendActive: false,
            turn: 'player' as 'player' | 'enemy' | 'victory' | 'defeat'
          };
        });
      }, 1000);
    }, 850);
  };

  // Close battle Overlay
  const closeCampaignCombat = () => {
    sfx.playSelect();
    setActiveWildernessCombat(null);
    setCampaignVictoryCallback(null);
  };

  // Active Equipped Weapon details helper
  const equippedWeapon = player.inventory.weapons.find(w => w.id === player.equippedWeaponId);

  // Daily Seasonal Event Banner System (Pemeliharaan Musiman Berkala)
  const completeSeasonalQuest = (questId: string, goldReward: number, ingIdReward: string) => {
    sfx.playSelect();
    if (player.seasonCompletedQuests.includes(questId)) return;

    sfx.playVictory();
    const updated = { ...player };
    updated.gold += goldReward;
    updated.inventory.ingredients[ingIdReward] = (updated.inventory.ingredients[ingIdReward] || 0) + 1;
    updated.seasonCompletedQuests.push(questId);
    setPlayer(updated);
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#e4e4e7] flex flex-col font-sans selection:bg-[#ffd700] selection:text-[#09090b]" id="rune-forge-app-frame">
      
      {/* 1. TOP TITLE HEADER BAR & MUSIC CONSOLE */}
      <header className="bg-[#121214] border-b border-white/10 py-4 px-4 md:px-8 flex justify-between items-center shadow-2xl relative z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#ffd700] rounded-xl flex items-center justify-center text-[#09090b] font-black border border-white/20 shadow-[0_0_15px_rgba(255,215,0,0.15)] select-none animate-pulse">
            🔨
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black tracking-tighter text-[#ffd700] uppercase italic font-sans leading-none">
              RuneForge <span className="text-white font-mono not-italic text-sm">RPG</span>
            </h1>
            <p className="text-[10px] font-mono text-white/40 uppercase tracking-[0.15em] mt-1">
              Season 1: Obsidian Crucible • 2D Retro Adventure
            </p>
          </div>
        </div>

        {/* Audio Console Controls */}
        <div className="flex items-center gap-3">
          {/* Gold Coin HUD Widget */}
          <div className="bg-[#09090b] border border-white/10 px-4 py-2 rounded-xl flex items-center gap-2.5 font-mono text-xs shadow-inner transition hover:border-[#ffd700]/30">
            <span className="text-base select-none">🪙</span>
            <div>
              <span className="text-[9px] text-white/40 block leading-none font-mono">EMAS KAS</span>
              <span className="font-bold text-[#ffd700]">{player.gold}</span>
            </div>
          </div>

          <button
            onClick={toggleSoundtrack}
            id="btn-soundtrack-toggle"
            className={`p-2.5 rounded-xl border transition flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 transition-all duration-200 ${isPlayingTheme ? 'bg-[#ffd700] border-white/20 text-[#09090b] font-bold shadow-[0_0_15px_rgba(255,215,0,0.2)]' : 'bg-[#09090b] border-white/10 text-white/60 hover:text-white hover:border-white/20'}`}
            title="Klik untuk menyalakan Chiptune RPG Soundtrack"
          >
            {isPlayingTheme ? <Volume2 className="w-4 h-4 animate-spin-slow" /> : <VolumeX className="w-4 h-4" />}
            <span className="text-[9px] font-mono hidden md:inline tracking-wider font-extrabold">{isPlayingTheme ? 'VOL: ON' : 'VOL: OFF'}</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN NAVIGATOR TABS BAR - FLOATING BENTO CAPSULE DOCK */}
      <nav className="bg-[#121214] border border-white/10 rounded-2xl mx-auto mt-6 mb-2 max-w-7xl w-[calc(100%-2rem)] flex overflow-x-auto relative z-10 scrollbar-hide p-1.5 shadow-xl transition-all duration-300 hover:border-white/20">
        <div className="w-full flex gap-1 justify-start md:justify-center">
          {[
            { id: 'tavern', label: 'Taverna', icon: Compass },
            { id: 'story', label: 'Wilderness', icon: BookOpen },
            { id: 'forge', label: 'Penempaan (Forge)', icon: Hammer },
            { id: 'arena', label: 'Arena PvP', icon: Swords },
            { id: 'clan', label: 'Klan Guild', icon: Users },
            { id: 'leaderboard', label: 'Papan Peringkat', icon: Trophy }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => { sfx.playSelect(); setActiveTab(tab.id as any); }}
                id={`nav-tab-${tab.id}`}
                className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-xl transition-all duration-200 shrink-0 uppercase tracking-widest cursor-pointer ${active ? 'bg-[#ffd700] text-[#09090b] shadow-[0_0_12px_rgba(255,215,0,0.15)] scale-103' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      {/* 3. CORE ADVENTURE HUB WINDOW */}
      <main className="flex-grow max-w-7xl mx-auto w-full p-4 md:p-6 pb-24 relative">
        <AnimatePresence mode="wait">
          
          {/* TAVERNA LANDING & ACTIVE HERO HUD */}
          {activeTab === 'tavern' && (
            <div className="space-y-6" id="stage-tavern-home">
              
              {/* Primary Welcome Banner Card */}
              <div className="bg-gradient-to-br from-[#121214] to-[#16161a] p-6 rounded-2xl border border-white/10 flex flex-col md:flex-row items-center gap-6 shadow-2xl relative overflow-hidden bento-glow-gold-hover transition-all duration-300">
                <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-[#ffd700]/5 filter blur-[40px] opacity-40" />
                
                {/* 2D Hero Avatar frame */}
                <div className="bg-[#09090b] p-4 border border-white/10 rounded-2xl flex flex-col items-center justify-center relative shadow-md">
                  <canvas 
                    id="hero-tavern-display" 
                    width={96} 
                    height={96} 
                    className="w-24 h-24 image-render-pixel"
                    ref={(canvas) => {
                      if (!canvas) return;
                      const ctx = canvas.getContext('2d');
                      if (ctx) {
                        ctx.clearRect(0, 0, 96, 96);
                        const activeClass = HERO_CLASSES.find(c => c.id === (player.selectedClassId || 'rune_knight')) || HERO_CLASSES[0];
                        drawPixelArt(ctx, 'hero_idle', 16, 16, 4, Math.floor(Date.now() / 400), { palette: activeClass.palette });
                      }
                    }}
                  />
                  <span className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-[#ffd700] border border-[#ffd700]/20 bg-[#ffd700]/5 px-2.5 py-0.5 rounded-full mt-2.5">
                    {player.moralKarma > 10 ? '☀️ Ksatria Terang' : player.moralKarma < -10 ? '🔮 Pangeran Void' : '⚖️ Rune Adventurer'}
                  </span>
                </div>

                <div className="flex-1 space-y-3">
                  <div>
                    <h2 className="text-xl md:text-3xl font-black text-white font-sans tracking-tight">Salam Mulia, {player.username}!</h2>
                    <p className="text-xs text-white/40 mt-1 max-w-lg leading-relaxed font-sans">
                      Kamu berada di Tavern Pemburu, sumur takdir bagi pengelana RuneValley. Tempa baja andalan, taklukkan alur cerita, kumpulkan lencana klan, dan pimpin papan peringkat global!
                    </p>
                  </div>

                  {/* Equipped Weapon Profile */}
                  <div className="flex items-center gap-3 bg-[#09090b] p-3 rounded-xl border border-white/10 max-w-sm transition hover:border-[#ffd700]/20">
                    <span className="text-2xl">🗡️</span>
                    <div>
                      <span className="text-[10px] text-white/40 block leading-none font-mono">SENJATA TERPASANG</span>
                      <strong className="text-xs text-white font-bold block truncate w-[180px]">{equippedWeapon?.name || 'Tinju Kosong'}</strong>
                      <span className="text-[9px] text-[#ffd700] block tracking-tight font-mono">Fisik: {equippedWeapon?.physicalDmg || 10} | Sihir: {equippedWeapon?.magicDmg || 0}</span>
                    </div>
                  </div>
                </div>

                {/* Level Progress Circle Widgets */}
                <div className="w-full md:w-auto flex flex-row md:flex-col gap-4 bg-[#09090b] p-4 border border-white/10 rounded-xl justify-center shadow-inner">
                  <div className="text-center">
                    <span className="text-[10px] text-white/40 block font-mono">LEVEL</span>
                    <strong className="text-2xl font-black font-sans text-white">{player.level}</strong>
                  </div>
                  <div className="w-px md:w-12 h-6 md:h-px bg-white/10" />
                  <div className="text-center">
                    <span className="text-[10px] text-white/40 block font-mono">XP PROGRESS</span>
                    <strong className="text-xs font-mono text-[#ffd700]">{player.xp} / {player.level * 100} XP</strong>
                  </div>
                </div>
              </div>

              {/* SEASONAL BANNERS / DAILY QUESTS SECTION */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Event panel */}
                <div className="col-span-12 lg:col-span-8 bg-[#121214] border border-white/10 rounded-2xl p-6 shadow-2xl relative overflow-hidden flex flex-col justify-between bento-glow-gold-hover transition-all duration-300">
                  <div className="absolute top-0 right-0 w-36 h-36 rounded-full bg-red-500/5 filter blur-[40px] opacity-35" />
                  
                  <div>
                    <div className="flex items-center gap-2.5 border-b border-white/10 pb-3 mb-4">
                      <Gift className="text-[#ffd700] w-5 h-5 animate-pulse" />
                      <h3 className="font-extrabold text-white font-sans uppercase text-sm tracking-wider">Acara Musiman: Obsidian Crucible 🌋</h3>
                      <span className="ml-auto bg-red-500/10 text-red-400 text-[10px] font-mono px-2 py-0.5 rounded border border-red-500/20 uppercase font-bold animate-pulse">AKTIF</span>
                    </div>

                    <p className="text-xs text-white/40 mb-4 max-w-xl">
                      Hadapi badai belerang gunung berapi! Selesaikan tantangan tantangan takdir harian di bawah ini untuk mengumpulkan pasokan emas abadi dan mineral obsidian langka.
                    </p>

                    {/* Quest List */}
                    <div className="space-y-2.5">
                      {[
                        { id: 'q1', text: 'Tempa Senjata Kelas Ksatria Luhur (Atasi Sweet Spot)', rewardG: 120, rewardIng: 'ore_obsidian', icon: '🔨' },
                        { id: 'q2', text: 'Kalahkan Penjaga Reruntuhan (Selesaikan Babak Pertama)', rewardG: 150, rewardIng: 'scale_dragon', icon: '🛡️' },
                        { id: 'q3', text: 'Gabung Serikat Ranks atau Dirikan klan pertama', rewardG: 200, rewardIng: 'mana_rune', icon: '⚔️' }
                      ].map((q) => {
                        const completed = player.seasonCompletedQuests.includes(q.id);

                        return (
                          <div 
                            key={q.id} 
                            className={`p-3 bg-[#09090b]/40 rounded-xl border flex items-center justify-between gap-3 text-xs transition duration-200 hover:border-white/20 ${completed ? 'border-emerald-500/20 opacity-70 bg-emerald-950/5' : 'border-white/10'}`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-base select-none">{q.icon}</span>
                              <span className="text-zinc-200 font-semibold leading-snug">{q.text}</span>
                            </div>
                            
                            <button
                              onClick={() => completeSeasonalQuest(q.id, q.rewardG, q.rewardIng)}
                              disabled={completed}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border tracking-wider font-mono uppercase shrink-0 transition-all duration-150 ${completed ? 'bg-[#09090b] border-white/5 text-emerald-500 cursor-not-allowed' : 'bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] hover:scale-103 cursor-pointer shadow-md'}`}
                            >
                              {completed ? '✓ DIKLAIM' : `KLAIM (🪙${q.rewardG})`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-5 text-[10px] font-mono text-white/30 leading-relaxed pt-3 border-t border-white/10">
                    💡 <em>Event berakhir dalam 30 Hari kunis. Selesaikan seluruh quest pilar demi mengklaim lencana mahkota Obsidian khusus di akhir musim!</em>
                  </div>
                </div>

                {/* Resource Backpack panel */}
                <div className="col-span-12 lg:col-span-4 bg-[#121214] border border-white/10 rounded-2xl p-6 shadow-2xl flex flex-col justify-between bento-glow-gold-hover transition-all duration-300">
                  <div>
                    <div className="flex items-center gap-2 border-b border-white/10 pb-3 mb-4">
                      <Gamepad2 className="text-[#ffd700] w-4 h-4" />
                      <h3 className="font-bold text-xs text-white/80 uppercase tracking-widest font-mono">Isi Ransel Mineral</h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { id: 'ore_iron', label: 'Biji Besi', emoji: '🪨', color: 'text-zinc-400 font-bold' },
                        { id: 'ore_obsidian', label: 'Obsidian', emoji: '🖤', color: 'text-neutral-300 font-bold' },
                        { id: 'scale_dragon', label: 'Sisik Naga', emoji: '🐉', color: 'text-red-400 font-bold' },
                        { id: 'mana_rune', label: 'Rune Sihir', emoji: '🧪', color: 'text-emerald-450 font-bold' }
                      ].map((item) => {
                        const qty = player.inventory.ingredients[item.id] || 0;

                        return (
                          <div key={item.id} className="bg-[#09090b] p-3 rounded-xl border border-white/10 flex items-center gap-2 select-none shadow-inner transition hover:border-white/20">
                            <span className="text-lg">{item.emoji}</span>
                            <div>
                              <span className="text-[9px] text-white/40 block font-mono leading-none">{item.label}</span>
                              <strong className={`text-xs font-mono font-extrabold ${item.color}`}>{qty} Unit</strong>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick-tips */}
                  <div className="bg-[#09090b] p-3.5 rounded-xl border border-white/10 text-[10px] font-mono text-white/40 leading-relaxed mt-4">
                    🛠️ <strong>Petunjuk Penjelajah:</strong> Material mineral berharga di atas dapat kamu panen gratis dengan menyelesaikan bab pilihan moral di tab <strong>Wilderness Campaign</strong>! Selesaikan dan raih mineral Mythic tak tertandingi.
                  </div>
                </div>
              </div>

              {/* 🔱 GUILD PAHLAWAN (Hero Recruitment & Selection Panel - 15 HERO CLASSES) */}
              <div className="bg-[#121214] border border-white/10 rounded-2xl p-6 shadow-2xl mt-6 relative overflow-hidden transition-all duration-300">
                <div className="absolute top-0 left-0 w-64 h-64 rounded-full bg-indigo-500/5 filter blur-[50px] opacity-25" />
                
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="text-indigo-400 w-5 h-5 animate-pulse" />
                      <h3 className="font-extrabold text-white text-sm font-sans uppercase tracking-wider">Muster Hall: Aula Pahlawan RPG 🔱</h3>
                    </div>
                    <p className="text-xs text-white/40 mt-1 max-w-2xl leading-relaxed">
                      Lantik pemburu terkuat sebagai petualang aktif! Kami menyediakan 15 karakter fantasi legendaris dengan bonus statistik khusus, MP maksimal, dan keahlian bertarung unik masing-masing pahlawan.
                    </p>
                  </div>
                  
                  {/* Quick current stats list */}
                  <div className="bg-[#09090b] px-4 py-2 border border-white/10 rounded-xl flex items-center gap-4 text-xs font-mono">
                    <div>
                      <span className="text-white/40 block text-[9px] uppercase leading-none">AKTIF SEKARANG:</span>
                      <span className="text-[#ffd700] font-bold">{(HERO_CLASSES.find(c => c.id === (player.selectedClassId || 'rune_knight')) || HERO_CLASSES[0]).name}</span>
                    </div>
                    <div className="w-px h-6 bg-white/15" />
                    <div>
                      <span className="text-white/40 block text-[9px] uppercase leading-none">EMAS DI SAKU:</span>
                      <strong className="text-emerald-400 font-bold block">🪙{player.gold}</strong>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 font-sans">
                  {/* LEFT: Currently Selected Hero Bio details with beautiful dynamic canvas */}
                  <div className="xl:col-span-4 bg-[#09090b]/60 border border-white/10 p-5 rounded-xl flex flex-col justify-between relative">
                    {(() => {
                      const selHero = HERO_CLASSES.find(c => c.id === (player.selectedClassId || 'rune_knight')) || HERO_CLASSES[0];
                      return (
                        <>
                          <div>
                            <div className="flex items-center gap-3 mb-4">
                              <span className="text-3xl bg-indigo-950/40 p-2 border border-indigo-500/20 rounded-xl select-none">{selHero.icon}</span>
                              <div>
                                <h4 className="font-bold text-white text-xs leading-none">{selHero.name}</h4>
                                <span className="text-[10px] text-indigo-400 font-mono tracking-wider uppercase">{selHero.title}</span>
                              </div>
                            </div>

                            <p className="text-xs text-white/50 leading-relaxed italic mb-4">
                              "{selHero.description}"
                            </p>

                            {/* Class Multipliers */}
                            <div className="space-y-2 border-t border-b border-white/10 py-3 mb-4">
                              <h5 className="text-[10px] font-mono text-white/40 uppercase tracking-widest leading-none mb-1.5">Afinitas Stats & Multiplier:</h5>
                              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                                <div className="bg-[#121214] p-2 rounded border border-white/5">
                                  <span className="text-white/30 block text-[8px]">MAX HP BASIS</span>
                                  <span className="text-rose-400 font-bold font-sans">{selHero.baseMaxHp} HP</span>
                                </div>
                                <div className="bg-[#121214] p-2 rounded border border-white/5">
                                  <span className="text-white/30 block text-[8px]">MAX MP BASIS</span>
                                  <span className="text-blue-400 font-bold font-sans">{selHero.baseMaxMp} MP</span>
                                </div>
                                <div className="bg-[#121214] p-2 rounded border border-white/5">
                                  <span className="text-white/30 block text-[8px]">FISIK DAMAGE BYS</span>
                                  <span className="text-amber-500 font-bold">x{(selHero.physicalPower).toFixed(1)}</span>
                                </div>
                                <div className="bg-[#121214] p-2 rounded border border-white/5">
                                  <span className="text-white/30 block text-[8px]">SIHIR DAMAGE BYS</span>
                                  <span className="text-purple-400 font-bold">x{(selHero.magicPower).toFixed(1)}</span>
                                </div>
                              </div>
                            </div>

                            {/* Signature Skill Box */}
                            <div className="bg-gradient-to-r from-indigo-950/20 to-purple-950/10 p-3 rounded-lg border border-indigo-500/20 text-xs">
                              <div className="flex items-center justify-between mb-1">
                                <strong className="text-white text-[11px] font-sans">⚔️ JURUS: {selHero.signatureSkill.name}</strong>
                                <span className="bg-blue-600/30 text-[9px] text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-500/20 uppercase font-black">
                                  {selHero.signatureSkill.mpCost} MP
                                </span>
                              </div>
                              <p className="text-[11px] text-zinc-300 leading-relaxed font-sans">
                                {selHero.signatureSkill.description}
                              </p>
                            </div>
                          </div>

                          {/* Interactive canvas to render current selections */}
                          <div className="mt-5 bg-[#09090b] p-3 border border-white/10 rounded-xl flex items-center justify-center relative shadow-inner overflow-hidden">
                            <div className="absolute top-2 right-2 flex items-center gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                              <span className="text-[8px] text-white/30 font-mono uppercase tracking-widest leading-none">AKTIF PATRON</span>
                            </div>
                            <canvas
                              id="hero-selector-display-screen"
                              width={128}
                              height={128}
                              className="w-24 h-24 image-render-pixel filter drop-shadow-[0_4px_12px_rgba(255,183,3,0.15)]"
                              ref={(canvas) => {
                                if (!canvas) return;
                                const ctx = canvas.getContext('2d');
                                if (ctx) {
                                  ctx.clearRect(0, 0, 128, 128);
                                  drawPixelArt(ctx, 'hero_idle', 32, 32, 4.5, Math.floor(Date.now() / 400), { palette: selHero.palette });
                                }
                              }}
                            />
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* RIGHT: Grid of All 15 classes */}
                  <div className="xl:col-span-8 flex flex-col justify-between">
                    <div className="grid grid-cols-1 md:grid-cols-2 xxl:grid-cols-3 gap-3.5 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {HERO_CLASSES.map((hc) => {
                        const isUnlocked = (player.unlockedClassIds || ['rune_knight']).includes(hc.id);
                        const isSelected = (player.selectedClassId || 'rune_knight') === hc.id;
                        
                        return (
                          <div 
                            key={hc.id} 
                            onClick={() => {
                              if (isUnlocked && !isSelected) {
                                sfx.playSelect();
                                setPlayer((prev) => ({ ...prev, selectedClassId: hc.id }));
                              }
                            }}
                            className={`p-3.5 bg-[#09090b]/40 rounded-xl border transition-all duration-200 flex flex-col justify-between overflow-hidden gap-3 cursor-pointer ${
                              isSelected 
                                ? 'border-[#ffd700] ring-1 ring-[#ffd700]/30 shadow-[0_0_15px_rgba(254,183,3,0.1)] bg-[#ffd700]/5' 
                                : isUnlocked
                                ? 'border-white/10 hover:border-white/20 hover:bg-white/[0.02]'
                                : 'border-white/5 opacity-80 cursor-default hover:border-white/10'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <span className="text-xl shrink-0 p-1.5 bg-[#121214] border border-white/5 rounded-lg select-none">
                                {hc.icon}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h5 className="font-bold text-white text-xs leading-none truncate">{hc.name}</h5>
                                  {isSelected && (
                                    <span className="bg-[#ffd700]/20 text-[#ffd700] text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-extrabold tracking-tight">AKTIF</span>
                                  )}
                                  {!isUnlocked && (
                                    <span className="bg-red-500/10 text-red-400 text-[8px] font-mono px-1.5 py-0.5 rounded border border-red-500/15 uppercase font-extrabold tracking-tight">Terkunci</span>
                                  )}
                                </div>
                                <span className="text-[10px] text-zinc-400 block mt-1 tracking-tight leading-relaxed line-clamp-2">
                                  {hc.description}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-white/5 pt-2.5 mt-1">
                              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">
                                {hc.title}
                              </span>

                              {isUnlocked ? (
                                isSelected ? (
                                  <span className="text-xs text-[#ffd700] font-bold font-sans flex items-center gap-1">
                                    ✓ Terpilih
                                  </span>
                                ) : (
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation(); // prevent card click bubble
                                      sfx.playSelect();
                                      setPlayer((prev) => ({ ...prev, selectedClassId: hc.id }));
                                    }}
                                    className="px-2.5 py-1 text-[9px] bg-indigo-900/40 hover:bg-indigo-800 border border-indigo-500/20 font-bold uppercase rounded text-indigo-300 font-mono cursor-pointer"
                                  >
                                    Pilih
                                  </button>
                                )
                              ) : (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (player.gold < hc.goldCost) {
                                      alert(`Emas tidak mencukupi! Anda butuh 🪙${hc.goldCost} untuk merekrut ${hc.name}, saat ini Anda hanya mengantongi 🪙${player.gold}.`);
                                      return;
                                    }
                                    sfx.playVictory();
                                    const unlocked = player.unlockedClassIds || ['rune_knight', 'arcane_mage', 'shadow_rogue', 'moon_priest'];
                                    setPlayer((prev) => ({
                                      ...prev,
                                      gold: prev.gold - hc.goldCost,
                                      unlockedClassIds: [...unlocked, hc.id],
                                      selectedClassId: hc.id
                                    }));
                                  }}
                                  className="px-2.5 py-1 text-[9px] bg-[#ffd700] hover:bg-[#ffe33a] border border-[#ffd700]/20 font-black uppercase rounded text-[#09090b] font-mono flex items-center gap-1 cursor-pointer transition hover:scale-105"
                                >
                                  REKRUT: 🪙{hc.goldCost}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="bg-[#09090b] p-3 rounded-lg border border-white/5 text-[10px] font-mono text-white/30 leading-snug mt-4 flex items-center gap-2">
                       💎 <strong>Tip Rekrutmen:</strong> Selesaikan quest musiman atau tantangan cerita di <strong>Wilderness Campaign</strong> untuk meraup koin emas gila-gilaan, lalu datanglah ke sini untuk mengukir guild pahlawan legendaris Anda!
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE ADVENTURE STAGE SCREEN */}
          {activeTab === 'story' && (
            <StoryScreen 
              player={player} 
              setPlayer={setPlayer} 
              onStartCampaignBattle={handleStartCampaignBattle} 
            />
          )}

          {/* ACTIVE FORGING SCREEN */}
          {activeTab === 'forge' && (
            <ForgeScreen 
              player={player} 
              setPlayer={setPlayer} 
            />
          )}

          {/* MULTIPLAYER / ARENA SCREEN */}
          {activeTab === 'arena' && (
            <MultiplayerScreen 
              player={player} 
              setPlayer={setPlayer} 
            />
          )}

          {/* CLAN GUILD MANAGEMENT SCREEN */}
          {activeTab === 'clan' && (
            <ClanScreen 
              player={player} 
              setPlayer={setPlayer} 
            />
          )}

          {/* GLOBAL LEADERBOARDS STANDINGS */}
          {activeTab === 'leaderboard' && (
            <LeaderboardScreen />
          )}

        </AnimatePresence>
      </main>

      {/* 4. TURN-BASED COMBAT OVERLAY FOR STORY WILDERNESS */}
      <AnimatePresence>
        {activeWildernessCombat && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#09090b]/95 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
            id="combat-sandbox-overlay"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[#121214] border border-white/10 rounded-2xl p-6 w-full max-w-4xl shadow-2xl flex flex-col justify-between min-h-[480px] bento-glow-gold relative overflow-hidden"
            >
              {/* Header combat indicators */}
              <div className="flex justify-between items-center bg-[#09090b] p-3 rounded-xl border border-white/10 mb-4 text-xs font-mono">
                {/* Player side */}
                <div className="text-left w-2/5">
                  <div className="flex items-center gap-1.5 font-bold text-[#ffd700]">
                    <span>⚔️ {player.username}</span>
                    <span className="text-[10px] text-white/40">(LV {player.level})</span>
                  </div>
                  {/* hp bar */}
                  <div className="w-full bg-[#121214] border border-white/10 h-3 rounded-full overflow-hidden mt-1.5 relative">
                    <div className="bg-gradient-to-r from-red-600 to-rose-500 h-full transition-all duration-300" style={{ width: `${(activeWildernessCombat.playerHp / activeWildernessCombat.playerMaxHp) * 100}%` }} />
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white leading-none">
                      {activeWildernessCombat.playerHp}/{activeWildernessCombat.playerMaxHp} HP
                    </span>
                  </div>
                  {/* mp bar */}
                  <div className="w-full bg-[#121214] border border-white/10 h-1.5 rounded-full overflow-hidden mt-1 relative">
                    <div className="bg-sky-500 h-full transition-all duration-300" style={{ width: `${(activeWildernessCombat.playerMp / activeWildernessCombat.playerMaxMp) * 100}%` }} />
                  </div>
                </div>

                <div className="text-center font-black text-[#ffd700] select-none animate-pulse text-[10px] tracking-widest uppercase">
                  ⚔️ PERTEMPURAN TAKDIR ⚔️
                </div>

                {/* Enemy side */}
                <div className="text-right w-2/5 flex flex-col items-end">
                  <div className="font-bold text-red-400 font-sans">{activeWildernessCombat.enemyTemplate.name}</div>
                  {/* hp bar */}
                  <div className="w-full bg-[#121214] border border-white/10 h-3 rounded-full overflow-hidden mt-1.5 relative">
                    <div className="bg-gradient-to-r from-red-650 to-rose-650 h-full transition-all duration-300" style={{ width: `${(activeWildernessCombat.enemyHp / activeWildernessCombat.enemyMaxHp) * 100}%` }} />
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white leading-none">
                      {activeWildernessCombat.enemyHp}/{activeWildernessCombat.enemyMaxHp} HP
                    </span>
                  </div>
                </div>
              </div>

              {/* 2D Pixels animation canvas sandbox */}
              <div className="bg-[#09090b] p-3 rounded-2xl border border-white/10 flex justify-center mb-4 relative hover:border-white/25 transition">
                <canvas 
                  id="campaign-battle-anim-canvas" 
                  width={320} 
                  height={130} 
                  className="w-full max-w-[400px] h-[130px] image-render-pixel"
                  ref={(canvas) => {
                    if (!canvas) return;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                      ctx.clearRect(0, 0, 320, 130);
                      
                      const pOffset = activeWildernessCombat.animXOffsetPlayer || 0;
                      const eOffset = activeWildernessCombat.animXOffsetEnemy || 0;
                      const flashAttacker = activeWildernessCombat.animAttacker;
                      const flashTarget = activeWildernessCombat.animFlashed;
                      const vfxColor = activeWildernessCombat.animVfxColor;

                      // Get player active class for styling
                      const pClass = HERO_CLASSES.find(c => c.id === (player.selectedClassId || 'rune_knight')) || HERO_CLASSES[0];

                      // 1. Draw Hero Left side
                      drawPixelArt(ctx, 'hero_idle', 40 + pOffset, 45, 4.2, Math.floor(Date.now() / 400), {
                        palette: pClass.palette,
                        isAttacking: flashAttacker === 'player',
                        flashColor: flashTarget === 'player' ? '#ffffff' : undefined
                      });
                      
                      // 2. Draw Enemy Right side
                      drawPixelArt(ctx, activeWildernessCombat.enemyTemplate.pixelArtType, 200 + eOffset, 40, 4, 0, { 
                        flipHorizontally: true,
                        flashColor: flashTarget === 'enemy' ? '#ff3333' : undefined
                      });

                      // 3. Draw beautiful slash & elemental spell VFX arcs
                      if (vfxColor) {
                        ctx.save();
                        ctx.shadowColor = vfxColor;
                        ctx.shadowBlur = 15;
                        ctx.fillStyle = vfxColor;
                        
                        if (flashAttacker === 'player') {
                          // Draw a beautiful circular slash effect or spark cluster over the enemy
                          ctx.beginPath();
                          ctx.arc(200 + Math.random() * 20, 60 + Math.random() * 25, 12, 0, Math.PI * 2);
                          ctx.fill();

                          ctx.strokeStyle = '#ffffff';
                          ctx.lineWidth = 3;
                          ctx.beginPath();
                          ctx.moveTo(180, 45);
                          ctx.lineTo(230, 85);
                          ctx.stroke();
                        } else if (flashAttacker === 'enemy') {
                          // Draw claw marks/boulder splashes on player
                          ctx.beginPath();
                          ctx.arc(60 + Math.random() * 20, 65 + Math.random() * 25, 10, 0, Math.PI * 2);
                          ctx.fill();

                          ctx.strokeStyle = '#ffffff';
                          ctx.lineWidth = 3;
                          ctx.beginPath();
                          ctx.moveTo(80, 45);
                          ctx.lineTo(30, 85);
                          ctx.stroke();
                        }
                        ctx.restore();
                      }
                    }
                  }}
                />

                {activeWildernessCombat.defendActive && (
                  <div className="absolute bottom-4 left-6 bg-blue-600/90 border border-blue-400 rounded-lg px-2.5 py-1 text-[9px] text-white font-extrabold uppercase animate-pulse">
                     TAMENG AKTIF
                  </div>
                )}

                <div className="absolute top-2 text-white/40 font-mono text-[9px] uppercase tracking-widest">
                  Ronde: <strong className="text-[#ffd700]">{activeWildernessCombat.turn === 'player' ? 'GILIRANMU' : 'GILIRAN MUSUH'}</strong>
                </div>
              </div>

              {/* Logs terminal box */}
              <div className="bg-[#09090b]/80 p-4 border border-white/10 rounded-xl h-[120px] overflow-y-auto font-mono text-[11px] leading-relaxed text-white/60 mb-4 space-y-1.5 shadow-inner">
                {activeWildernessCombat.logs.map((log: string, i: number) => (
                  <div 
                    key={i} 
                    className={`p-1.5 border-l-2 rounded-r bg-white/2 ${log.includes('Kamu menyerang') || log.includes('Kemenangan') ? 'border-emerald-500 text-emerald-300 bg-emerald-500/5' : log.includes('dikalahkan') || log.includes('menyambar') ? 'border-red-500 text-red-300 bg-red-500/5' : 'border-[#ffd700] text-zinc-205'}`}
                  >
                    {log}
                  </div>
                ))}
              </div>

              {/* Action buttons list */}
              <div className="border-t border-white/10 pt-4">
                {activeWildernessCombat.turn === 'player' ? (
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => handleCampaignCombatAction('attack')}
                      id="campaign-btn-attack"
                      className="p-3 bg-[#16161a] hover:bg-[#1f1f24] text-white border border-white/10 hover:border-white/20 rounded-xl text-xs font-bold tracking-wider uppercase cursor-pointer text-center transition"
                    >
                      🗣️ Tebasan Fisik
                    </button>
                    <button
                      onClick={() => handleCampaignCombatAction('skill')}
                      id="campaign-btn-skill"
                      disabled={activeWildernessCombat.playerMp < 15}
                      className={`p-3 rounded-xl text-xs font-bold tracking-wider uppercase text-center border transition ${activeWildernessCombat.playerMp >= 15 ? 'bg-[#16161a] hover:bg-[#1f1f24] border-white/10 text-sky-400 hover:text-sky-300 cursor-pointer' : 'bg-[#09090b] text-white/20 border-white/5 cursor-not-allowed'}`}
                    >
                      💫 Jurus Senjata (15MP)
                    </button>
                    <button
                      onClick={() => handleCampaignCombatAction('spell')}
                      id="campaign-btn-spell"
                      disabled={activeWildernessCombat.playerMp < 20}
                      className={`p-3 rounded-xl text-xs font-bold tracking-wider uppercase text-center border transition ${activeWildernessCombat.playerMp >= 20 ? 'bg-[#16161a] hover:bg-[#1f1f24] border-white/10 text-purple-400 hover:text-purple-300 cursor-pointer' : 'bg-[#09090b] text-white/20 border-white/5 cursor-not-allowed'}`}
                    >
                      🔥 Rune Sihir (20MP)
                    </button>
                    <button
                      onClick={() => handleCampaignCombatAction('defend')}
                      id="campaign-btn-defend"
                      className="p-3 bg-[#16161a] hover:bg-[#1f1f24] text-emerald-400 hover:text-emerald-300 border border-white/10 hover:border-white/20 rounded-xl text-xs font-bold tracking-wider uppercase cursor-pointer text-center transition"
                    >
                      🛡️ Tameng Baja
                    </button>
                  </div>
                ) : activeWildernessCombat.turn === 'victory' || activeWildernessCombat.turn === 'defeat' ? (
                  <button
                    onClick={closeCampaignCombat}
                    id="campaign-btn-conclude"
                    className="w-full py-3.5 bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] font-black uppercase rounded-xl text-xs tracking-widest text-center transition-all duration-200 hover:shadow-[0_0_15px_rgba(255,215,0,0.2)] cursor-pointer"
                  >
                    {activeWildernessCombat.turn === 'victory' ? 'KLAIM LOOT HADIAH & SELESAIKAN BAB' : 'KEMBALI KE TAVERNA PEMULIHAN'}
                  </button>
                ) : (
                  <div className="text-center py-3 font-mono text-xs text-red-400 animate-pulse uppercase tracking-wider select-none">
                    ⚠️ Monster sedang menyusun taktik serangan maut... Bersiaplah menerima hempasan!
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 5. FOOT PANEL GENERAL DISCLAIMERS */}
      <footer className="bg-[#121214] border-t border-white/10 py-5 text-center text-[10px] font-mono text-white/30 z-10 relative">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between gap-1.5">
          <span>🛡️ RUNEFORGE RETRO RPG ENGINE V1.3 • BENTO GRAPHICS EDITION</span>
          <span>© 2026 REVELATION GAMES • MULTIPLAYER SYNCED IN LOCALPORT</span>
        </div>
      </footer>
    </div>
  );
}
