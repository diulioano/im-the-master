/** Setas do teclado: um toque é um passo, segurar continua andando, duas juntas vão na diagonal. */
const WAY: Record<string, readonly [right: number, down: number]> = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };
/** Quanto a segunda tecla da diagonal tem para chegar. */
const TOGETHER = 40;
/** Depois do primeiro passo espera mais: soltar a tecla com calma não pode dar dois. */
const FIRST = 230;
const PACE = 125;

export class Arrows {
  private readonly held = new Set<string>();
  /** Apertadas desde o último passo, mesmo que já soltas. */
  private readonly fresh = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private joining = false;
  private taken = 0;
  constructor(private readonly step: (right: number, down: number) => void) {}

  /** Devolve se a tecla era uma seta. */
  press(key: string, repeat = false): boolean {
    if (!(key in WAY)) return false;
    if (repeat) return true;
    if (!this.held.size) this.taken = 0;
    this.held.add(key);
    this.fresh.add(key);
    // Toque novo vale na hora, sem esperar o ritmo de quem está segurando: bater rápido não perde passo.
    if (!this.joining) {
      this.joining = true;
      this.wait(TOGETHER);
    }
    return true;
  }
  lift(key: string): void {
    this.held.delete(key);
  }
  /** Trocar de janela com a tecla apertada não avisa que ela foi solta. */
  clear(): void {
    this.held.clear();
    this.fresh.clear();
    this.joining = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
  private wait(ms: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(this.tick, ms);
  }
  private tick = (): void => {
    let [right, down] = [0, 0];
    for (const k of new Set([...this.held, ...this.fresh])) [right, down] = [right + WAY[k]![0], down + WAY[k]![1]];
    this.fresh.clear();
    this.joining = false;
    if (this.held.size) this.wait(this.taken++ ? PACE : FIRST);
    if (right || down) this.step(right, down);
  };
}
