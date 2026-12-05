import {
  BielSkillId,
  CharacterId,
  CityBuffId,
  CrossplayRoomStatePayload,
  NpcId,
  PlatformKind,
  UpgradeKind,
} from './types';

export interface CrossplayCallbacks {
  onState: (payload: CrossplayRoomStatePayload) => void;
  onStatusChange: (status: 'connecting' | 'connected' | 'disconnected') => void;
}

export class CrossplayClient {
  private ws: WebSocket | null = null;
  private roomCode: string;
  private playerName: string;
  private platform: PlatformKind;
  private character: CharacterId;
  private callbacks: CrossplayCallbacks;
  private closedByUser = false;
  private reconnectTimer: number | null = null;
  private lastMoveSent = { x: 0, z: 0, at: 0 };

  constructor(
    roomCode: string,
    playerName: string,
    platform: PlatformKind,
    character: CharacterId,
    callbacks: CrossplayCallbacks,
  ) {
    this.roomCode = roomCode;
    this.playerName = playerName;
    this.platform = platform;
    this.character = character;
    this.callbacks = callbacks;
    this.connect();
  }

  private connect(): void {
    if (this.closedByUser) return;
    this.callbacks.onStatusChange('connecting');

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.callbacks.onStatusChange('connected');
      this.send({
        type: 'room:join',
        roomCode: this.roomCode,
        name: this.playerName,
        platform: this.platform,
        character: this.character,
      });
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type: string;
          payload?: CrossplayRoomStatePayload;
        };
        if (msg.type === 'room:state' && msg.payload) {
          this.callbacks.onState(msg.payload);
        }
      } catch {
        // Ignora pacotes malformados
      }
    };

    ws.onclose = () => {
      this.ws = null;
      this.callbacks.onStatusChange('disconnected');
      if (!this.closedByUser) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 1800);
      }
    };
  }

  private send(data: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  public sendMove(moveX: number, moveZ: number): void {
    const now = performance.now();
    const changed =
      Math.abs(moveX - this.lastMoveSent.x) > 0.05 ||
      Math.abs(moveZ - this.lastMoveSent.z) > 0.05;
    if (!changed && now - this.lastMoveSent.at < 140) return;

    this.lastMoveSent = { x: moveX, z: moveZ, at: now };
    this.send({ type: 'input:move', moveX, moveZ });
  }

  public sendCast(dirX: number, dirZ: number): void {
    this.send({ type: 'input:cast', dirX, dirZ });
  }

  public sendUpgrade(kind: UpgradeKind): void {
    this.send({ type: 'action:upgrade', kind });
  }

  public sendReturnSkill(): void {
    this.send({ type: 'action:skillReturn' });
  }

  public sendDash(dirX: number, dirZ: number): void {
    this.send({ type: 'action:dash', dirX, dirZ });
  }

  public sendEnterSewer(): void {
    this.send({ type: 'action:enterSewer' });
  }

  public sendExitSewer(): void {
    this.send({ type: 'action:exitSewer' });
  }

  public sendOpenChest(): void {
    this.send({ type: 'action:openChest' });
  }

  public sendBielSkill(
    skill: BielSkillId,
    dirX: number,
    dirZ: number,
    targetDist?: number,
  ): void {
    this.send({ type: 'action:bielSkill', skill, dirX, dirZ, targetDist });
  }

  public sendMartinsAim(dirX: number, dirZ: number): void {
    this.send({ type: 'input:martinsAim', dirX, dirZ });
  }

  public sendBuySkill(skill: BielSkillId): void {
    this.send({ type: 'action:buySkill', skill });
  }

  public sendToggleEquipSkill(skill: BielSkillId): void {
    this.send({ type: 'action:toggleEquipSkill', skill });
  }

  public sendUnlockZone2(): void {
    this.send({ type: 'action:unlockZone2' });
  }

  public sendUnlockZone3(): void {
    this.send({ type: 'action:unlockZone3' });
  }

  public sendUnlockZone4(): void {
    this.send({ type: 'action:unlockZone4' });
  }

  public sendCitySanctuaryInteract(): void {
    this.send({ type: 'action:citySanctuaryInteract' });
  }

  public sendNpcInteract(npcId?: NpcId): void {
    this.send({ type: 'action:npcInteract', npcId });
  }

  public sendCityNpcSell(): void {
    this.send({ type: 'action:cityNpcSell' });
  }

  public sendCityNpcService(
    kind: 'heal' | 'cooldowns' | 'wish',
    healAmount: number,
    goldCost: number,
    buffId?: CityBuffId,
  ): void {
    this.send({ type: 'action:cityNpcService', kind, healAmount, goldCost, buffId });
  }

  public disconnect(): void {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}
