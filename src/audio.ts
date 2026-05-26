// Web Audio API Retro Chiptune Synthesizer
// Providing immersive background motifs and sound effects for RuneForge Quest

class AudioSynthesizer {
  private ctx: AudioContext | null = null;
  private musicVolumeNode: GainNode | null = null;
  private sfxVolumeNode: GainNode | null = null;
  private activeSequenceInterval: number | null = null;
  private isMusicMuted: boolean = false;
  private isSfxMuted: boolean = false;
  private currentTrack: 'tavern' | 'battle' | null = null;

  public init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    this.ctx = new AudioContextClass();
    
    this.musicVolumeNode = this.ctx.createGain();
    this.musicVolumeNode.gain.setValueAtTime(0.3, this.ctx.currentTime);
    this.musicVolumeNode.connect(this.ctx.destination);

    this.sfxVolumeNode = this.ctx.createGain();
    this.sfxVolumeNode.gain.setValueAtTime(0.5, this.ctx.currentTime);
    this.sfxVolumeNode.connect(this.ctx.destination);
  }

  public setMusicVolume(val: number) {
    this.init();
    if (this.musicVolumeNode && this.ctx) {
      this.isMusicMuted = val === 0;
      this.musicVolumeNode.gain.setValueAtTime(val, this.ctx.currentTime);
    }
  }

  public setSfxVolume(val: number) {
    this.init();
    if (this.sfxVolumeNode && this.ctx) {
      this.isSfxMuted = val === 0;
      this.sfxVolumeNode.gain.setValueAtTime(val, this.ctx.currentTime);
    }
  }

  // SFX triggers
  public playHit() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    // Quick pitch drop representing sword slash
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
    
    gain.gain.setValueAtTime(0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
    
    osc.connect(gain);
    gain.connect(this.sfxVolumeNode!);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSpell() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    // Spell sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.3);
    
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    
    osc.connect(gain);
    gain.connect(this.sfxVolumeNode!);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playShield() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    // Shield bubble hum
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(200, now);
    osc1.frequency.linearRampToValueAtTime(350, now + 0.2);
    
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(204, now);
    osc2.frequency.linearRampToValueAtTime(354, now + 0.2);

    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxVolumeNode!);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.3);
    osc2.stop(now + 0.3);
  }

  public playClang() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    // High metal clang
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(880, now);
    osc1.frequency.setValueAtTime(800, now + 0.05);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1200, now);
    osc2.frequency.setValueAtTime(1100, now + 0.05);

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxVolumeNode!);
    
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.25);
    osc2.stop(now + 0.25);
  }

  public playVictory() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      
      gain.gain.setValueAtTime(0.3, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.12 + 0.2);
      
      osc.connect(gain);
      gain.connect(this.sfxVolumeNode!);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.21);
    });
  }

  public playDefeat() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    const notes = [220.00, 207.65, 196.00, 174.61]; // A3, Ab3, G3, F3
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.15);
      
      gain.gain.setValueAtTime(0.4, now + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.15 + 0.3);
      
      osc.connect(gain);
      gain.connect(this.sfxVolumeNode!);
      osc.start(now + i * 0.15);
      osc.stop(now + i * 0.15 + 0.31);
    });
  }

  public playSelect() {
    this.init();
    if (!this.ctx || this.isSfxMuted) return;
    const now = this.ctx.currentTime;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.08);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxVolumeNode!);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // Background Soundtrack loops synthesized dynamically
  public startMusic(track: 'tavern' | 'battle') {
    this.init();
    if (!this.ctx || this.isMusicMuted) return;
    if (this.currentTrack === track && this.activeSequenceInterval) return;
    
    this.stopMusic();
    this.currentTrack = track;
    
    let step = 0;
    
    // Notes for Tavern theme - Peaceful Pentatonic Am
    // Am (A, C, D, E, G)
    const tavernBass = [110, 110, 130.81, 146.83, 110, 110, 98, 98]; // A2, C3, D3, G2
    const tavernMelody = [
      440, 0, 493.88, 523.25, 587.33, 0, 523.25, 440,
      392, 440, 0, 523.25, 392, 0, 440, 0
    ];

    // Battle theme - Intensive D Minor
    const battleBass = [73.42, 73.42, 87.31, 87.31, 98, 98, 65.41, 65.41]; // D2, F2, G2, C2
    const battleMelody = [
      293.66, 293.66, 349.23, 392.00, 440.00, 392.00, 349.23, 293.66,
      329.63, 329.63, 0, 392.00, 261.63, 293.66, 349.23, 440.00
    ];

    const stepDuration = track === 'battle' ? 0.2 : 0.35;
    
    const playStep = () => {
      if (!this.ctx || this.isMusicMuted) return;
      const now = this.ctx.currentTime;
      
      // 1. Play Bass line
      if (step % 2 === 0) {
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        const notesArray = track === 'battle' ? battleBass : tavernBass;
        const noteIndex = Math.floor(step / 2) % notesArray.length;
        bassOsc.frequency.setValueAtTime(notesArray[noteIndex], now);
        
        bassGain.gain.setValueAtTime(0.35, now);
        bassGain.gain.exponentialRampToValueAtTime(0.01, now + stepDuration * 1.8);
        
        bassOsc.connect(bassGain);
        bassGain.connect(this.musicVolumeNode!);
        bassOsc.start(now);
        bassOsc.stop(now + stepDuration * 1.9);
      }
      
      // 2. Play Lead Melody
      const melodyArray = track === 'battle' ? battleMelody : tavernMelody;
      const noteFreq = melodyArray[step % melodyArray.length];
      if (noteFreq > 0) {
        const leadOsc = this.ctx.createOscillator();
        const leadGain = this.ctx.createGain();
        leadOsc.type = track === 'battle' ? 'sawtooth' : 'sine';
        leadOsc.frequency.setValueAtTime(noteFreq, now);
        
        leadGain.gain.setValueAtTime(0.12, now);
        leadGain.gain.exponentialRampToValueAtTime(0.005, now + stepDuration * 0.95);
        
        leadOsc.connect(leadGain);
        leadGain.connect(this.musicVolumeNode!);
        leadOsc.start(now);
        leadOsc.stop(now + stepDuration * 0.98);
      }
      
      // 3. Play high-hat rattle on battle
      if (track === 'battle' && step % 4 === 2) {
        // Noise buffer simulation
        const noiseOsc = this.ctx.createOscillator();
        const noiseGain = this.ctx.createGain();
        noiseOsc.type = 'triangle';
        noiseOsc.frequency.setValueAtTime(10000, now);
        
        noiseGain.gain.setValueAtTime(0.05, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        
        noiseOsc.connect(noiseGain);
        noiseGain.connect(this.musicVolumeNode!);
        noiseOsc.start(now);
        noiseOsc.stop(now + 0.06);
      }

      step++;
    };

    // Prompt context activation
    if (this.ctx.state === 'suspended') {
      // Will load on tap
    } else {
      playStep();
    }

    this.activeSequenceInterval = window.setInterval(playStep, stepDuration * 1000);
  }

  public stopMusic() {
    if (this.activeSequenceInterval) {
      window.clearInterval(this.activeSequenceInterval);
      this.activeSequenceInterval = null;
    }
    this.currentTrack = null;
  }

  public resumeContext() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

export const sfx = new AudioSynthesizer();
