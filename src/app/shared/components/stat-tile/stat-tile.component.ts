import { NgTemplateOutlet } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CpIconName, IconComponent } from '../icon/icon.component';

/**
 * Número de destaque do painel, com tipografia mono e borda seca de instrumento.
 */
@Component({
  selector: 'cp-stat-tile',
  standalone: true,
  imports: [IconComponent, RouterLink, NgTemplateOutlet],
  template: `
    @if (link()) {
      <a class="tile" [class.alert]="alert()" [routerLink]="link()" [queryParams]="queryParams()">
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <div class="tile" [class.alert]="alert()">
        <ng-container [ngTemplateOutlet]="body" />
      </div>
    }

    <ng-template #body>
      <div class="tile-head">
        <span class="tile-label">{{ label() }}</span>
        <cp-icon class="tile-icon" [class.alert]="alert()" [name]="icon()" [size]="18" />
      </div>
      <strong class="tile-value" [class.alert]="alert()">{{ value() }}</strong>
      @if (hint()) {
        <span class="tile-hint">{{ hint() }}</span>
      }
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .tile {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 16px 18px;
        background: var(--cp-bg-card);
        border: 1px solid var(--cp-border);
        border-radius: var(--cp-radius);
        color: inherit;
        text-decoration: none;
        height: 100%;
        transition: border-color var(--cp-transition), background-color var(--cp-transition);
      }
      .tile.alert {
        border-color: rgba(220, 38, 38, 0.35);
      }
      a.tile:hover {
        border-color: var(--cp-primary);
        background: var(--cp-bg-card);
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
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--cp-text-secondary);
      }
      .tile-icon {
        color: var(--cp-text-muted);
      }
      .tile-icon.alert,
      .tile-value.alert {
        color: var(--cp-danger-fg);
      }
      .tile-value {
        font-family: var(--cp-font-mono);
        font-size: 28px;
        font-weight: 700;
        line-height: 1.05;
        letter-spacing: -0.02em;
        color: var(--cp-text);
        font-variant-numeric: tabular-nums;
      }
      .tile-hint {
        font-size: 12px;
        color: var(--cp-text-muted);
      }
    `,
  ],
})
export class StatTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly icon = input<CpIconName>('chart');
  readonly hint = input<string>('');
  readonly link = input<string | null>(null);
  readonly queryParams = input<Record<string, string | boolean | number> | null>(null);
  readonly alert = input(false);
}
