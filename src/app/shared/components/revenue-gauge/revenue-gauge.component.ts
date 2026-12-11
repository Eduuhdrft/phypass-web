import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';

interface DialTick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  redline: boolean;
}

/**
 * Mostrador estilo conta-giros de moto para o faturamento do mês.
 *
 * Em vez de um número solto em texto grande, coloca o valor dentro de uma
 * escala graduada com faixa vermelha no topo e transição suave no ponteiro,
 * mantendo legibilidade em ambos os temas (claro e escuro).
 */
@Component({
  selector: 'cp-revenue-gauge',
  standalone: true,
  imports: [CurrencyPipe],
  template: `
    <div class="gauge" role="img" [attr.aria-label]="'Faturamento do mês: ' + (value() | currency: 'BRL')">
      <svg viewBox="0 0 240 184" class="dial" aria-hidden="true">
        <!-- Trilho de fundo (240°, de 150° a 390°) -->
        <path [attr.d]="trackPath()" class="track" />
        <!-- Zona final (faixa vermelha dos 20% finais da escala) -->
        <path [attr.d]="redlinePath()" class="redline-zone" />
        <!-- Preenchimento do valor atual -->
        @if (displayValue() > 0) {
          <path [attr.d]="progressPath()" class="progress" />
        }

        <!-- Marcações da escala -->
        @for (t of ticks; track $index) {
          <line
            [attr.x1]="t.x1"
            [attr.y1]="t.y1"
            [attr.x2]="t.x2"
            [attr.y2]="t.y2"
            [class.major]="t.major"
            [class.red]="t.redline"
            class="tick"
          />
        }

        <!-- Ponteiro curto na borda da escala -->
        @if (needle(); as n) {
          <line [attr.x1]="n.x1" [attr.y1]="n.y1" [attr.x2]="n.x2" [attr.y2]="n.y2" class="needle" />
        }
      </svg>

      <div class="readout">
        <span class="readout-tag">FATURAMENTO · MÊS</span>
        <strong class="readout-value">{{ displayValue() | currency: 'BRL' : 'symbol' : '1.0-0' }}</strong>
        <span class="readout-scale">escala até {{ target() | currency: 'BRL' : 'symbol' : '1.0-0' }}</span>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .gauge {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      width: 100%;
      max-width: 280px;
      margin: 0 auto;
    }
    .dial {
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .track {
      fill: none;
      stroke: var(--cp-border);
      stroke-width: 10;
      stroke-linecap: round;
    }
    .redline-zone {
      fill: none;
      stroke: var(--cp-danger);
      stroke-width: 10;
      stroke-linecap: round;
      opacity: 0.25;
    }
    .progress {
      fill: none;
      stroke: var(--cp-primary);
      stroke-width: 10;
      stroke-linecap: round;
      transition: stroke 0.2s ease;
    }
    .tick {
      stroke: var(--cp-text-muted);
      stroke-width: 1.2;
      opacity: 0.55;
    }
    .tick.major {
      stroke-width: 1.8;
      opacity: 0.9;
    }
    .tick.red {
      stroke: var(--cp-danger);
      opacity: 0.9;
    }
    .needle {
      stroke: var(--cp-text);
      stroke-width: 2.6;
      stroke-linecap: round;
    }
    .readout {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding-top: 22px;
      text-align: center;
      pointer-events: none;
    }
    .readout-tag {
      font-family: var(--cp-font-mono);
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.1em;
      color: var(--cp-text-muted);
    }
    .readout-value {
      margin-top: 4px;
      font-family: var(--cp-font-mono);
      font-size: 26px;
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.03em;
      color: var(--cp-text);
      font-variant-numeric: tabular-nums;
    }
    .readout-scale {
      margin-top: 6px;
      font-size: 11px;
      color: var(--cp-text-secondary);
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class RevenueGaugeComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly value = input.required<number>();
  protected readonly displayValue = signal<number>(0);

  private rafId: number | null = null;
  private lastVal = 0;

  private readonly cx = 120;
  private readonly cy = 112;
  private readonly r = 86;
  private readonly startDeg = 150;
  private readonly spanDeg = 240;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.rafId);
      }
    });

    effect(() => {
      const targetVal = Math.max(0, this.value());
      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduced || typeof requestAnimationFrame !== 'function') {
        this.lastVal = targetVal;
        this.displayValue.set(targetVal);
        return;
      }

      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
      }

      const start = this.lastVal;
      const diff = targetVal - start;
      const duration = 640;
      const t0 = performance.now();

      const frame = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        this.displayValue.set(Math.round(start + diff * eased));
        if (p < 1) {
          this.rafId = requestAnimationFrame(frame);
        } else {
          this.lastVal = targetVal;
          this.rafId = null;
        }
      };

      this.rafId = requestAnimationFrame(frame);
    });
  }

  /** Teto arredondado automaticamente para manter o ponteiro legível em qualquer porte de oficina. */
  protected readonly target = computed(() => {
    const v = Math.max(0, this.value());
    if (v <= 10000) return 15000;
    const step = v <= 50000 ? 5000 : 25000;
    return Math.ceil((v * 1.25) / step) * step;
  });

  private readonly ratio = computed(() => {
    const t = this.target();
    return Math.min(1, Math.max(0, this.displayValue() / (t || 1)));
  });

  protected readonly ticks: DialTick[] = Array.from({ length: 25 }, (_, i) => {
    const frac = i / 24;
    const deg = this.startDeg + frac * this.spanDeg;
    const rad = (deg * Math.PI) / 180;
    const major = i % 4 === 0;
    const outer = this.r - 12;
    const inner = outer - (major ? 9 : 5);
    return {
      x1: this.cx + Math.cos(rad) * inner,
      y1: this.cy + Math.sin(rad) * inner,
      x2: this.cx + Math.cos(rad) * outer,
      y2: this.cy + Math.sin(rad) * outer,
      major,
      redline: frac >= 0.8,
    };
  });

  protected readonly trackPath = computed(() => this.arc(0, 1));
  protected readonly redlinePath = computed(() => this.arc(0.8, 1));
  protected readonly progressPath = computed(() => this.arc(0, Math.max(0.02, this.ratio())));

  protected readonly needle = computed(() => {
    const deg = this.startDeg + this.ratio() * this.spanDeg;
    const rad = (deg * Math.PI) / 180;
    return {
      x1: this.cx + Math.cos(rad) * (this.r - 18),
      y1: this.cy + Math.sin(rad) * (this.r - 18),
      x2: this.cx + Math.cos(rad) * (this.r + 6),
      y2: this.cy + Math.sin(rad) * (this.r + 6),
    };
  });

  private arc(fromFrac: number, toFrac: number): string {
    const a1 = ((this.startDeg + fromFrac * this.spanDeg) * Math.PI) / 180;
    const a2 = ((this.startDeg + toFrac * this.spanDeg) * Math.PI) / 180;
    const x1 = this.cx + Math.cos(a1) * this.r;
    const y1 = this.cy + Math.sin(a1) * this.r;
    const x2 = this.cx + Math.cos(a2) * this.r;
    const y2 = this.cy + Math.sin(a2) * this.r;
    const largeArc = (toFrac - fromFrac) * this.spanDeg > 180 ? 1 : 0;
    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${this.r} ${this.r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }
}
