import { Component, input } from '@angular/core';

/**
 * Marca e silhueta de motocicleta para o PhyPass (nada de cara de bicicleta:
 * tanque esculpido, garfo dianteiro inclinado, escapamento e pneus largos).
 */
@Component({
  selector: 'cp-moto-icon',
  standalone: true,
  template: `
    @switch (name()) {
      @case ('brand') {
        <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="28" height="28" rx="6" stroke="currentColor" stroke-width="2" />
          <circle cx="9.2" cy="21" r="3.6" stroke="currentColor" stroke-width="2.1" />
          <circle cx="22.8" cy="21" r="3.6" stroke="currentColor" stroke-width="2.1" />
          <!-- Tanque, banco e balança -->
          <path
            d="M9.2 21L12.5 14.5H17.8L19.6 11.2H22.2M18.2 11.2L22.8 21"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <!-- Tanque + bloco do motor -->
          <path
            d="M12.2 14.5L15.4 11.8H19L17 15.2H13.5Z"
            fill="currentColor"
            fill-opacity="0.22"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
          <!-- Escapamento traseiro -->
          <path d="M9.5 21H15.5L17 18.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      }
      @default {
        <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="5.5" cy="16.5" r="3.2" stroke="currentColor" stroke-width="1.9" />
          <circle cx="18.5" cy="16.5" r="3.2" stroke="currentColor" stroke-width="1.9" />
          <path
            d="M5.5 16.5l3.3-5.4h4.7l1.8-3.1h2.4M15 8l3.5 8.5"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path d="M6 16.5h6.5l1.5-2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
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
