import { Component, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { SnackbarService } from '../../core/services/snackbar.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

/** Moldura das telas autenticadas: navegação lateral, barra superior e atalhos. */
@Component({
  selector: 'cp-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
})
export class ShellComponent {
  private readonly realtime = inject(RealtimeService);
  private readonly snackbar = inject(SnackbarService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly sidebarOpen = signal(false);
  protected readonly shortcutsOpen = signal(false);

  constructor() {
    this.realtime.events.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento.type !== 'LOW_STOCK' || !this.auth.hasAnyRole('OWNER', 'MANAGER')) {
        return;
      }

      this.snackbar.warning(
        `Estoque baixo: ${evento.partName} está com ${evento.stockQuantity} (mínimo ${evento.minimumStock}).`,
      );
    });
  }

  protected toggleSidebar(): void {
    this.sidebarOpen.update((open) => !open);
  }

  protected closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  protected toggleShortcuts(): void {
    this.shortcutsOpen.update((open) => !open);
  }

  protected closeShortcuts(): void {
    this.shortcutsOpen.set(false);
  }

  @HostListener('document:keydown', ['$event'])
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeSidebar();
      this.closeShortcuts();
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey || this.isTypingTarget(event.target)) {
      return;
    }

    if (event.key === '/') {
      const search = document.querySelector<HTMLInputElement>('main input[type="search"], main .cp-search-focus');
      if (search) {
        event.preventDefault();
        search.focus();
        search.select();
      } else {
        event.preventDefault();
        void this.router.navigate(['/ordens']).then(() => {
          setTimeout(() => document.querySelector<HTMLInputElement>('main input[type="search"]')?.focus(), 80);
        });
      }
      return;
    }

    if (event.key === 'n' || event.key === 'N') {
      event.preventDefault();
      void this.router.navigate(['/ordens/nova']);
      return;
    }

    if (event.key === '?') {
      event.preventDefault();
      this.toggleShortcuts();
    }
  }

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }
}
