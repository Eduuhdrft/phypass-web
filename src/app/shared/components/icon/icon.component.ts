import { Component, input } from '@angular/core';

/** Nomes do conjunto de ícones próprio do PhyPass. */
export type CpIconName =
  | 'gauge'
  | 'helmet'
  | 'moto'
  | 'clipboard'
  | 'wrench'
  | 'piston'
  | 'nut'
  | 'chart'
  | 'receipt'
  | 'team'
  | 'garage'
  | 'user'
  | 'chain'
  | 'spark'
  | 'calendar'
  | 'alert';

/**
 * Ícones de traço desenhados para o universo de oficina de motos.
 *
 * Todos no mesmo grid de 24px, traço de 1,6 e pontas arredondadas, para
 * conviverem lado a lado sem um parecer de outra família. Ficam como SVG no
 * template (nada de fonte externa ou innerHTML), o que mantém a CSP intacta.
 */
@Component({
  selector: 'cp-icon',
  standalone: true,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="stroke()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('gauge') {
          <path d="M3.5 16.5a8.5 8.5 0 1 1 17 0" />
          <path d="M12 16.5l4.2-5.2" />
          <circle cx="12" cy="16.5" r="1.3" />
          <path d="M6.2 11.2l1 .8M12 8v1.3M17.8 11.2l-1 .8" />
          <path d="M3.5 19.5h17" />
        }
        @case ('helmet') {
          <path d="M3.5 15.2C3.5 9.6 7.6 5.5 12.8 5.5c4.3 0 7.7 3.3 7.7 7.6v3.6a1.8 1.8 0 0 1-1.8 1.8H9.2z" />
          <path d="M11 10.6h9.4M11 10.6v4h9.5" />
          <path d="M5.2 17.4l2.6 1.1" />
        }
        @case ('moto') {
          <circle cx="5.5" cy="16" r="3.2" />
          <circle cx="18.5" cy="16" r="3.2" />
          <path d="M5.5 16l3.4-5.2h4.6l2 3.2" />
          <path d="M18.5 16l-3.3-8.5h2.6" />
          <path d="M8.9 10.8L7.6 8.5H5.2" />
          <path d="M10.4 16h4.1l1-2" />
        }
        @case ('clipboard') {
          <rect x="5" y="4.5" width="14" height="16" rx="2" />
          <path d="M9 4.5V3.6c0-.3.3-.6.6-.6h4.8c.3 0 .6.3.6.6v.9" />
          <path d="M8.5 10h7M8.5 13.5h7M8.5 17h4" />
        }
        @case ('wrench') {
          <path d="M14.6 6.4a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.4-3.4a5.6 5.6 0 0 1-7.4 7.4l-6.4 6.4a2 2 0 0 1-2.9-2.9l6.4-6.4a5.6 5.6 0 0 1 7.4-7.4z" />
        }
        @case ('piston') {
          <rect x="6.5" y="3" width="11" height="7" rx="1.6" />
          <path d="M6.5 5.8h11" />
          <path d="M10.2 10l.9 6.6M13.8 10l-.9 6.6" />
          <circle cx="12" cy="18.8" r="2.2" />
        }
        @case ('nut') {
          <path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z" />
          <circle cx="12" cy="12" r="3.2" />
        }
        @case ('chart') {
          <path d="M4 19.5h16" />
          <path d="M5 15.5l4-4 3 3 6.5-6.5" />
          <path d="M14.5 8h4v4" />
        }
        @case ('receipt') {
          <path d="M6 3h12v18l-2.4-1.6L13.2 21 12 20.2 10.8 21l-2.4-1.6L6 21z" />
          <path d="M9 8h6M9 11.5h6M9 15h3.5" />
        }
        @case ('team') {
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
          <circle cx="17" cy="9" r="2.3" />
          <path d="M15.6 14.1a4.5 4.5 0 0 1 5.4 4.4" />
        }
        @case ('garage') {
          <path d="M3 20.5V9.2L12 4l9 5.2v11.3" />
          <path d="M7 20.5v-7.5h10v7.5" />
          <path d="M7 16.2h10" />
        }
        @case ('user') {
          <circle cx="12" cy="8" r="3.6" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        }
        @case ('chain') {
          <rect x="2.8" y="8.5" width="9" height="7" rx="3.5" />
          <rect x="12.2" y="8.5" width="9" height="7" rx="3.5" />
          <circle cx="7.3" cy="12" r=".8" />
          <circle cx="16.7" cy="12" r=".8" />
        }
        @case ('spark') {
          <path d="M12 2.5v3" />
          <rect x="9.5" y="5.5" width="5" height="3" rx=".6" />
          <path d="M8.5 8.5h7l-.8 6.5H9.3z" />
          <path d="M10.5 15v3.5h3V15M12 18.5v2.5" />
        }
        @case ('calendar') {
          <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        }
        @case ('alert') {
          <path d="M12 4l9 15.5H3z" />
          <path d="M12 10v4M12 17v.01" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
      flex-shrink: 0;
    }
  `,
})
export class IconComponent {
  readonly name = input.required<CpIconName>();
  readonly size = input<number>(20);
  readonly stroke = input<number>(1.6);
}
