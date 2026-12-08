import type { GameMode, GameState, Side } from "./engine";

/** Room codes use an alphabet without look-alike characters (no I, O, 0, 1). */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 4;
export const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

export function normalizeCode(input: string): string {
  return input.trim().toUpperCase();
}

/** A player who goes offline mid-game loses after this long. */
export const FORFEIT_MS = 60_000;

/** How much the board colors pieces by age. Set by the room creator, same for both players. */
export type Difficulty = "easy" | "medium" | "hard";
export const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard"];

export type RoomStatus = "waiting" | "playing" | "finished";
export type EndReason = "line" | "draw" | "forfeit" | "left";

export interface SeatView {
  /** Someone holds this seat. */
  taken: boolean;
  /** That player has an open connection right now. */
  online: boolean;
  /** Milliseconds until this player forfeits for being offline, if counting down. */
  forfeitInMs: number | null;
}

export interface RoomView {
  code: string;
  status: RoomStatus;
  game: GameState;
  endReason: EndReason | null;
  seats: Record<Side, SeatView>;
  rematch: Record<Side, boolean>;
  score: Record<Side, number>;
  /** Room settings for the next game. `game.mode` is the mode of the game on the board. */
  mode: GameMode;
  difficulty: Difficulty;
  /** The side of the room creator, who alone can change the settings, and only between games. */
  host: Side | null;
  /** The move that produced this state, so clients can play sounds/animations. */
  lastMove: { side: Side; cell: number; removed: number | null } | null;
}

export type ClientMessage =
  | { type: "move"; cell: number }
  | { type: "rematch" }
  | { type: "settings"; mode: GameMode; difficulty: Difficulty }
  | { type: "leave" };

export type ErrorCode =
  | "not_found"
  | "full"
  | "bad_request"
  | "not_playing"
  | "game_in_progress"
  | "game_over"
  | "not_your_turn"
  | "occupied"
  | "invalid_cell";

export type ServerMessage =
  | { type: "state"; you: Side | null; room: RoomView }
  | { type: "error"; code: ErrorCode; fatal: boolean };

/** WebSocket close codes the server uses. Fatal ones mean "don't reconnect". */
export const CLOSE = {
  notFound: 4004,
  full: 4003,
  badRequest: 4000,
  replaced: 4001,
  left: 4002,
} as const;
