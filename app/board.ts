import { newGame, type GameState, type Side } from "../shared/engine";
import type { Difficulty } from "../shared/protocol";

/** Piece color by age, newest first. The last one is the piece about to disappear. */
const AGE_COLORS: Record<Side, string[]> = {
  X: ["text-white", "text-rose-300", "text-rose-500"],
  O: ["text-white", "text-indigo-300", "text-indigo-500"],
};
const ALL_COLORS = [...AGE_COLORS.X, ...AGE_COLORS.O];

/** Text color for a piece `age` moves old (0 = newest; 2 = about to disappear). */
export function pieceColor(side: Side, age: number, difficulty: Difficulty): string {
  const shown = difficulty === "hard" ? 0 : difficulty === "medium" ? (age === 2 ? 2 : 0) : age;
  return AGE_COLORS[side][shown];
}

/** Keyboard layouts from the original game: a 3x3 block of keys per player. */
export const KEYMAP: Record<Side, string> = { X: "qweasdzxc", O: "uiohjkbnm" };

/** Map a key to a board cell. Digits 1-9 always work; letters use the given layouts. */
export function keyToCell(key: string, layouts: Side[]): number {
  if (/^[1-9]$/.test(key)) return Number(key) - 1;
  for (const side of layouts) {
    const i = KEYMAP[side].indexOf(key);
    if (i >= 0) return i;
  }
  return -1;
}

const HINT = "absolute bottom-1 hidden size-8 items-center justify-center rounded border border-white text-sm text-white";

export class Board {
  private cells: HTMLButtonElement[] = [];
  private values: HTMLElement[] = [];
  private hints: Record<Side, HTMLElement[]> = { X: [], O: [] };
  private last: [GameState, boolean] = [newGame(), false];
  private difficulty: Difficulty = "medium";

  constructor(root: HTMLElement, onCell: (cell: number) => void) {
    root.replaceChildren();
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.setAttribute("aria-label", `Cell ${i + 1}`);
      cell.className =
        "relative flex aspect-square w-full items-center justify-center rounded-lg bg-linear-to-t from-slate-900/50 " +
        "outline-white outline-offset-4 transition-colors enabled:cursor-pointer enabled:hover:bg-white/10";

      const hintX = document.createElement("span");
      hintX.className = `${HINT} left-1 bg-rose-700`;
      hintX.textContent = KEYMAP.X[i];

      const value = document.createElement("span");
      value.className =
        "font-indie text-[clamp(3rem,13vmin,6rem)] leading-none text-white scale-0 translate-y-20 transition-all duration-200";

      const hintO = document.createElement("span");
      hintO.className = `${HINT} right-1 bg-indigo-700`;
      hintO.textContent = KEYMAP.O[i];

      // Drop the letter once a removed piece has finished shrinking away.
      value.addEventListener("transitionend", () => {
        if (value.classList.contains("scale-0")) value.textContent = "";
      });

      cell.append(hintX, value, hintO);
      cell.addEventListener("click", () => onCell(i));
      root.append(cell);

      this.cells.push(cell);
      this.values.push(value);
      this.hints.X.push(hintX);
      this.hints.O.push(hintO);
    }
  }

  /** Show keyboard hint badges (desktop only) for the given layouts. */
  showHints(sides: Side[]): void {
    for (const side of ["X", "O"] as const) {
      for (const hint of this.hints[side]) hint.classList.toggle("md:flex", sides.includes(side));
    }
  }

  setDifficulty(difficulty: Difficulty): void {
    this.difficulty = difficulty;
    this.render(...this.last);
  }

  render(game: GameState, interactive: boolean): void {
    this.last = [game, interactive];
    const winLine = new Set(game.winLine ?? []);

    for (let i = 0; i < 9; i++) {
      const piece = game.board[i];
      const value = this.values[i];
      const cell = this.cells[i];

      if (piece) value.textContent = piece;
      value.classList.toggle("scale-0", !piece);
      value.classList.toggle("translate-y-20", !piece);
      value.classList.toggle("scale-100", !!piece);
      value.classList.toggle("translate-y-0", !!piece);

      // 0 = newest. Age 2 only exists when the player has 3 pieces, i.e. it is fading.
      const q = piece ? game.queue[piece] : [];
      const age = q.length - 1 - q.indexOf(i);
      value.classList.remove(...ALL_COLORS);
      value.classList.add(piece && !game.winner && game.mode !== "normal" ? pieceColor(piece, age, this.difficulty) : "text-white");

      const won = winLine.has(i);
      cell.classList.toggle("bg-rose-700", won && game.winner === "X");
      cell.classList.toggle("bg-indigo-700", won && game.winner === "O");
      cell.classList.toggle("bg-linear-to-t", !won);
      cell.classList.toggle("from-slate-900/50", !won);

      cell.disabled = !interactive || piece !== null;
    }
  }
}
