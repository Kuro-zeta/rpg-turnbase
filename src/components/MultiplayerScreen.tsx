import { useState, useEffect, useRef } from 'react';
import { PlayerProfile, Weapon } from '../types';
import { drawPixelArt } from '../pixelArt';
import { HERO_CLASSES } from '../data';
import { sfx } from '../audio';
import { Swords, LogIn, Send, Users, Shield, Zap, Sparkles, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MultiplayerScreenProps {
  player: PlayerProfile;
  setPlayer: (p: PlayerProfile) => void;
}

export default function MultiplayerScreen({ player, setPlayer }: MultiplayerScreenProps) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [gameState, setGameState] = useState<'lobby' | 'queuing' | 'battle' | 'ended'>('lobby');
  
  // Battle state indicators
  const [battleId, setBattleId] = useState<string>('');
  const [playerSide, setPlayerSide] = useState<'A' | 'B'>('A');
  const [opponentProfile, setOpponentProfile] = useState<any>(null);
  
  const [playerHp, setPlayerHp] = useState<number>(100);
  const [playerMaxHp, setPlayerMaxHp] = useState<number>(100);
  const [playerMp, setPlayerMp] = useState<number>(50);
  const [playerMaxMp, setPlayerMaxMp] = useState<number>(50);
  const [playerDefendActive, setPlayerDefendActive] = useState<boolean>(false);

  const [opponentHp, setOpponentHp] = useState<number>(100);
  const [opponentMaxHp, setOpponentMaxHp] = useState<number>(100);
  const [opponentMp, setOpponentMp] = useState<number>(50);
  const [opponentMaxMp, setOpponentMaxMp] = useState<number>(50);
  const [opponentDefendActive, setOpponentDefendActive] = useState<boolean>(false);

  const [turn, setTurn] = useState<'A' | 'B'>('A');
  const [turnTimer, setTurnTimer] = useState<number>(20);
  const [battleLogs, setBattleLogs] = useState<string[]>(['Menunggu pertarungan dimulai...']);
  
  const [queueLog, setQueueLog] = useState<string>('');
  const [showEmotes, setShowEmotes] = useState<boolean>(false);
  const [activeEmote, setActiveEmote] = useState<{ side: 'A' | 'B' | null, text: string | null }>({ side: null, text: null });
  
  const [battleRewards, setBattleRewards] = useState<any>(null);
  const [matchingMode, setMatchingMode] = useState<'Online' | 'AI'>('Online');

  const logsEndRef = useRef<HTMLDivElement>(null);

  // Sync profile first on render
  useEffect(() => {
    fetch('/api/profile/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(player)
    }).catch(err => console.log('Sync profile failed', err));
  }, [player]);

  // Handle active log auto-scroll
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [battleLogs]);

  const connectToSocketAndJoinQueue = () => {
    sfx.playSelect();
    setGameState('queuing');
    setMatchingMode('Online');
    setQueueLog('Menghubungkan koneksi ke pelacak multi-gatra...');

    // Establishes correct ws/wss url based on iframe protocol
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socketUrl = `${protocol}//${window.location.host}`;
    
    const ws = new WebSocket(socketUrl);

    ws.onopen = () => {
      setQueueLog('Terhubung! Mencari musuh di dalam portal arena...');
      // Join general matchmaking arena
      ws.send(JSON.stringify({
        type: 'arena_join',
        payload: { playerProfile: player }
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'QUEUE_WAITING') {
        setQueueLog(data.payload.log);

        // Simulated AI matching backup if no other tab connects in 4 seconds!
        setTimeout(() => {
          setGameState((current) => {
            if (current === 'queuing') {
              ws.close(); // close websocket connection, switch to offline AI battle simulation
              startAIBattleSimulation();
              return 'battle';
            }
            return current;
          });
        }, 4000);
      }

      if (data.type === 'BATTLE_FOUND') {
        const { battleId, side, opponentProfile, playerHp, opponentHp, playerMp, opponentMp, turn } = data.payload;
        sfx.startMusic('battle');
        setBattleId(battleId);
        setPlayerSide(side);
        setOpponentProfile(opponentProfile);
        
        setPlayerHp(playerHp);
        setPlayerMaxHp(playerHp);
        setPlayerMp(playerMp);
        setPlayerMaxMp(playerMp);

        setOpponentHp(opponentHp);
        setOpponentMaxHp(opponentHp);
        setOpponentMp(opponentMp);
        setOpponentMaxMp(opponentMp);
        
        setTurn(turn);
        setBattleLogs([`⚔️ Pertarungan Daring Dimulai! Anda berhadapan dengan ${opponentProfile.username}!`]);
        setGameState('battle');
      }

      if (data.type === 'BATTLE_TIMER') {
        setTurnTimer(data.payload.timer);
      }

      if (data.type === 'BATTLE_EMOTE') {
        const { sender, emote } = data.payload;
        setActiveEmote({ side: sender, text: emote });
        sfx.playSpell();
        setTimeout(() => setActiveEmote({ side: null, text: null }), 2000);
      }

      if (data.type === 'BATTLE_TURN_EXPIRED') {
        const { turn: nextTurn, log } = data.payload;
        setTurn(nextTurn);
        setBattleLogs((prev) => [...prev, log]);
      }

      if (data.type === 'BATTLE_UPDATE') {
        const { playerA, playerB, turn: nextTurn, log } = data.payload;
        sfx.playHit();
        setTurn(nextTurn);
        setBattleLogs((prev) => [...prev, log]);

        if (playerSide === 'A') {
          setPlayerHp(playerA.hp);
          setPlayerMp(playerA.mp);
          setPlayerDefendActive(playerA.defendActive);
          setOpponentHp(playerB.hp);
          setOpponentMp(playerB.mp);
          setOpponentDefendActive(playerB.defendActive);
        } else {
          setPlayerHp(playerB.hp);
          setPlayerMp(playerB.mp);
          setPlayerDefendActive(playerB.defendActive);
          setOpponentHp(playerA.hp);
          setOpponentMp(playerA.mp);
          setOpponentDefendActive(playerA.defendActive);
        }
      }

      if (data.type === 'BATTLE_OVER') {
        const { winner, log, rewards } = data.payload;
        setBattleLogs((prev) => [...prev, log]);
        setBattleRewards(rewards);
        setGameState('ended');
        sfx.stopMusic();

        // Save real player rewards
        if (winner === playerSide) {
          sfx.playVictory();
          const updated = { ...player };
          updated.gold += rewards.gold;
          updated.xp += rewards.xp;
          updated.rankPoints += rewards.rankPointsGained;
          if (updated.xp >= updated.level * 100) {
            updated.xp -= updated.level * 100;
            updated.level++;
          }
          setPlayer(updated);
        } else {
          sfx.playDefeat();
          const updated = { ...player };
          updated.rankPoints = Math.max(500, updated.rankPoints - 10);
          setPlayer(updated);
        }
      }

      if (data.type === 'BATTLE_OVERPACKET_DISCONNECT') {
        const { log, rewards } = data.payload;
        setBattleLogs((prev) => [...prev, log]);
        setBattleRewards(rewards);
        setGameState('ended');
        sfx.stopMusic();
        sfx.playVictory();

        const updated = { ...player };
        updated.gold += rewards.gold;
        updated.xp += rewards.xp;
        updated.rankPoints += rewards.rankPointsGained;
        setPlayer(updated);
      }
    };

    ws.onclose = () => {
      console.log('WS Connection closed');
    };

    setSocket(ws);
  };

  const startAIBattleSimulation = () => {
    sfx.startMusic('battle');
    setMatchingMode('AI');
    setBattleId('ai_battle');
    setPlayerSide('A');

    const aiWeapon: Weapon = {
      id: 'ai_wpn',
      name: 'Tongkat Bayi Kegelapan',
      type: 'Celestial Staff',
      rarity: 'Epic',
      physicalDmg: 12,
      magicDmg: 25,
      critRate: 0.15,
      lifesteal: 0.05,
      skillName: 'Hempasan Kabut',
      skillDescription: '',
      flavorText: ''
    };

    const aiOpponent = {
      username: 'Rune Phantom AI',
      level: player.level,
      equippedWeapon: aiWeapon,
      moralAlignment: 'Void'
    };

    setOpponentProfile(aiOpponent);
    
    setPlayerHp(100 + player.level * 10);
    setPlayerMaxHp(100 + player.level * 10);
    setPlayerMp(50 + player.level * 5);
    setPlayerMaxMp(50 + player.level * 5);

    setOpponentHp(90 + player.level * 10);
    setOpponentMaxHp(90 + player.level * 10);
    setOpponentMp(40 + player.level * 5);
    setOpponentMaxMp(40 + player.level * 5);

    setTurn('A');
    setBattleLogs([`👾 Pertarungan Latihan VS Rune Phantom AI Dimulai! Uji senjata tajammu!`]);
  };

  // Perform client action
  const castBattleAction = (actionName: 'attack' | 'skill' | 'spell' | 'defend') => {
    if (turn !== playerSide) return;
    sfx.playSelect();

    if (actionName === 'skill' && playerMp < 15) {
      alert("Defisit Mana! Kumpulkan energi terlebih dahulu!");
      return;
    }
    if (actionName === 'spell' && playerMp < 20) {
      alert("Defisit Mana! Kumpulkan energi terlebih dahulu!");
      return;
    }

    // A. Real WebSocket Action
    if (matchingMode === 'Online' && socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'arena_action',
        payload: {
          battleId,
          side: playerSide,
          action: actionName
        }
      }));
      return;
    }

    // B. AI Simulation Action
    executeAIBattleTurn(actionName);
  };

  const executeAIBattleTurn = (playerAction: 'attack' | 'skill' | 'spell' | 'defend') => {
    sfx.playHit();
    let logText = '';
    let dmg = 0;
    let playerDef = playerDefendActive;

    // Clear defender state is safe
    setPlayerDefendActive(false);

    if (playerAction === 'attack') {
      const base = player.inventory.weapons.find(w => w.id === player.equippedWeaponId)?.physicalDmg || 20;
      dmg = Math.floor(base * (1 + Math.random() * 0.2));
      if (opponentDefendActive) {
        dmg = Math.floor(dmg * 0.4);
        logText = `Anda menyerang! Menghasilkan ${dmg} DMG setelah diserap perisai musuh.`;
      } else {
        logText = `Anda menyerang! Pedang tajam memotong baju baja musuh menghasilkan ${dmg} DMG!`;
      }
      setOpponentHp(prev => Math.max(0, prev - dmg));
    } else if (playerAction === 'skill') {
      const base = player.inventory.weapons.find(w => w.id === player.equippedWeaponId)?.physicalDmg || 20;
      dmg = Math.floor(base * 1.5);
      setPlayerMp(prev => Math.max(0, prev - 15));
      if (opponentDefendActive) {
        dmg = Math.floor(dmg * 0.4);
      }
      logText = `Anda melepaskan jurus andalan senjata! Menghantam tubuh Rune Phantom sebesar ${dmg} DMG!`;
      setOpponentHp(prev => Math.max(0, prev - dmg));
    } else if (playerAction === 'spell') {
      const base = player.inventory.weapons.find(w => w.id === player.equippedWeaponId)?.magicDmg || 15;
      dmg = Math.floor(base * 1.7);
      setPlayerMp(prev => Math.max(0, prev - 20));
      logText = `Anda mengukir rune magis murni di udara! Ledakan nebula membakar musuh menghasilkan ${dmg} DMG!`;
      setOpponentHp(prev => Math.max(0, prev - dmg));
    } else if (playerAction === 'defend') {
      setPlayerDefendActive(true);
      logText = `Anda memantapkan perisai dan melipatgandakan pertahanan!`;
    }

    setBattleLogs((prev) => [...prev, logText]);
    setOpponentDefendActive(false);

    // Check if AI Ko'ed
    const finalOppHp = opponentHp - (playerAction === 'defend' ? 0 : dmg);
    if (finalOppHp <= 0) {
      setTimeout(() => {
        handleAIBattleOver(true);
      }, 500);
      return;
    }

    // Switch turn to AI
    setTurn('B');
    setTurnTimer(20);

    // AI thinking delay (1 sec)
    setTimeout(() => {
      let aiLog = '';
      let aiDmg = 0;
      const aiActionType = Math.random() > 0.6 ? 'skill' : 'attack';

      if (aiActionType === 'skill') {
        aiDmg = Math.floor(18 * 1.4);
        if (playerDef) {
          aiDmg = Math.floor(aiDmg * 0.4);
          aiLog = `Rune Phantom melepaskan ledakan kabut! Tertahan oleh kuda-kuda kokohmu, menghasilkan ${aiDmg} DMG.`;
        } else {
          aiLog = `Rune Phantom meluncurkan hempasan sihir pekat dari tongkatnya! Mengenai tubuhmu sebesar ${aiDmg} DMG!`;
        }
        setPlayerHp(prev => Math.max(0, prev - aiDmg));
      } else {
        aiDmg = 12;
        if (playerDef) {
          aiDmg = Math.floor(aiDmg * 0.4);
          aiLog = `Rune Phantom menyapu kakimu! Berkat perisai, hanya menghasilkan ${aiDmg} DMG.`;
        } else {
          aiLog = `Rune Phantom memukul mundul pelindung jiwamu! Menghasilkan ${aiDmg} DMG.`;
        }
        setPlayerHp(prev => Math.max(0, prev - aiDmg));
      }

      setBattleLogs((prev) => [...prev, aiLog]);

      const finalPlHp = playerHp - aiDmg;
      if (finalPlHp <= 0) {
        handleAIBattleOver(false);
      } else {
        setTurn('A');
      }
    }, 1200);
  };

  const handleAIBattleOver = (playerWon: boolean) => {
    sfx.stopMusic();
    const rewards = {
      gold: playerWon ? 45 : 10,
      xp: playerWon ? 60 : 15,
      rankPointsGained: playerWon ? 12 : -5
    };

    setBattleRewards(rewards);
    setGameState('ended');

    const updated = { ...player };
    updated.gold += rewards.gold;
    updated.xp += rewards.xp;
    updated.rankPoints = Math.max(500, updated.rankPoints + rewards.rankPointsGained);
    
    if (updated.xp >= updated.level * 100) {
      updated.xp -= updated.level * 100;
      updated.level++;
    }

    setPlayer(updated);

    if (playerWon) {
      sfx.playVictory();
      setBattleLogs((prev) => [...prev, `🎉 VICTORY! Rune Phantom hancur berkeping-keping menjadi abu spiritual!`]);
    } else {
      sfx.playDefeat();
      setBattleLogs((prev) => [...prev, `💀 DEFEAT! Tubuh fana Anda roboh oleh badai kegelapan Rune Phantom!`]);
    }
  };

  const sendEmote = (emoteText: string) => {
    sfx.playSelect();
    setShowEmotes(false);
    if (matchingMode === 'Online' && socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'arena_action',
        payload: {
          battleId,
          side: playerSide,
          emote: emoteText
        }
      }));
    } else {
      // Local simulated emote
      setActiveEmote({ side: 'A', text: emoteText });
      setTimeout(() => setActiveEmote({ side: null, text: null }), 2000);
      
      // AI sometimes replies!
      setTimeout(() => {
        const aiReplies = ['🔥 Menantang!', '💀 Bersiaplah Kalah!', '👍 Menarik!', '🥶 Hebat!'];
        const randomReply = aiReplies[Math.floor(Math.random() * aiReplies.length)];
        setActiveEmote({ side: 'B', text: randomReply });
        setTimeout(() => setActiveEmote({ side: null, text: null }), 2000);
      }, 1500);
    }
  };

  const handleReturnToLobby = () => {
    sfx.playSelect();
    sfx.stopMusic();
    if (socket) {
      socket.close();
    }
    setGameState('lobby');
    setBattleLogs([]);
    setNewlyLoggedEmote('');
  };

  const [newlyLoggedEmote, setNewlyLoggedEmote] = useState<string>('');

  // 2D Pixel Sprite Canvas animation during turn battles
  useEffect(() => {
    if (gameState !== 'battle') return;
    const canvas = document.getElementById('battle-arena-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Animate character stances
    const tick = Math.floor(Date.now() / 400);

    // Draw Player sprite on Left
    const pClassId = player.selectedClassId || 'rune_knight';
    const pClass = HERO_CLASSES.find(c => c.id === pClassId) || HERO_CLASSES[0];
    drawPixelArt(ctx, 'hero_idle', 40, 50, 4.5, tick, { palette: pClass.palette });
    
    // Draw Enemy sprite on Right
    const enemyType = opponentProfile?.equippedWeapon?.type || 'goblin';
    let spriteName = 'enemy_goblin';
    if (opponentProfile?.username.includes('AI')) {
      spriteName = 'enemy_knight';
    } else if (opponentProfile?.equippedWeapon?.type === 'Celestial Staff') {
      spriteName = 'enemy_golem';
    } else if (opponentProfile?.equippedWeapon?.type === 'Spellblade') {
      spriteName = 'enemy_knight';
    }
    drawPixelArt(ctx, spriteName, 210, 50, 4.5, tick, { flipHorizontally: true });

  }, [gameState, playerHp, opponentHp, opponentProfile]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="view-multiplayer-section">
      
      {/* Dynamic Main Arena Section */}
      <div className="col-span-12 lg:col-span-8 flex flex-col bg-[#121214] border border-[#ffd700]/30 rounded-2xl p-5 shadow-2xl relative min-h-[520px] justify-between overflow-hidden bento-glow-gold">
        
        {/* LOBBY WELCOME SCREEN */}
        {gameState === 'lobby' ? (
          <div className="flex flex-col items-center justify-center text-center my-auto py-12 px-4 shadow-inner">
            <Swords className="w-16 h-16 text-[#ffd700] animate-pulse mb-4" />
            <h2 className="text-2xl font-black text-white font-sans tracking-tight uppercase italic">Arena Duel RuneTakdir</h2>
            <p className="text-white/60 text-sm max-w-md mt-2 font-mono leading-relaxed">
              Uji ketangguhan persenjataan kuno rintisanmu dalam pertempuran takdir real-time daring turn-based melawan ksatria dewa dari seluruh klan klan besar!
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-4 w-full justify-center max-w-sm">
              <button
                onClick={connectToSocketAndJoinQueue}
                id="btn-multiplayer-match"
                className="flex-1 py-4 px-6 rounded-xl bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] font-black tracking-widest text-xs uppercase cursor-pointer transition shadow-xl border border-white/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
              >
                ⚔️ CARI LAWAN MULTIPLAYER ⚔️
              </button>
            </div>
            
            <div className="mt-6 flex items-center gap-2 text-[10px] font-mono text-white/40 uppercase tracking-widest">
              <Users className="w-4 h-4 text-[#ffd700]" />
              <span>Multiplayer Server Port: 3000 Active</span>
            </div>
          </div>
        ) : gameState === 'queuing' ? (
          /* QUEUE WAITING SCREEN */
          <div className="flex flex-col items-center justify-center text-center my-auto py-16 px-4">
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-full border-4 border-white/5 border-t-[#ffd700] animate-spin" />
              <Swords className="w-6 h-6 text-[#ffd700] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
            </div>
            <h3 className="text-lg font-bold text-white uppercase font-sans tracking-tight">Menghubungkan Portal Takdir...</h3>
            <p className="text-xs text-[#ffd700] italic font-mono mt-3 animate-pulse bg-[#09090b] px-4 py-3 rounded-xl border border-white/10 w-full max-w-sm">
              {queueLog}
            </p>

            <button
              onClick={handleReturnToLobby}
              id="btn-cancel-queue"
              className="mt-8 px-5 py-2.5 bg-[#09090b] hover:bg-[#121214] text-white/50 hover:text-white text-xs font-mono rounded-xl border border-white/10 transition tracking-wider uppercase cursor-pointer"
            >
              Batalkan Pencarian
            </button>
          </div>
        ) : (
          /* ACTIVE BATTLE ARENA MODE */
          <div className="flex flex-col flex-grow justify-between h-full">
            {/* HUD Header Scores */}
            <div className="flex justify-between items-center bg-[#09090b] p-3.5 rounded-xl border border-white/10 mb-4 shadow-xl">
              {/* Me Stats */}
              <div className="flex flex-col text-left w-2/5">
                <div className="flex items-center gap-1.5 mb-1.5 text-xs font-mono">
                  <span className="font-black text-[#ffd700] truncate max-w-[100px]">{player.username}</span>
                  <span className="text-[10px] text-white/40">(LV {player.level})</span>
                </div>
                {/* Healthbar */}
                <div className="w-full bg-[#121214] border border-white/10 rounded-lg h-3 overflow-hidden mb-1 relative">
                  <div className="bg-red-500 h-full transition-all duration-300" style={{ width: `${(playerHp / playerMaxHp) * 100}%` }} />
                  <span className="absolute inset-0 flex items-center justify-center text-[8px] font-mono font-bold text-white tracking-widest uppercase">
                    {playerHp}/{playerMaxHp} HP
                  </span>
                </div>
                {/* Manabar */}
                <div className="w-full bg-[#121214] border border-white/10 rounded-sm h-1.5 overflow-hidden relative">
                  <div className="bg-sky-500 h-full transition-all duration-300" style={{ width: `${(playerMp / playerMaxMp) * 100}%` }} />
                </div>
              </div>

              {/* Central Time Indicator & Type Badge */}
              <div className="flex flex-col items-center">
                <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-mono font-bold uppercase tracking-wider ${matchingMode === 'Online' ? 'bg-[#ffd700]/10 text-[#ffd700] border border-[#ffd700]/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse'}`}>
                  {matchingMode} DUEL
                </span>
                
                {/* Timer Countdown circle */}
                <span className="text-xl font-black font-mono text-[#ffd700] mt-1.5 animate-pulse">
                  ⏱️ {turnTimer}s
                </span>
                <span className="text-[9px] font-bold text-white/30 tracking-widest uppercase font-mono mt-0.5">TURN TIMER</span>
              </div>

              {/* Opponent Stats */}
              <div className="flex flex-col text-right w-2/5">
                <div className="flex items-center justify-end gap-1.5 mb-1.5 text-xs font-mono">
                  <span className="text-[10px] text-white/40">(LV {opponentProfile?.level || 1})</span>
                  <span className="font-black text-rose-400 truncate max-w-[100px]">{opponentProfile?.username || 'Pihak Musuh'}</span>
                </div>
                {/* Healthbar */}
                <div className="w-full bg-[#121214] border border-white/10 rounded-lg h-3 overflow-hidden mb-1 relative">
                  <div className="bg-red-500 h-full transition-all duration-300" style={{ width: `${(opponentHp / opponentMaxHp) * 100}%` }} />
                  <span className="absolute inset-0 flex items-center justify-center text-[8px] font-mono font-bold text-white tracking-widest uppercase">
                    {opponentHp}/{opponentMaxHp} HP
                  </span>
                </div>
                {/* Manabar */}
                <div className="w-full bg-[#121214] border border-white/10 rounded-sm h-1.5 overflow-hidden relative">
                  <div className="bg-sky-500 h-full transition-all duration-300" style={{ width: `${(opponentMp / opponentMaxMp) * 100}%` }} />
                </div>
              </div>
            </div>

            {/* 2D Canvas battle visual background stage */}
            <div className="bg-[#09090b] p-3 rounded-xl border border-white/10 relative flex justify-center mb-4">
              
              {/* Battle Arena elements rendering */}
              <canvas id="battle-arena-canvas" width={320} height={140} className="w-full max-w-[440px] h-[140px] image-render-pixel" />

              {/* Visual effects / Emote Chat bubbles */}
              <AnimatePresence>
                {activeEmote.text && activeEmote.side && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className={`absolute bottom-24 p-2 rounded-xl bg-white border border-[#09090b] shadow-md text-slate-950 font-sans font-bold text-xs select-none ${activeEmote.side === 'A' ? 'left-24' : 'right-24'}`}
                  >
                    💬 {activeEmote.text}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Indikas giliran */}
              <div className="absolute top-2 max-w-sm bg-[#121214] bg-opacity-90 px-3 py-1 text-[9px] uppercase tracking-widest font-mono border border-white/10 rounded-full select-none text-white/50">
                STATUS: <strong className={turn === playerSide ? 'text-[#ffd700]' : 'text-rose-400'}>{turn === playerSide ? 'GILIRANMU' : 'GILIRAN MUSUH'}</strong>
              </div>

              {/* Passive Defend active badge indicators */}
              {playerDefendActive && (
                <div className="absolute bottom-4 left-6 flex items-center gap-1.5 px-2.5 py-1 bg-blue-600 border border-blue-400 rounded-lg text-[9px] font-bold text-white uppercase animate-pulse shadow-lg font-mono">
                  <Shield className="w-2.5 h-2.5" /> Def Shield
                </div>
              )}
              {opponentDefendActive && (
                <div className="absolute bottom-4 right-6 flex items-center gap-1.5 px-2.5 py-1 bg-blue-600 border border-blue-400 rounded-lg text-[9px] font-bold text-white uppercase animate-pulse shadow-lg font-mono">
                  <Shield className="w-2.5 h-2.5" /> Def Shield
                </div>
              )}
            </div>

            {/* Battle interactive controls */}
            {gameState === 'battle' ? (
              <div className="space-y-4">
                {/* Actions row */}
                <div className="grid grid-cols-4 gap-2.5">
                  <button
                    onClick={() => castBattleAction('attack')}
                    disabled={turn !== playerSide}
                    className={`p-3.5 rounded-xl border font-bold text-xs tracking-wider font-sans transition flex flex-col items-center justify-center gap-1 ${turn === playerSide ? 'bg-[#121214] hover:bg-[#16161a] hover:border-[#ffd700] text-[#ffd700] border-white/10 cursor-pointer shadow-lg' : 'bg-[#09090b] text-white/10 border-white/5 cursor-not-allowed'}`}
                  >
                    <span>🗡️</span>
                    <span className="font-black text-[10px]">ATTACK</span>
                  </button>
                  <button
                    onClick={() => castBattleAction('skill')}
                    disabled={turn !== playerSide || playerMp < 15}
                    className={`p-3.5 rounded-xl border font-bold text-xs tracking-wider font-sans transition flex flex-col items-center justify-center gap-1 ${turn === playerSide && playerMp >= 15 ? 'bg-[#121214] hover:bg-[#16161a] hover:border-[#ffd700] text-sky-400 border-white/10 cursor-pointer shadow-lg' : 'bg-[#09090b] text-white/10 border-white/5 cursor-not-allowed'}`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span className="font-black text-[10px]">SKILL (15MP)</span>
                  </button>
                  <button
                    onClick={() => castBattleAction('spell')}
                    disabled={turn !== playerSide || playerMp < 20}
                    className={`p-3.5 rounded-xl border font-bold text-xs tracking-wider font-sans transition flex flex-col items-center justify-center gap-1 ${turn === playerSide && playerMp >= 20 ? 'bg-[#121214] hover:bg-[#16161a] hover:border-purple-400 text-purple-400 border-white/10 cursor-pointer shadow-lg' : 'bg-[#09090b] text-white/10 border-white/5 cursor-not-allowed'}`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="font-black text-[10px]">SPELL (20MP)</span>
                  </button>
                  <button
                    onClick={() => castBattleAction('defend')}
                    disabled={turn !== playerSide}
                    className={`p-3.5 rounded-xl border font-bold text-xs tracking-wider font-sans transition flex flex-col items-center justify-center gap-1 ${turn === playerSide ? 'bg-[#121214] hover:bg-[#16161a] hover:border-emerald-400 text-emerald-400 border-white/10 cursor-pointer shadow-lg' : 'bg-[#09090b] text-white/10 border-white/5 cursor-not-allowed'}`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span className="font-black text-[10px]">DEFEND</span>
                  </button>
                </div>

                {/* Emote triggers */}
                <div className="relative">
                  <button
                    onClick={() => setShowEmotes(!showEmotes)}
                    className="px-3.5 py-2.5 bg-[#09090b] hover:bg-[#121214] text-white/60 hover:text-white border border-white/10 rounded-xl text-[10px] font-mono tracking-widest transition flex items-center gap-2 uppercase cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3 text-[#ffd700]" /> KIRIM REAKSI EMOTE
                  </button>

                  <AnimatePresence>
                    {showEmotes && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="absolute bottom-12 left-0 bg-[#09090b] border border-white/10 rounded-xl p-2.5 flex gap-2 shadow-2xl z-30"
                      >
                        {['👍 Luhur!', '🔥 Bersiap!', '🥶 Menggigil!', '💀 Tamat!'].map((emo) => (
                          <button
                            key={emo}
                            onClick={() => sendEmote(emo)}
                            className="px-3 py-1.5 bg-[#121214] hover:bg-[#16161a] rounded-lg border border-white/10 text-xs text-white/75 hover:text-white cursor-pointer hover:border-[#ffd700]"
                          >
                            {emo}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              /* CONCLUDED BATTLE ENDSCREEN PANES */
              <div className="bg-[#09090b] rounded-2xl p-6 border border-white/10 text-center flex flex-col items-center justify-center">
                <Sparkles className="w-10 h-10 text-[#ffd700] mb-2 animate-pulse" />
                <h3 className="text-base font-bold text-white uppercase tracking-tight">Pertarungan Telah Selesai!</h3>
                {battleRewards && (
                  <div className="flex justify-center gap-4 mt-4 bg-[#121214] p-4 rounded-xl border border-white/5 w-full max-w-sm">
                    <div className="flex flex-col text-center">
                      <span className="text-[10px] text-white/40 block font-mono">EMAS</span>
                      <strong className="text-[#ffd700] font-mono text-sm">🪙 +{battleRewards.gold}</strong>
                    </div>
                    <div className="w-px h-8 bg-white/5" />
                    <div className="flex flex-col text-center">
                      <span className="text-[10px] text-white/40 block font-mono">PENGALAMAN</span>
                      <strong className="text-sky-400 font-mono text-sm">💎 +{battleRewards.xp} XP</strong>
                    </div>
                    <div className="w-px h-8 bg-white/5" />
                    <div className="flex flex-col text-center">
                      <span className="text-[10px] text-white/40 block font-mono">DEKAT RP CLAN</span>
                      <strong className="text-emerald-400 font-mono text-sm">🏆 +{battleRewards.rankPointsGained} RP</strong>
                    </div>
                  </div>
                )}
                
                <button
                  onClick={handleReturnToLobby}
                  id="btn-confirm-return"
                  className="mt-6 px-6 py-3.5 bg-[#ffd700] hover:bg-[#f0c800] text-[#09090b] font-black uppercase tracking-widest rounded-xl text-xs transition hover:scale-102 active:scale-98 cursor-pointer shadow-lg"
                >
                  KEMBALI KE LOBBY TAVERNA
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Terminal Battle logs Sidecard */}
      <div className="col-span-12 lg:col-span-4 bg-[#121214] border border-white/10 rounded-2xl p-5 shadow-2xl flex flex-col justify-between max-h-[520px]">
        <div>
          <div className="flex items-center gap-2 border-b border-white/10 pb-4 mb-4">
            <Swords className="text-rose-500 w-4 h-4 animate-spin" />
            <h3 className="font-bold text-xs text-white uppercase tracking-widest font-mono">Buku Log Pertempuran</h3>
          </div>

          <div className="bg-[#09090b] rounded-xl p-3 border border-white/10 h-[380px] overflow-y-auto font-mono text-[10px] leading-relaxed text-white/60 space-y-2 pb-5 scrollbar-thin">
            {battleLogs.map((log, idx) => (
              <div 
                key={idx} 
                className={`p-2 border-l-2 rounded-r bg-[#121214] ${log.includes('KO') || log.includes('DEFEAT') ? 'border-red-500 text-red-400 bg-red-950/5' : log.includes('Anda menyerang') || log.includes('VICTORY') ? 'border-emerald-500 text-emerald-400 bg-emerald-950/5' : 'border-[#ffd700] text-white/80'}`}
              >
                {log}
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>

        <div className="text-[10px] font-mono text-white/30 mt-2 text-center tracking-widest leading-tight uppercase select-none">
          🛡️ RITUAL TERPELIHARA • SERVER MEMORY • LATEST 2026
        </div>
      </div>
    </div>
  );
}
