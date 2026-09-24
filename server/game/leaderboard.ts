import {
  ALLOW_WINNING,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  WIN_THRESHOLD_PERCENT,
} from "../constants/game";
import { MapShape, type Player, type Zone } from "../constants/types";
import {
  createGameWonPacket,
  createLeaderboardPacket,
  createMapDominancePacket,
} from "../network/packets";

export class LeaderboardManager {
  private dominantPlayerId = 0;
  private totalMapArea = 0;
  public mapWidth: number = MAP_WIDTH;
  public mapHeight: number = MAP_HEIGHT;

  constructor() {
    this.computeTotalMapArea();
  }

  public setMapDimensions(width: number, height: number): void {
    this.mapWidth = width;
    this.mapHeight = height;
    this.computeTotalMapArea();
  }

  private computeTotalMapArea(): void {
    if (MAP_SHAPE === MapShape.Hexagon) {
      this.totalMapArea =
        ((Math.sqrt(3) * 3) / 2) * (this.mapWidth / 2) ** 2;
    } else if (MAP_SHAPE === MapShape.Circle) {
      this.totalMapArea =
        Math.PI * (this.mapWidth / 2) * (this.mapHeight / 2);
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
  ): void {
    // 1. Calculate controlled area per player
    const playerAreas = new Map<number, number>();
    for (const z of zones.values()) {
      const current = playerAreas.get(z.ownerId) || 0;
      playerAreas.set(z.ownerId, current + z.areaScore);
    }

    // 2. Sort all players by score (exclude clones from leaderboard)
    const allPlayers = [...players.values()].filter((p) => !p.isClone);
    allPlayers.sort((a, b) => b.score - a.score);

    const topEntries = allPlayers.slice(0, 10).map((p) => ({
      id: p.playerId,
      points: p.score,
    }));

    // 3. Check dominance threshold (only real players with pId >= 2, ignore map blocks owner 1)
    let newDominantId = 0;
    const thresholdFraction = WIN_THRESHOLD_PERCENT / 100.0;
    for (const [pId, area] of playerAreas) {
      if (pId >= 2 && this.totalMapArea > 0 && area / this.totalMapArea >= thresholdFraction) {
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
      const aliveOtherPlayers = allPlayers.filter(
        (p) => p.alive && !p.isClone && p.playerId !== this.dominantPlayerId,
      );
      if (aliveOtherPlayers.length === 0 && allPlayers.length > 1) {
        broadcast(createGameWonPacket(600)); // 10 seconds restart
      }
    }

    // 4. Send Opcode 11 to each player with their rank and area
    const playerCount = allPlayers.length;
    for (let rank = 0; rank < allPlayers.length; rank++) {
      const p = allPlayers[rank];
      const area = playerAreas.get(p.playerId) || 0.0;
      sendToPlayer(
        p,
        createLeaderboardPacket(
          playerCount,
          rank,
          p.score,
          area,
          topEntries,
        ),
      );
    }
  }
}
