import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

/** Uma linha do gráfico: rótulo, valor e ação opcional ao clicar. */
export interface BarListItem {
  label: string;
  value: number;
  muted?: boolean;
  tone?: 'primary' | 'amber' | 'green' | 'red';
  link?: string;
  queryParams?: Record<string, string | boolean | number>;
}

/**
 * Barras horizontais: modo padrão contínuo ou modo 'led' (segmentos de painel).
 */
@Component({
  selector: 'cp-bar-list',
  standalone: true,
  template: `
    <table class="bars">
      <caption class="cp-visually-hidden">{{ caption() }}</caption>
      <thead class="cp-visually-hidden">
        <tr>
          <th scope="col">Categoria</th>
          <th scope="col">Quantidade</th>
        </tr>
      </thead>
      <tbody>
        @for (item of items(); track item.label) {
          <tr
            [class.clickable]="!!item.link"
            [attr.tabindex]="item.link ? 0 : null"
            [attr.role]="item.link ? 'link' : null"
            [attr.title]="item.link ? 'Ver ' + item.label : null"
            (click)="navigate(item)"
            (keydown.enter)="navigate(item)"
          >
            <th scope="row" class="bar-label" [title]="item.label">{{ item.label }}</th>
            <td class="bar-cell">
              @if (variant() === 'led') {
                <span class="leds" aria-hidden="true">
                  @for (lit of segmentsOf(item.value); track $index) {
                    <span [class]="ledClass(lit, item.tone)"></span>
                  }
                </span>
              } @else {
                <span class="bar-track" aria-hidden="true">
                  <span
                    class="bar-fill"
                    [class.muted]="item.muted"
                    [style.width.%]="widthOf(item.value)"
                  ></span>
                </span>
              }
              <span class="bar-value">{{ item.value }}</span>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .bars {
        width: 100%;
        border-collapse: collapse;
      }
      .bars tr + tr > * {
        padding-top: 9px;
      }
      .bar-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--cp-text-secondary);
        text-align: left;
        padding-right: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 195px;
      }
      .bar-cell {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
      }
      .bar-track {
        flex: 1;
        min-width: 40px;
        height: 8px;
        border-radius: 999px;
        background: var(--cp-bg-hover);
        overflow: hidden;
      }
      .bar-fill {
        display: block;
        height: 100%;
        border-radius: 999px;
        background: var(--cp-primary);
        transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
      }
      .bar-fill.muted {
        background: var(--cp-text-muted);
      }

      /* Segmentos estilo LED de painel de moto */
      .leds {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(14, minmax(4px, 1fr));
        gap: 3px;
        min-width: 72px;
      }
      .led {
        height: 12px;
        border-radius: 4px;
        background: var(--cp-bg-hover);
        border: 1px solid var(--cp-border);
        transition: background-color 0.2s ease, transform 0.2s ease;
      }
      .led.lit {
        border-color: transparent;
      }
      .led.lit.primary {
        background: var(--cp-primary);
      }
      .led.lit.amber {
        background: var(--cp-warning);
      }
      .led.lit.green {
        background: var(--cp-success);
      }
      .led.lit.red {
        background: var(--cp-danger);
      }

      .bar-value {
        min-width: 2.5ch;
        text-align: right;
        font-family: var(--cp-font-mono);
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--cp-text);
      }

      .bars tr.clickable {
        cursor: pointer;
        transition: transform 0.16s ease;
      }
      .bars tr.clickable:hover .bar-label {
        color: var(--cp-primary);
      }
      .bars tr.clickable:hover .led.lit {
        transform: scaleY(1.12);
      }
      .bars tr.clickable:hover .bar-track {
        background: var(--cp-border);
      }
      .bars tr.clickable:focus-visible {
        outline: 2px solid var(--cp-border-focus);
        outline-offset: 2px;
      }

      @media (max-width: 480px) {
        .bar-label {
          max-width: 118px;
          font-size: 12px;
        }
        .leds {
          grid-template-columns: repeat(14, minmax(3px, 1fr));
          gap: 2px;
        }
        .led {
          height: 10px;
        }
      }
    `,
  ],
})
export class BarListComponent {
  private readonly router = inject(Router);

  readonly items = input.required<BarListItem[]>();
  readonly caption = input('Distribuição por categoria');
  readonly variant = input<'solid' | 'led'>('solid');

  private readonly max = computed(() => Math.max(1, ...this.items().map((item) => item.value)));

  protected widthOf(value: number): number {
    return value === 0 ? 0 : Math.max(2, (value / this.max()) * 100);
  }

  protected segmentsOf(value: number): boolean[] {
    const total = 14;
    const count = value <= 0 ? 0 : Math.max(1, Math.round((value / this.max()) * total));
    return Array.from({ length: total }, (_, idx) => idx < count);
  }

  protected ledClass(lit: boolean, tone?: BarListItem['tone']): string {
    return lit ? `led lit ${tone ?? 'primary'}` : 'led';
  }

  protected navigate(item: BarListItem): void {
    if (!item.link) {
      return;
    }
    void this.router.navigate([item.link], { queryParams: item.queryParams });
  }
}
