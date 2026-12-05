import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

/** Uma linha do gráfico: rótulo, valor e se ela é ativa ou apenas contexto. */
export interface BarListItem {
  label: string;
  value: number;
  /** Linhas em contexto ficam em cinza; as ativas ficam na cor de destaque. */
  muted?: boolean;
  link?: string;
  queryParams?: Record<string, string | boolean | number>;
}

/**
 * Barras horizontais para comparar magnitude entre categorias nomeadas.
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
              <span class="bar-track" aria-hidden="true">
                <span
                  class="bar-fill"
                  [class.muted]="item.muted"
                  [style.width.%]="widthOf(item.value)"
                ></span>
              </span>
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
        padding-top: 8px;
      }
      .bar-label {
        font-size: 13px;
        font-weight: 400;
        color: var(--cp-text-secondary);
        text-align: left;
        padding-right: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 190px;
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
        border-radius: 4px;
        background: var(--cp-bg-hover);
        overflow: hidden;
      }
      .bar-fill {
        display: block;
        height: 100%;
        /* Ponta arredondada só do lado do dado; a base fica ancorada no zero. */
        border-radius: 0 4px 4px 0;
        background: var(--cp-primary);
        transition: width var(--cp-transition);
      }
      .bar-fill.muted {
        background: var(--cp-text-muted);
      }
      .bar-value {
        min-width: 2.5ch;
        text-align: right;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        color: var(--cp-text);
      }

      .bars tr.clickable {
        cursor: pointer;
      }
      .bars tr.clickable:hover .bar-label {
        color: var(--cp-primary);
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
          max-width: 120px;
        }
      }
    `,
  ],
})
export class BarListComponent {
  private readonly router = inject(Router);

  readonly items = input.required<BarListItem[]>();
  /** Descrição para leitor de tela; a tabela é invisível mas navegável. */
  readonly caption = input('Distribuição por categoria');

  /** Escala comum a todas as barras, para o comprimento ser comparável. */
  private readonly max = computed(() => Math.max(1, ...this.items().map((item) => item.value)));

  protected widthOf(value: number): number {
    return value === 0 ? 0 : Math.max(2, (value / this.max()) * 100);
  }

  protected navigate(item: BarListItem): void {
    if (!item.link) {
      return;
    }
    void this.router.navigate([item.link], { queryParams: item.queryParams });
  }
}
