import { Component, computed, input } from '@angular/core';

/**
 * Placa no padrão Mercosul.
 *
 * Na oficina a moto é reconhecida pela placa antes do nome do dono, então ela
 * aparece como objeto (faixa azul, letra de placa) e não como texto solto.
 * Placas no formato antigo (ABC1234) ganham o hífen; Mercosul (ABC1D23) não.
 */
@Component({
  selector: 'cp-plate',
  standalone: true,
  template: `
    <span class="plate" [class.sm]="size() === 'sm'" [attr.aria-label]="'Placa ' + text()">
      <span class="strip" aria-hidden="true"><span>BRASIL</span></span>
      <span class="code">{{ text() }}</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      vertical-align: middle;
    }
    .plate {
      display: inline-flex;
      flex-direction: column;
      min-width: 84px;
      border: 1.5px solid #1F2329;
      border-radius: 4px;
      background: #FFFFFF;
      overflow: hidden;
      line-height: 1;
    }
    .strip {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 7px;
      background: #1D4ED8;
    }
    .strip span {
      font-family: var(--cp-font-sans);
      font-size: 5px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #FFFFFF;
    }
    .code {
      padding: 3px 8px 4px;
      font-family: var(--cp-font-mono);
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #111318;
      text-align: center;
      white-space: nowrap;
    }
    .plate.sm {
      min-width: 70px;
    }
    .plate.sm .strip {
      height: 5px;
    }
    .plate.sm .strip span {
      display: none;
    }
    .plate.sm .code {
      padding: 2px 6px 3px;
      font-size: 12px;
    }
  `,
})
export class PlateComponent {
  readonly plate = input<string | null | undefined>('');
  readonly size = input<'sm' | 'md'>('md');

  protected readonly text = computed(() => {
    const raw = (this.plate() ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    // Formato antigo: 3 letras + 4 números.
    if (/^[A-Z]{3}[0-9]{4}$/.test(raw)) {
      return `${raw.slice(0, 3)}-${raw.slice(3)}`;
    }
    return raw || '—';
  });
}
