import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

const app = express();
const server = http.createServer(app);
const PORT = 3000;

app.use(express.json());

// In-Memory Database for Leaderboard, Clans, and Live Arena Matchmaking
interface DBPlayer {
  id: string;
  username: string;
  level: number;
  rankPoints: number;
  clanName: string | null;
  moralAlignment: 'Light' | 'Void' | 'Neutral';
  victories: number;
  totalBattles: number;
}

interface DBClan {
  name: string;
  tag: string;
  description: string;
  leader: string;
  membersCount: number;
  totalRankPoints: number;
  xp: number;
  level: number;
}

const players: Record<string, DBPlayer> = {
  'p_1': { id: 'p_1', username: 'SirLancelot', level: 12, rankPoints: 1200, clanName: 'RuneSentinels', moralAlignment: 'Light', victories: 32, totalBattles: 40 },
  'p_2': { id: 'p_2', username: 'ShadowBlade', level: 14, rankPoints: 1350, clanName: 'ShadowForge', moralAlignment: 'Void', victories: 45, totalBattles: 60 },
  'p_3': { id: 'p_3', username: 'MerlinTheWise', level: 11, rankPoints: 1150, clanName: 'LightBringer', moralAlignment: 'Neutral', victories: 18, totalBattles: 25 },
  'p_4': { id: 'p_4', username: 'RuneCrafter', level: 15, rankPoints: 1500, clanName: 'RuneSentinels', moralAlignment: 'Light', victories: 54, totalBattles: 70 },
  'p_5': { id: 'p_5', username: 'VoidLord_66', level: 19, rankPoints: 1920, clanName: 'ShadowForge', moralAlignment: 'Void', victories: 88, totalBattles: 100 }
};

const clans: Record<string, DBClan> = {
  'RuneSentinels': { name: 'RuneSentinels', tag: 'RUNE', description: 'Garda terdepan pertahanan RuneRealm. Mengutamakan kehormatan dan keadilan.', leader: 'RuneCrafter', membersCount: 2, totalRankPoints: 2700, xp: 450, level: 3 },
  'ShadowForge': { name: 'ShadowForge', tag: 'VOID', description: 'Para penempa kegelapan yang mencari kekuatan tak terbatas di dalam hampa.', leader: 'VoidLord_66', membersCount: 2, totalRankPoints: 3270, xp: 900, level: 5 },
  'LightBringer': { name: 'LightBringer', tag: 'LITE', description: 'Pembawa obor harapan bagi rakyat jelata di tengah musim salju kegelapan.', leader: 'MerlinTheWise', membersCount: 1, totalRankPoints: 1150, xp: 120, level: 2 }
};

// REST Endpoints
app.get('/api/leaderboards', (req, res) => {
  const sortedPlayers = Object.values(players).sort((a, b) => b.rankPoints - a.rankPoints);
  const sortedClans = Object.values(clans).sort((a, b) => b.totalRankPoints - a.totalRankPoints);
  res.json({
    players: sortedPlayers,
    clans: sortedClans
  });
});

app.post('/api/profile/sync', (req, res) => {
  const { id, username, level, rankPoints, clanName, moralKarma } = req.body;
  if (!id) return res.status(400).json({ error: 'Missing player ID' });

  let alignment: 'Light' | 'Void' | 'Neutral' = 'Neutral';
  if (moralKarma > 10) alignment = 'Light';
  else if (moralKarma < -10) alignment = 'Void';

  if (!players[id]) {
    players[id] = {
      id,
      username: username || 'Asing',
      level: level || 1,
      rankPoints: rankPoints || 1000,
      clanName: clanName || null,
      moralAlignment: alignment,
      victories: 0,
      totalBattles: 0
    };
  } else {
    players[id].level = level;
    players[id].rankPoints = rankPoints;
    players[id].clanName = clanName;
    players[id].moralAlignment = alignment;
  }
  res.json({ success: true, profile: players[id] });
});

app.get('/api/clans', (req, res) => {
  res.json(Object.values(clans));
});

app.post('/api/clans/create', (req, res) => {
  const { clanName, tag, description, leaderName, playerId } = req.body;
  if (!clanName || !tag || !leaderName || !playerId) {
    return res.status(400).json({ error: 'Lengkapi semua field klan!' });
  }

  const nameKey = clanName.trim();
  if (clans[nameKey]) {
    return res.status(400).json({ error: 'Nama klan sudah terdaftar!' });
  }

  const newClan: DBClan = {
    name: nameKey,
    tag: tag.toUpperCase().slice(0, 4),
    description: description || 'Tidak ada deskripsi',
    leader: leaderName,
    membersCount: 1,
    totalRankPoints: 1000,
    xp: 0,
    level: 1
  };

  clans[nameKey] = newClan;

  // Update creator player profile
  if (players[playerId]) {
    players[playerId].clanName = nameKey;
  }

  res.json({ success: true, clan: newClan });
});

app.post('/api/clans/join', (req, res) => {
  const { clanName, playerId } = req.body;
  if (!clanName || !playerId) {
    return res.status(400).json({ error: 'ID klan atau Pemain tidak ditemukan' });
  }

  const targetClan = clans[clanName];
  const targetPlayer = players[playerId];

  if (!targetClan) return res.status(404).json({ error: 'Klan tidak ditemukan' });
  if (!targetPlayer) return res.status(404).json({ error: 'Profil pemain belum tersinkronisasi' });

  if (targetPlayer.clanName) {
    // Leave previous clan first
    const prevClan = clans[targetPlayer.clanName];
    if (prevClan) {
      prevClan.membersCount = Math.max(1, prevClan.membersCount - 1);
      prevClan.totalRankPoints = Math.max(0, prevClan.totalRankPoints - targetPlayer.rankPoints);
    }
  }

  targetPlayer.clanName = clanName;
  targetClan.membersCount += 1;
  targetClan.totalRankPoints += targetPlayer.rankPoints;

  res.json({ success: true, clan: targetClan });
});


// WEB SOCKETS MULTIPLAYER MATCHMAKING & BATTLESTATE
const wss = new WebSocketServer({ noServer: true });

interface ActiveBattle {
  id: string;
  playerA: { socket: WebSocket; profile: any; hp: number; maxHp: number; mp: number; maxMp: number; activeEffects: any[]; defendActive: boolean };
  playerB: { socket: WebSocket; profile: any; hp: number; maxHp: number; mp: number; maxMp: number; activeEffects: any[]; defendActive: boolean };
  turn: 'A' | 'B';
  turnNumber: number;
  timer: number; // in seconds
  status: 'ongoing' | 'finished';
}

const activeBattles: Map<string, ActiveBattle> = new Map();
let matchmakingQueue: { socket: WebSocket; profile: any }[] = [];

function broadcastToBattle(battle: ActiveBattle, message: any) {
  const msgStr = JSON.stringify(message);
  if (battle.playerA.socket.readyState === WebSocket.OPEN) {
    battle.playerA.socket.send(msgStr);
  }
  if (battle.playerB.socket.readyState === WebSocket.OPEN) {
    battle.playerB.socket.send(msgStr);
  }
}

function startTurnTimer(battle: ActiveBattle) {
  let timerVal = 20;
  battle.timer = timerVal;

  const timerInterval = setInterval(() => {
    const currentBattle = activeBattles.get(battle.id);
    if (!currentBattle || currentBattle.status === 'finished') {
      clearInterval(timerInterval);
      return;
    }

    currentBattle.timer--;
    
    // Broadcast status count
    broadcastToBattle(currentBattle, {
      type: 'BATTLE_TIMER',
      payload: { timer: currentBattle.timer }
    });

    if (currentBattle.timer <= 0) {
      // Force change turn structure
      clearInterval(timerInterval);
      currentBattle.turn = currentBattle.turn === 'A' ? 'B' : 'A';
      currentBattle.turnNumber++;
      
      broadcastToBattle(currentBattle, {
        type: 'BATTLE_TURN_EXPIRED',
        payload: {
          turn: currentBattle.turn,
          log: `Waktu habis! Sekarang giliran ${currentBattle.turn === 'A' ? currentBattle.playerA.profile.username : currentBattle.playerB.profile.username}`
        }
      });
      startTurnTimer(currentBattle);
    }
  }, 1000);
}

function processTurnAction(battle: ActiveBattle, actorSide: 'A' | 'B', action: 'attack' | 'skill' | 'spell' | 'defend', emote?: string) {
  const attacker = actorSide === 'A' ? battle.playerA : battle.playerB;
  const defender = actorSide === 'A' ? battle.playerB : battle.playerA;

  let damage = 0;
  let logText = '';
  let manaCost = 0;

  // Clear defend status at the start of player action
  attacker.defendActive = false;

  if (emote) {
    broadcastToBattle(battle, {
      type: 'BATTLE_EMOTE',
      payload: { sender: actorSide, emote }
    });
    return;
  }

  // Action Logic
  if (action === 'attack') {
    const baseDmg = attacker.profile.equippedWeapon?.physicalDmg || 20;
    damage = Math.floor(baseDmg * (1 + Math.random() * 0.2));
    if (defender.defendActive) {
      damage = Math.floor(damage * 0.4);
      logText = `${attacker.profile.username} menyerang! Diperlemah oleh pertahanan ${defender.profile.username}, menghasilkan ${damage} damage.`;
    } else {
      logText = `${attacker.profile.username} menyerang dengan tajam, menghasilkan ${damage} damage!`;
    }
    defender.hp = Math.max(0, defender.hp - damage);
  } else if (action === 'skill') {
    const baseDmg = attacker.profile.equippedWeapon?.physicalDmg || 20;
    const critBonus = attacker.profile.equippedWeapon?.critRate ? 1.5 : 1.25;
    damage = Math.floor(baseDmg * critBonus * (1.1 + Math.random() * 0.3));
    manaCost = 15;

    attacker.mp = Math.max(0, attacker.mp - manaCost);
    if (defender.defendActive) {
      damage = Math.floor(damage * 0.4);
      logText = `${attacker.profile.username} melepaskan jurus ${attacker.profile.equippedWeapon?.skillName || 'Tebasan Besi'}! Menghasilkan ${damage} DMG setelah didefend.`;
    } else {
      logText = `${attacker.profile.username} melepaskan jurus ${attacker.profile.equippedWeapon?.skillName || 'Tebasan Besi'}! Menghasilkan serangan kritis sebesar ${damage} DMG!`;
    }
    defender.hp = Math.max(0, defender.hp - damage);
  } else if (action === 'spell') {
    const spellDmg = attacker.profile.equippedWeapon?.magicDmg || 15;
    damage = Math.floor(spellDmg * 1.6 + (Math.random() * 10));
    manaCost = 20;

    attacker.mp = Math.max(0, attacker.mp - manaCost);
    logText = `${attacker.profile.username} mengucapkan mantra kuno Rune! Menghembuskan api ajaib berukuran ${damage} DMG!`;
    defender.hp = Math.max(0, defender.hp - damage);
  } else if (action === 'defend') {
    attacker.defendActive = true;
    logText = `${attacker.profile.username} memantapkan kuda-kuda kokoh dan meningkatkan perisai baja untuk menyerap serangan giliran berikutnya!`;
  }

  // Apply poison tick logic if active
  // Simple effect loops can be added here
  
  // Check for KO
  if (defender.hp <= 0) {
    battle.status = 'finished';
    const goldEarned = 100 + Math.floor(Math.random() * 50);
    const xpEarned = 150;

    // Update global persistent leaderboard scores in players map
    const winnerId = attacker.profile.id;
    const loserId = defender.profile.id;

    if (players[winnerId]) {
      players[winnerId].rankPoints += 20;
      players[winnerId].victories++;
      players[winnerId].totalBattles++;
    }
    if (players[loserId]) {
      players[loserId].rankPoints = Math.max(500, players[loserId].rankPoints - 10);
      players[loserId].totalBattles++;
    }

    // Sync clan points
    if (attacker.profile.clanName && clans[attacker.profile.clanName]) {
      clans[attacker.profile.clanName].totalRankPoints += 20;
      clans[attacker.profile.clanName].xp += 50;
    }
    if (defender.profile.clanName && clans[defender.profile.clanName]) {
      clans[defender.profile.clanName].totalRankPoints = Math.max(0, clans[defender.profile.clanName].totalRankPoints - 10);
    }

    broadcastToBattle(battle, {
      type: 'BATTLE_OVER',
      payload: {
        winner: actorSide,
        log: `${logText} KO!! ${defender.profile.username} jatuh pingsan di arena tanding!`,
        winnerId,
        loserId,
        rewards: { gold: goldEarned, xp: xpEarned, rankPointsGained: 20 }
      }
    });

  } else {
    // Switch Turn
    battle.turn = actorSide === 'A' ? 'B' : 'A';
    battle.turnNumber++;

    broadcastToBattle(battle, {
      type: 'BATTLE_UPDATE',
      payload: {
        battleId: battle.id,
        playerA: { hp: battle.playerA.hp, mp: battle.playerA.mp, defendActive: battle.playerA.defendActive },
        playerB: { hp: battle.playerB.hp, mp: battle.playerB.mp, defendActive: battle.playerB.defendActive },
        turn: battle.turn,
        turnNumber: battle.turnNumber,
        log: logText
      }
    });
  }
}

wss.on('connection', (ws) => {
  let playerProfile: any = null;

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message.toString());
      
      if (data.type === 'arena_join') {
        playerProfile = data.payload.playerProfile;
        
        // Ensure player is not already in queue
        matchmakingQueue = matchmakingQueue.filter(q => q.profile.id !== playerProfile.id);

        matchmakingQueue.push({ socket: ws, profile: playerProfile });
        
        // Find opponent
        if (matchmakingQueue.length >= 2) {
          const userA = matchmakingQueue.shift()!;
          const userB = matchmakingQueue.shift()!;

          const battleId = `b_${Date.now()}`;
          const newBattle: ActiveBattle = {
            id: battleId,
            playerA: {
              socket: userA.socket,
              profile: userA.profile,
              hp: 100 + (userA.profile.level * 10),
              maxHp: 100 + (userA.profile.level * 10),
              mp: 50 + (userA.profile.level * 5),
              maxMp: 50 + (userA.profile.level * 5),
              activeEffects: [],
              defendActive: false
            },
            playerB: {
              socket: userB.socket,
              profile: userB.profile,
              hp: 100 + (userB.profile.level * 10),
              maxHp: 100 + (userB.profile.level * 10),
              mp: 50 + (userB.profile.level * 5),
              maxMp: 50 + (userB.profile.level * 5),
              activeEffects: [],
              defendActive: false
            },
            turn: 'A',
            turnNumber: 1,
            timer: 20,
            status: 'ongoing'
          };

          activeBattles.set(battleId, newBattle);

          // Notify players
          userA.socket.send(JSON.stringify({
            type: 'BATTLE_FOUND',
            payload: {
              battleId,
              side: 'A',
              opponentProfile: userB.profile,
              playerHp: newBattle.playerA.hp,
              opponentHp: newBattle.playerB.hp,
              playerMp: newBattle.playerA.mp,
              opponentMp: newBattle.playerB.mp,
              turn: 'A'
            }
          }));

          userB.socket.send(JSON.stringify({
            type: 'BATTLE_FOUND',
            payload: {
              battleId,
              side: 'B',
              opponentProfile: userA.profile,
              playerHp: newBattle.playerB.hp,
              opponentHp: newBattle.playerA.hp,
              playerMp: newBattle.playerB.mp,
              opponentMp: newBattle.playerA.mp,
              turn: 'A'
            }
          }));

          startTurnTimer(newBattle);
        } else {
          // Send lobby queue count
          ws.send(JSON.stringify({
            type: 'QUEUE_WAITING',
            payload: { log: 'Mencari sekutu atau lawan yang layak di ruang dimensi paralel...' }
          }));
        }
      }

      if (data.type === 'arena_leave') {
        matchmakingQueue = matchmakingQueue.filter(q => q.socket !== ws);
      }

      if (data.type === 'arena_action') {
        const { battleId, side, action, emote } = data.payload;
        const b = activeBattles.get(battleId);
        if (b && b.status === 'ongoing') {
          // Validate proper turn action
          if (emote) {
            processTurnAction(b, side, 'attack', emote);
          } else if (b.turn === side) {
            processTurnAction(b, side, action);
          }
        }
      }
    } catch (e) {
      console.error('Error handling WS message', e);
    }
  });

  ws.on('close', () => {
    // Remove from queue
    matchmakingQueue = matchmakingQueue.filter(q => q.socket !== ws);
    
    // Find if user was in a match and forfeit
    for (const [bid, b] of activeBattles.entries()) {
      if (b.status === 'ongoing' && (b.playerA.socket === ws || b.playerB.socket === ws)) {
        b.status = 'finished';
        const forfeiter = b.playerA.socket === ws ? 'A' : 'B';
        const winner = forfeiter === 'A' ? 'B' : 'A';
        const winnerSocket = forfeiter === 'A' ? b.playerB.socket : b.playerA.socket;
        
        if (winnerSocket.readyState === WebSocket.OPEN) {
          winnerSocket.send(JSON.stringify({
            type: 'BATTLE_OVERPACKET_DISCONNECT',
            payload: {
              winner,
              log: `Koneksi lawan terputus! Anda memenangkan pertarungan secara terhormat karena musuh melarikan diri!`,
              rewards: { gold: 50, xp: 80, rankPointsGained: 10 }
            }
          }));
        }
        activeBattles.delete(bid);
      }
    }
  });
});


// Sediakan Vite or Static Bundling
server.on('upgrade', (request, socket, head) => {
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit('connection', ws, request);
  });
});

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`RuneForge Server running on port ${PORT}`);
  });
}

start();
