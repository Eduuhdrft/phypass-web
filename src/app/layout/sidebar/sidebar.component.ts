import { Component, computed, inject, input, output } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { FinanceAccessService } from '../../core/auth/finance-access.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { MotoIconComponent } from '../../shared/components/moto-icon/moto-icon.component';
import { NAV_ITEMS, NavItem } from '../nav-items';

/**
 * Rail lateral fino com ícones no desktop e gaveta completa com rótulos no mobile.
 */
@Component({
  selector: 'cp-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, MatTooltipModule, IconComponent, MotoIconComponent],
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
