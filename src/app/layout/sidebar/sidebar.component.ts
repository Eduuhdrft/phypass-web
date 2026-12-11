import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { FinanceAccessService } from '../../core/auth/finance-access.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MotoIconComponent } from '../../shared/components/moto-icon/moto-icon.component';
import { NAV_ITEMS, NavItem } from '../nav-items';

/**
 * Barra lateral em pílulas IconBar: compacta no repouso (ícone isolado) com
 * expansão fluida do rótulo ao passar o mouse ou focar no desktop, e gaveta
 * completa no mobile.
 */
@Component({
  selector: 'cp-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent, MotoIconComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  private readonly financeAccess = inject(FinanceAccessService);

  readonly open = input(false);
  readonly close = output<void>();

  protected readonly workshopName = this.auth.workshopName;

  protected readonly items = computed<NavItem[]>(() =>
    NAV_ITEMS.filter((item) => {
      if (item.roles && !this.auth.hasAnyRole(...item.roles)) {
        return false;
      }
      return !item.finance || this.financeAccess.canSeeFinance() === true;
    }),
  );
}
