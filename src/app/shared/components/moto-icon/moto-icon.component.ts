import { Component, input } from '@angular/core';

/**
 * Ícones SVG autorais para o universo de oficinas de motos e motopeças.
 */
@Component({
  selector: 'cp-moto-icon',
  standalone: true,
  template: `
    @switch (name()) {
      @case ('brand') {
        <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="24" height="24" rx="7" stroke="currentColor" stroke-width="2" />
          <circle cx="9.2" cy="18.2" r="3.2" stroke="currentColor" stroke-width="1.8" />
          <circle cx="19.3" cy="18.2" r="3.2" stroke="currentColor" stroke-width="1.8" />
          <path d="M9.2 18.2L12.6 12.2H16.6L19.3 18.2M12.6 12.2L11 9.5H8.5M15.4 10.2H18.4L19.6 12.5"
                stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      }
      @default {
        <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="5.5" cy="16.5" r="3" stroke="currentColor" stroke-width="1.75" />
          <circle cx="18.5" cy="16.5" r="3" stroke="currentColor" stroke-width="1.75" />
          <path d="M5.5 16.5L9.5 10.5H14L18.5 16.5M9.5 10.5L8 7.5H5.5M13 8.5H16.5L18 11"
                stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
  `,
})
export class MotoIconComponent {
  readonly name = input<'brand' | 'moto'>('moto');
  readonly size = input<number>(24);
}
