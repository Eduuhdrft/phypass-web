import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { DashboardApi } from '../../core/api/dashboard.api';
import { AuthService } from '../../core/auth/auth.service';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { DashboardResponse } from '../../core/models/dashboard.model';
import { WORK_ORDER_STATUS_TONES, WorkOrderStatus, isFinalStatus } from '../../core/models/enums.model';
import { BarListComponent, BarListItem } from '../../shared/components/bar-list/bar-list.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PlateComponent } from '../../shared/components/plate/plate.component';
import { RevenueGaugeComponent } from '../../shared/components/revenue-gauge/revenue-gauge.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatTileComponent } from '../../shared/components/stat-tile/stat-tile.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

/**
 * Painel operacional da oficina: mostrador de faturamento (conta-giros),
 * barras LED por etapa de OS e fila de motos com placa Mercosul.
 */
@Component({
  selector: 'cp-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    MatIconModule,
    PageHeaderComponent,
    StatTileComponent,
    StatusBadgeComponent,
    BarListComponent,
    RevenueGaugeComponent,
    PlateComponent,
    IconComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.css',
})
export class DashboardPage {
  private readonly api = inject(DashboardApi);
  private readonly auth = inject(AuthService);
  private readonly realtime = inject(RealtimeService);

  protected readonly data = signal<DashboardResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);

  protected readonly firstName = computed(() => this.auth.user()?.firstName ?? '');

  protected readonly todayLabel = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  protected readonly statusBars = computed<BarListItem[]>(
    () =>
      this.data()
        ?.ordersByStatus.filter((entry) => !isFinalStatus(entry.status))
        .map((entry) => ({
          label: entry.label,
          value: entry.count,
          tone: this.ledToneOf(entry.status),
          link: '/ordens',
          queryParams: { status: entry.status },
        })) ?? [],
  );

  protected readonly closedSummary = computed(() => {
    const entries = this.data()?.ordersByStatus ?? [];
    const find = (status: string) => entries.find((entry) => entry.status === status)?.count ?? 0;
    return { delivered: find('DELIVERED'), canceled: find('CANCELED') };
  });

  protected readonly topServiceBars = computed<BarListItem[]>(
    () =>
      this.data()?.topServices.map((service) => ({
        label: service.description,
        value: service.count,
      })) ?? [],
  );

  protected readonly hasAnyOrder = computed(() =>
    this.statusBars().some((bar) => bar.value > 0),
  );

  constructor() {
    this.load();

    this.realtime.events.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento.type === 'WORK_ORDER_CHANGED' || evento.type === 'QUOTE_DECIDED') {
        this.load({ silencioso: true });
      }
    });
  }

  protected load(opcoes: { silencioso?: boolean } = {}): void {
    if (!opcoes.silencioso) {
      this.loading.set(true);
    }
    this.failed.set(false);

    this.api.load().subscribe({
      next: (response) => {
        this.data.set(response);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  protected toneOf(status: WorkOrderStatus) {
    return WORK_ORDER_STATUS_TONES[status];
  }

  private ledToneOf(status: WorkOrderStatus): BarListItem['tone'] {
    if (status === 'FINISHED') {
      return 'green';
    }
    if (status === 'WAITING_DIAGNOSIS' || status === 'WAITING_APPROVAL' || status === 'WAITING_PARTS') {
      return 'amber';
    }
    return 'primary';
  }
}
