import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CpIconName, IconComponent } from '../icon/icon.component';

/**
 * Cartão KPI fluido com contagem animada, bordas suavizadas e opção hero em degradê.
 */
@Component({
  selector: 'cp-stat-tile',
  standalone: true,
  imports: [IconComponent, RouterLink, NgTemplateOutlet],
  template: `
    @if (link()) {
      <a
        class="tile"
        [class.hero]="hero()"
        [class.alert]="alert() && !hero()"
        [routerLink]="link()"
        [queryParams]="queryParams()"
      >
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <div class="tile" [class.hero]="hero()" [class.alert]="alert() && !hero()">
        <ng-container [ngTemplateOutlet]="body" />
      </div>
    }

    <ng-template #body>
      <div class="tile-head">
        <span class="tile-label">{{ label() }}</span>
        <span class="tile-chip" [class.hero]="hero()" [class.alert]="alert() && !hero()">
          <cp-icon class="tile-icon" [name]="icon()" [size]="16" />
        </span>
      </div>

      <strong class="tile-value" [class.alert]="alert() && !hero()">{{ displayValue() }}</strong>

      @if (hint() || badge()) {
        <div class="tile-foot">
          @if (badge()) {
            <span class="tile-badge" [class.hero]="hero()" [class.alert]="alert() && !hero()">
              {{ badge() }}
            </span>
          }
          @if (hint()) {
            <span class="tile-hint">{{ hint() }}</span>
          }
        </div>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tile {
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
        padding: 18px 20px;
        background: var(--cp-bg-card);
        border: 1px solid var(--cp-border);
        border-radius: var(--cp-radius-xl, 16px);
        box-shadow: var(--cp-shadow);
        color: inherit;
        text-decoration: none;
        height: 100%;
        transition:
          transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.2s cubic-bezier(0.22, 1, 0.36, 1),
          border-color 0.2s ease;
      }
      .tile.hero {
        border-color: transparent;
        background: var(--cp-hero-gradient, linear-gradient(135deg, #E24819 0%, #9E2705 100%));
        color: #ffffff;
        box-shadow: 0 14px 28px -14px rgba(var(--cp-primary-rgb), 0.55);
      }
      .tile.hero::after {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        background: radial-gradient(85% 80% at 100% 100%, rgba(255, 255, 255, 0.16), transparent 62%);
      }
      .tile.alert {
        border-color: rgba(220, 38, 38, 0.42);
      }
      a.tile:hover {
        transform: translateY(-2px);
        border-color: var(--cp-primary);
        box-shadow: var(--cp-shadow-md);
      }
      a.tile.hero:hover {
        border-color: rgba(255, 255, 255, 0.3);
        box-shadow: 0 18px 34px -14px rgba(var(--cp-primary-rgb), 0.65);
      }
      a.tile.alert:hover {
        border-color: var(--cp-danger);
      }
      a.tile:focus-visible {
        outline: 2px solid var(--cp-border-focus);
        outline-offset: 2px;
      }
      .tile-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .tile-label {
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.01em;
        color: var(--cp-text-secondary);
      }
      .tile.hero .tile-label {
        color: rgba(255, 255, 255, 0.9);
      }
      .tile-chip {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border-radius: 999px;
        background: var(--cp-bg-hover);
        color: var(--cp-text-secondary);
        transition: transform 0.2s ease, background-color 0.2s ease;
      }
      a.tile:hover .tile-chip {
        transform: scale(1.06);
      }
      .tile-chip.hero {
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
      }
      .tile-chip.alert {
        background: var(--cp-danger-bg);
        color: var(--cp-danger-fg);
      }
      .tile-value {
        font-family: var(--cp-font-mono);
        font-size: 32px;
        font-weight: 700;
        line-height: 1.04;
        letter-spacing: -0.03em;
        color: var(--cp-text);
        font-variant-numeric: tabular-nums;
      }
      .tile.hero .tile-value {
        color: #ffffff;
      }
      .tile-value.alert {
        color: var(--cp-danger-fg);
      }
      .tile-foot {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: auto;
      }
      .tile-badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        background: var(--cp-bg-hover);
        color: var(--cp-text-secondary);
      }
      .tile-badge.hero {
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
      }
      .tile-badge.alert {
        background: var(--cp-danger-bg);
        color: var(--cp-danger-fg);
      }
      .tile-hint {
        font-size: 11px;
        color: var(--cp-text-muted);
      }
      .tile.hero .tile-hint {
        color: rgba(255, 255, 255, 0.85);
      }
      @media (prefers-reduced-motion: reduce) {
        .tile,
        .tile-chip {
          transition: none;
        }
        a.tile:hover {
          transform: none;
        }
      }
    `,
  ],
})
export class StatTileComponent {
  private readonly destroyRef = inject(DestroyRef);

  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input<CpIconName>('chart');
  readonly hint = input<string>('');
  readonly badge = input<string>('');
  readonly link = input<string | null>(null);
  readonly queryParams = input<Record<string, string | boolean | number> | null>(null);
  readonly alert = input(false);
  readonly hero = input(false);

  protected readonly displayValue = signal<string>('0');
  private rafId: number | null = null;
  private lastNumeric = 0;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.rafId);
      }
    });

    effect(() => {
      const raw = this.value();
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        this.displayValue.set(String(raw));
        return;
      }

      const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduced || typeof requestAnimationFrame !== 'function') {
        this.lastNumeric = raw;
        this.displayValue.set(String(raw));
        return;
      }

      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
      }

      const startVal = this.lastNumeric;
      const delta = raw - startVal;
      const duration = 520;
      const startTime = performance.now();

      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(startVal + delta * eased);
        this.displayValue.set(String(current));
        if (progress < 1) {
          this.rafId = requestAnimationFrame(step);
        } else {
          this.lastNumeric = raw;
          this.rafId = null;
        }
      };

      this.rafId = requestAnimationFrame(step);
    });
  }
}
