import {
  ALLOW_WINNING,
  GAME_RESTART_DELAY_TICKS,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  WIN_RESET_COUNTDOWN_TICKS,
  WIN_THRESHOLD_PERCENT,
} from "../constants/game";
import { MapShape, type Player, type Zone } from "../constants/types";
import {
  createGameWonPacket,
  createLeaderboardPacket,
  createMapDominancePacket,
} from "../network/packets";

export class LeaderboardManager {
  public dominantPlayerId = 0;
  private totalMapArea = 0;
  public mapWidth: number = MAP_WIDTH;
  public mapHeight: number = MAP_HEIGHT;
  public mapShape: MapShape = MAP_SHAPE;

  constructor() {
    this.computeTotalMapArea();
  }

  public setMapDimensions(
    width: number,
    height: number,
    shape: MapShape = MAP_SHAPE,
  ): void {
    this.mapWidth = width;
    this.mapHeight = height;
    this.mapShape = shape;
    this.computeTotalMapArea();
  }

  private computeTotalMapArea(): void {
    if (this.mapShape === MapShape.Hexagon) {
      this.totalMapArea = ((Math.sqrt(3) * 3) / 2) * (this.mapWidth / 2) ** 2;
    } else if (this.mapShape === MapShape.Circle) {
      this.totalMapArea = Math.PI * (this.mapWidth / 2) * (this.mapHeight / 2);
    } else {
      this.totalMapArea = this.mapWidth * this.mapHeight;
    }
  }

  public getTotalMapArea(): number {
    return this.totalMapArea;
  }

  /**
   * Calculates territory area for each player and checks dominance / win conditions.
   */
  public updateLeaderboardAndTerritory(
    players: Map<number, Player>,
    zones: Map<number, Zone>,
    broadcast: (buf: ArrayBuffer) => void,
    sendToPlayer: (player: Player, buf: ArrayBuffer) => void,
    onGameWon?: (winnerId: number, restartTicks: number) => void,
  ): void {
    // 1. Calculate controlled area per player
    const playerAreas = new Map<number, number>();
    for (const z of zones.values()) {
      const current = playerAreas.get(z.ownerId) || 0;
      playerAreas.set(z.ownerId, current + z.areaScore);
    }

    // 2. Sort all ALIVE players by score (killed players are removed from leaderboard until they respawn)
    const alivePlayers = [...players.values()].filter(
      (p) => p.alive && !p.isClone,
    );
    alivePlayers.sort((a, b) => b.score - a.score);

    const topEntries = alivePlayers.slice(0, 10).map((p) => ({
      id: p.playerId,
      points: p.score,
    }));

    // 3. Check dominance threshold (only real players with pId >= 2, ignore map blocks owner 1)
    let newDominantId = 0;
    const thresholdFraction = WIN_THRESHOLD_PERCENT / 100.0;
    for (const [pId, area] of playerAreas) {
      if (
        pId >= 2 &&
        this.totalMapArea > 0 &&
        area / this.totalMapArea >= thresholdFraction
      ) {
        newDominantId = pId;
        break;
      }
    }

    if (newDominantId !== this.dominantPlayerId) {
      this.dominantPlayerId = newDominantId;
      if (ALLOW_WINNING) {
        broadcast(createMapDominancePacket(this.dominantPlayerId));
      }
    }

    // Check game won condition: dominant player is only alive player
    if (ALLOW_WINNING && this.dominantPlayerId > 0) {
      const aliveOtherPlayers = alivePlayers.filter(
        (p) => p.playerId !== this.dominantPlayerId,
      );
      const totalHumanPlayers = [...players.values()].filter((p) => !p.isClone);
      if (aliveOtherPlayers.length === 0 && totalHumanPlayers.length > 1) {
        const restartDelay =
          WIN_RESET_COUNTDOWN_TICKS || GAME_RESTART_DELAY_TICKS;
        if (onGameWon) {
          onGameWon(this.dominantPlayerId, restartDelay);
        } else {
          broadcast(createGameWonPacket(restartDelay));
        }
      }
    }

    // 4. Send Opcode 11 to each player with their rank and area
    const playerCount = alivePlayers.length;
    for (const p of players.values()) {
      if (p.isClone) continue;

      const rank = p.alive ? alivePlayers.indexOf(p) : -1;
      const area = playerAreas.get(p.playerId) || 0.0;
      sendToPlayer(
        p,
        createLeaderboardPacket(playerCount, rank, p.score, area, topEntries),
      );
    }
  }
}
