import { BielSkillId, CharacterId, MartinsStrikeForm } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  public unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    delay = 0,
  ): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, freqEnd),
      now + duration,
    );
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playAttack(character: CharacterId, comboStep = 1, tigerForm = false): void {
    if (character === 'biel' || character === 'theo') {
      this.playTone(620, 290, 0.14, 'sine', 0.09);
      this.playTone(940, 480, 0.11, 'triangle', 0.05);
    } else if (character === 'ariana' || character === 'sandra') {
      this.playTone(540, 820, 0.16, 'sine', 0.08);
      this.playTone(1080, 720, 0.14, 'sine', 0.04, 0.03);
    } else if (character === 'anchie') {
      this.playTone(760, 420, 0.12, 'triangle', 0.08);
      this.playTone(1240, 680, 0.09, 'sine', 0.05, 0.015);
    } else if (character === 'taiga') {
      if (tigerForm) {
        if (comboStep === 3) {
          this.playTone(580, 140, 0.16, 'sawtooth', 0.12);
          this.playTone(940, 240, 0.14, 'triangle', 0.09, 0.02);
        } else {
          this.playTone(490, 155, 0.11, 'sawtooth', 0.1);
          this.playTone(810, 260, 0.09, 'triangle', 0.065, 0.015);
        }
      } else {
        // Foice dupla divina
        const boost = comboStep === 3 ? 1.18 : comboStep === 2 ? 1.06 : 1.0;
        this.playTone(320 * boost, 640 * boost, 0.12, 'triangle', 0.1);
        this.playTone(720 * boost, 230, 0.14, 'sawtooth', 0.08, 0.02);
      }
    } else if (character === 'ely' || character === 'teka') {
      // Combo de 3 golpes ágeis crescentes
      if (comboStep === 3) {
        this.playTone(620, 170, 0.16, 'sawtooth', 0.1);
        this.playTone(920, 280, 0.14, 'triangle', 0.08, 0.02);
        this.playTone(340, 110, 0.18, 'sine', 0.07, 0.04);
      } else if (comboStep === 2) {
        this.playTone(520, 165, 0.11, 'sawtooth', 0.085);
        this.playTone(790, 240, 0.09, 'triangle', 0.055, 0.02);
      } else {
        this.playTone(460, 150, 0.1, 'sawtooth', 0.075);
        this.playTone(720, 220, 0.09, 'triangle', 0.05, 0.02);
      }
    } else if (character === 'francis' || character === 'baldur') {
      // Golpes pesados com impacto sísmico no 3º hit
      if (comboStep === 3) {
        this.playTone(105, 28, 0.28, 'triangle', 0.18);
        this.playTone(195, 48, 0.22, 'sawtooth', 0.11, 0.02);
        this.playTone(78, 24, 0.3, 'sine', 0.14, 0.03);
      } else if (comboStep === 2) {
        this.playTone(142, 42, 0.19, 'triangle', 0.15);
        this.playTone(255, 75, 0.14, 'sawtooth', 0.08, 0.02);
      } else {
        this.playTone(125, 36, 0.19, 'triangle', 0.15);
        this.playTone(230, 68, 0.14, 'sawtooth', 0.08, 0.02);
      }
    } else {
      // Martins e Harley: combo marcial de 3 golpes
      if (comboStep === 3) {
        this.playTone(215, 48, 0.19, 'triangle', 0.16);
        this.playTone(135, 34, 0.22, 'sawtooth', 0.11, 0.015);
        this.playTone(320, 82, 0.14, 'sine', 0.09, 0.03);
      } else if (comboStep === 2) {
        this.playTone(192, 66, 0.12, 'triangle', 0.14);
        this.playTone(124, 48, 0.14, 'sine', 0.1, 0.01);
      } else {
        this.playTone(170, 58, 0.12, 'triangle', 0.13);
        this.playTone(110, 42, 0.14, 'sine', 0.1, 0.01);
      }
    }
  }

  public playDash(): void {
    this.playTone(320, 740, 0.11, 'sine', 0.09);
    this.playTone(540, 220, 0.14, 'triangle', 0.06, 0.02);
  }

  public playTelegraphWarning(): void {
    this.playTone(240, 420, 0.16, 'triangle', 0.06);
  }

  public playEnemyAttackImpact(): void {
    this.playTone(130, 38, 0.2, 'sawtooth', 0.1);
    this.playTone(92, 28, 0.22, 'triangle', 0.1, 0.015);
  }

  public playBossPhaseTwo(): void {
    this.playTone(196, 392, 0.24, 'sawtooth', 0.1);
    this.playTone(293.66, 587.33, 0.28, 'triangle', 0.1, 0.08);
    this.playTone(146.83, 73.42, 0.35, 'sawtooth', 0.09, 0.16);
  }

  public playReturnSkill(): void {
    this.playTone(392, 784, 0.18, 'sine', 0.1, 0);
    this.playTone(587, 1174, 0.24, 'triangle', 0.08, 0.06);
  }

  public playBielSkill(skill: BielSkillId, character?: CharacterId, tigerForm = false): void {
    if (character === 'taiga') {
      if (tigerForm) {
        switch (skill) {
          case 'bolaDeFogo':
            this.playTone(540, 170, 0.13, 'sawtooth', 0.11, 0);
            this.playTone(720, 210, 0.14, 'sawtooth', 0.11, 0.14);
            return;
          case 'estacaDeGelo':
            this.playTone(170, 115, 0.25, 'triangle', 0.12, 0);
            this.playTone(240, 460, 0.22, 'sine', 0.08, 0.12);
            return;
          case 'laminaDeAgua':
            this.playTone(320, 820, 0.18, 'triangle', 0.12, 0);
            this.playTone(540, 260, 0.16, 'sine', 0.08, 0.05);
            return;
          case 'chuvaDePedras':
            this.playTone(260, 740, 0.2, 'sawtooth', 0.13, 0);
            this.playTone(140, 48, 0.24, 'triangle', 0.14, 0.04);
            return;
        }
      } else {
        switch (skill) {
          case 'bolaDeFogo':
            this.playTone(280, 620, 0.16, 'triangle', 0.11, 0);
            this.playTone(580, 190, 0.18, 'sawtooth', 0.09, 0.03);
            return;
          case 'estacaDeGelo':
            this.playTone(440, 880, 0.18, 'sine', 0.1, 0);
            this.playTone(660, 1320, 0.2, 'triangle', 0.08, 0.04);
            return;
          case 'laminaDeAgua':
            this.playTone(340, 920, 0.17, 'sawtooth', 0.1, 0);
            this.playTone(220, 92, 0.22, 'triangle', 0.1, 0.03);
            return;
          case 'chuvaDePedras':
            this.playTone(140, 42, 0.34, 'triangle', 0.15, 0);
            this.playTone(480, 960, 0.26, 'sine', 0.09, 0.05);
            return;
        }
      }
    }
    if (character === 'francis') {
      switch (skill) {
        case 'bolaDeFogo':
          this.playTone(135, 32, 0.26, 'triangle', 0.14, 0);
          this.playTone(210, 48, 0.22, 'sawtooth', 0.08, 0.02);
          return;
        case 'estacaDeGelo':
          this.playTone(180, 320, 0.16, 'triangle', 0.12, 0);
          this.playTone(360, 520, 0.18, 'sine', 0.07, 0.04);
          return;
        case 'laminaDeAgua':
          this.playTone(160, 290, 0.18, 'sawtooth', 0.1, 0);
          this.playTone(110, 44, 0.22, 'triangle', 0.11, 0.03);
          return;
        case 'chuvaDePedras':
          this.playTone(88, 28, 0.42, 'triangle', 0.16, 0);
          this.playTone(165, 330, 0.34, 'sine', 0.09, 0.06);
          return;
      }
    }
    if (character === 'biel') {
      switch (skill) {
        case 'bolaDeFogo':
          this.playTone(460, 740, 0.16, 'sine', 0.08, 0);
          this.playTone(690, 520, 0.14, 'triangle', 0.06, 0.03);
          return;
        case 'estacaDeGelo':
          this.playTone(640, 1280, 0.15, 'sine', 0.08, 0);
          this.playTone(960, 1440, 0.16, 'triangle', 0.06, 0.04);
          return;
        case 'laminaDeAgua':
          this.playTone(880, 440, 0.2, 'sine', 0.085, 0);
          this.playTone(1320, 880, 0.16, 'triangle', 0.055, 0.03);
          return;
        case 'chuvaDePedras':
          this.playTone(220, 440, 0.28, 'sine', 0.1, 0);
          this.playTone(330, 660, 0.26, 'triangle', 0.075, 0.06);
          return;
      }
    }
    if (character === 'martins') {
      switch (skill) {
        case 'bolaDeFogo':
          this.playTone(210, 88, 0.14, 'triangle', 0.14, 0);
          this.playTone(340, 145, 0.11, 'sine', 0.08, 0.015);
          return;
        case 'estacaDeGelo':
          this.playTone(260, 420, 0.14, 'triangle', 0.11, 0);
          this.playTone(520, 390, 0.16, 'sine', 0.07, 0.03);
          return;
        case 'laminaDeAgua':
          this.playTone(340, 920, 0.18, 'sine', 0.11, 0);
          this.playTone(680, 1360, 0.2, 'triangle', 0.075, 0.04);
          return;
        case 'chuvaDePedras':
          this.playTone(130, 64, 0.26, 'triangle', 0.15, 0);
          this.playTone(392, 587, 0.24, 'sine', 0.09, 0.04);
          return;
      }
    }
    switch (skill) {
      case 'bolaDeFogo':
        this.playTone(320, 140, 0.22, 'sawtooth', 0.09, 0);
        this.playTone(540, 260, 0.16, 'triangle', 0.08, 0.02);
        break;
      case 'estacaDeGelo':
        this.playTone(1180, 1760, 0.11, 'sine', 0.08, 0);
        this.playTone(880, 440, 0.18, 'triangle', 0.09, 0.03);
        break;
      case 'laminaDeAgua':
        this.playTone(280, 560, 0.14, 'sine', 0.09, 0);
        this.playTone(620, 240, 0.22, 'triangle', 0.07, 0.04);
        break;
      case 'chuvaDePedras':
        this.playTone(190, 72, 0.24, 'triangle', 0.12, 0);
        this.playTone(440, 660, 0.16, 'sine', 0.06, 0.05);
        break;
    }
  }

  public playBielPortalWarp(): void {
    this.playTone(480, 1180, 0.16, 'sine', 0.085, 0);
    this.playTone(720, 1420, 0.14, 'triangle', 0.05, 0.03);
  }

  public playBielTemporalSnap(): void {
    this.playTone(1120, 380, 0.18, 'sine', 0.09, 0);
    this.playTone(760, 1140, 0.16, 'triangle', 0.06, 0.05);
  }

  public playBielCorrelation(empowered = false): void {
    this.playTone(440, 880, 0.16, 'sine', empowered ? 0.12 : 0.09, 0);
    this.playTone(659.25, 1318.5, 0.2, 'triangle', empowered ? 0.1 : 0.07, 0.04);
    if (empowered) {
      this.playTone(880, 1760, 0.26, 'sine', 0.11, 0.08);
    }
  }

  public playBielAxiomDetonate(): void {
    this.playTone(165, 52, 0.34, 'triangle', 0.13, 0);
    this.playTone(330, 880, 0.28, 'sine', 0.09, 0.04);
    this.playTone(554.37, 1108.73, 0.24, 'triangle', 0.07, 0.08);
  }

  public playFireballExplosion(): void {
    this.playTone(145, 38, 0.28, 'sawtooth', 0.12, 0);
    this.playTone(240, 62, 0.22, 'triangle', 0.1, 0.02);
  }

  public playRockImpact(): void {
    this.playTone(115, 34, 0.2, 'triangle', 0.11, 0);
    this.playTone(180, 55, 0.14, 'sawtooth', 0.06, 0.01);
  }

  public playFrancisGraniteBurst(): void {
    this.playTone(150, 48, 0.22, 'triangle', 0.14, 0);
    this.playTone(440, 660, 0.18, 'sine', 0.07, 0.04);
  }

  public playFrancisTectonicCrash(): void {
    this.playTone(112, 26, 0.3, 'triangle', 0.16, 0);
    this.playTone(185, 44, 0.24, 'sawtooth', 0.1, 0.02);
  }

  public playFrancisColossusAwaken(): void {
    this.playTone(72, 24, 0.45, 'triangle', 0.18, 0);
    this.playTone(144, 288, 0.35, 'sine', 0.1, 0.06);
    this.playTone(216, 432, 0.3, 'triangle', 0.08, 0.12);
  }

  public playFrancisColossusPunch(isQuake = false): void {
    this.playTone(isQuake ? 78 : 96, 22, isQuake ? 0.34 : 0.22, 'triangle', isQuake ? 0.18 : 0.15, 0);
    this.playTone(isQuake ? 140 : 175, 36, 0.22, 'sawtooth', 0.1, 0.02);
  }

  public playFrancisColossusReturn(exhausted = false): void {
    if (exhausted) {
      this.playTone(160, 52, 0.32, 'sawtooth', 0.12, 0);
      this.playTone(110, 38, 0.34, 'triangle', 0.12, 0.05);
    } else {
      this.playTone(240, 480, 0.24, 'sine', 0.09, 0);
      this.playTone(360, 720, 0.22, 'triangle', 0.07, 0.05);
    }
  }

  public playMartinsStrike(
    kind: 'soco' | 'cotovelada' | 'joelhada' | 'chute' | 'empowered' | 'counter',
    empoweredForm?: MartinsStrikeForm,
  ): void {
    if (kind === 'empowered') {
      const pitchBoost = empoweredForm === 'chute' ? 1.2 : empoweredForm === 'cotovelada' ? 1.1 : 1.0;
      this.playTone(185 * pitchBoost, 48, 0.24, 'triangle', 0.18, 0);
      this.playTone(520 * pitchBoost, 880, 0.18, 'sine', 0.09, 0.02);
      return;
    }
    if (kind === 'counter') {
      this.playTone(220, 56, 0.2, 'triangle', 0.16, 0);
      this.playTone(145, 36, 0.24, 'sawtooth', 0.11, 0.06);
      return;
    }
    if (kind === 'chute') {
      this.playTone(240, 54, 0.18, 'triangle', 0.16, 0);
      this.playTone(360, 120, 0.14, 'sine', 0.09, 0.02);
    } else if (kind === 'cotovelada') {
      this.playTone(195, 62, 0.14, 'triangle', 0.15, 0);
      this.playTone(290, 95, 0.12, 'sawtooth', 0.08, 0.015);
    } else if (kind === 'joelhada') {
      this.playTone(170, 46, 0.16, 'triangle', 0.16, 0);
    } else {
      this.playTone(185, 64, 0.11, 'triangle', 0.14, 0);
    }
  }

  public playMartinsGuardBlock(): void {
    this.playTone(420, 840, 0.13, 'triangle', 0.12, 0);
    this.playTone(280, 190, 0.15, 'sine', 0.09, 0.02);
  }

  public playMartinsWorldStep(): void {
    this.playTone(440, 1180, 0.18, 'sine', 0.11, 0);
    this.playTone(220, 82, 0.24, 'triangle', 0.12, 0.04);
  }

  public playMartinsRodaStep(
    kind: 'soco' | 'cotovelada' | 'joelhada' | 'chute' | 'final',
    empowered = false,
  ): void {
    if (kind === 'final') {
      this.playTone(115, 32, 0.34, 'triangle', empowered ? 0.19 : 0.16, 0);
      this.playTone(440, 880, 0.28, 'sine', 0.1, 0.03);
      return;
    }
    this.playMartinsStrike(kind);
  }

  public playTaigaTransform(): void {
    this.playTone(110, 52, 0.36, 'triangle', 0.17, 0);
    this.playTone(220, 880, 0.4, 'sine', 0.13, 0.04);
    this.playTone(330, 1320, 0.36, 'triangle', 0.1, 0.1);
  }

  public playTaigaGuardianBlast(): void {
    this.playTone(320, 92, 0.28, 'triangle', 0.15, 0);
    this.playTone(660, 1320, 0.24, 'sine', 0.1, 0.03);
  }

  public playTaigaRoar(): void {
    this.playTone(152, 48, 0.42, 'sawtooth', 0.16, 0);
    this.playTone(98, 36, 0.46, 'triangle', 0.17, 0.02);
    this.playTone(440, 185, 0.32, 'sawtooth', 0.09, 0.04);
  }

  public playTaigaHunterLeapImpact(hitMarked = false): void {
    this.playTone(135, 38, 0.24, 'triangle', 0.15, 0);
    this.playTone(260, 88, 0.18, 'sawtooth', 0.09, 0.02);
    if (hitMarked) {
      this.playTone(660, 1320, 0.2, 'sine', 0.1, 0.04);
    }
  }

  public playTaigaHuntMarkProc(): void {
    this.playTone(720, 240, 0.14, 'sawtooth', 0.11, 0);
    this.playTone(523.25, 1046.5, 0.18, 'sine', 0.09, 0.03);
  }

  public playTaigaPredatorStep(
    kind: 'impact' | 'claw' | 'bite',
    killed = false,
  ): void {
    if (kind === 'bite') {
      this.playTone(180, 42, 0.26, 'sawtooth', 0.16, 0);
      this.playTone(110, 32, 0.28, 'triangle', 0.16, 0.02);
    } else if (kind === 'claw') {
      this.playTone(620, 190, 0.11, 'sawtooth', 0.11, 0);
    } else {
      this.playTone(210, 58, 0.18, 'triangle', 0.14, 0);
    }
    if (killed) {
      this.playTone(587.33, 1174.66, 0.22, 'sine', 0.11, 0.05);
    }
  }

  public playHit(): void {
    this.playTone(240, 90, 0.09, 'triangle', 0.08);
  }

  public playDefeat(): void {
    this.playTone(320, 110, 0.18, 'sawtooth', 0.07);
    this.playTone(520, 760, 0.16, 'sine', 0.06, 0.04);
  }

  public playPickup(): void {
    this.playTone(660, 990, 0.11, 'sine', 0.08);
  }

  public playSell(): void {
    this.playTone(587.33, 587.33, 0.11, 'triangle', 0.1, 0);
    this.playTone(783.99, 783.99, 0.12, 'triangle', 0.1, 0.07);
    this.playTone(1046.5, 1046.5, 0.2, 'sine', 0.11, 0.14);
  }

  public playUpgrade(): void {
    this.playTone(440, 880, 0.22, 'sine', 0.1, 0);
    this.playTone(659.25, 1318.5, 0.24, 'triangle', 0.07, 0.06);
  }

  public playUnlockZone(): void {
    this.playTone(392.0, 392.0, 0.18, 'triangle', 0.11, 0);
    this.playTone(493.88, 493.88, 0.18, 'triangle', 0.11, 0.12);
    this.playTone(587.33, 587.33, 0.2, 'triangle', 0.11, 0.24);
    this.playTone(783.99, 783.99, 0.42, 'sine', 0.13, 0.36);
  }

  public playHurt(): void {
    this.playTone(150, 75, 0.16, 'sawtooth', 0.09);
  }
}

export const soundEngine = new SoundEngine();
