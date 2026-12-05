import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { EmployeeApi } from '../../core/api/employee.api';
import { WorkOrderApi } from '../../core/api/work-order.api';
import { apiErrorMessage } from '../../core/http/api-error.util';
import { PageResponse, emptyPage } from '../../core/models/common.model';
import { EmployeeResponse } from '../../core/models/employee.model';
import {
  ALLOWED_NEXT_WORK_ORDER_STATUSES,
  QUOTE_STATUS_TONES,
  WORK_ORDER_STATUS_FLOW,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_TONES,
  WorkOrderStatus,
  isFinalStatus,
} from '../../core/models/enums.model';
import { WorkOrderQuery, WorkOrderSummary } from '../../core/models/work-order.model';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { SnackbarService } from '../../core/services/snackbar.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { PaginatorComponent } from '../../shared/components/paginator/paginator.component';
import { PlateComponent } from '../../shared/components/plate/plate.component';
import { SearchInputComponent } from '../../shared/components/search-input/search-input.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { KanbanMoveEvent, WorkOrderKanbanComponent } from './work-order-kanban.component';

type OrdersViewMode = 'list' | 'board';

/** Ordens de serviço da oficina, com alternância entre Lista e Quadro Kanban. */
@Component({
  selector: 'cp-work-order-list-page',
  standalone: true,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    MatIconModule,
    PageHeaderComponent,
    SearchInputComponent,
    PaginatorComponent,
    EmptyStateComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    PlateComponent,
    WorkOrderKanbanComponent,
  ],
  templateUrl: './work-order-list.page.html',
  styleUrls: ['../_shared/list-page.css', './work-order-list.page.css'],
})
export class WorkOrderListPage {
  private readonly api = inject(WorkOrderApi);
  private readonly employeeApi = inject(EmployeeApi);
  private readonly realtime = inject(RealtimeService);
  private readonly snackbar = inject(SnackbarService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly statuses = WORK_ORDER_STATUS_FLOW.map((value) => ({
    value,
    label: WORK_ORDER_STATUS_LABELS[value],
  }));

  protected readonly viewMode = signal<OrdersViewMode>('list');
  protected readonly mechanics = signal<EmployeeResponse[]>([]);
  protected readonly page = signal<PageResponse<WorkOrderSummary>>(emptyPage());
  protected readonly loading = signal(true);
  protected readonly movingId = signal<string | null>(null);
  protected readonly query = signal<WorkOrderQuery>({
    page: 0,
    size: 20,
    sort: 'openedAt,desc',
    q: '',
    status: null,
    mechanicId: null,
  });

  /** No quadro Kanban ficam só as etapas ativas na oficina. */
  protected readonly boardOrders = computed(() =>
    this.page().content.filter((order) => !isFinalStatus(order.status)),
  );

  protected readonly statusTone = WORK_ORDER_STATUS_TONES;
  protected readonly quoteTone = QUOTE_STATUS_TONES;

  constructor() {
    const initialStatus = this.route.snapshot.queryParamMap.get('status') as WorkOrderStatus | null;
    const savedView = localStorage.getItem('phypass-orders-view') as OrdersViewMode | null;

    if (initialStatus && initialStatus in WORK_ORDER_STATUS_LABELS) {
      this.viewMode.set('list');
      this.query.update((current) => ({ ...current, status: initialStatus }));
    } else if (savedView === 'board' || savedView === 'list') {
      this.viewMode.set(savedView);
    }

    this.load();
    this.employeeApi.mechanics().subscribe({
      next: (list) => this.mechanics.set(list),
      error: () => this.mechanics.set([]),
    });

    this.realtime.events.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento.type === 'WORK_ORDER_CHANGED' || evento.type === 'QUOTE_DECIDED') {
        this.load({ silent: true });
      }
    });
  }

  protected setViewMode(mode: OrdersViewMode): void {
    if (this.viewMode() === mode) {
      return;
    }
    this.viewMode.set(mode);
    localStorage.setItem('phypass-orders-view', mode);
    this.query.update((current) => ({
      ...current,
      page: 0,
      status: mode === 'board' ? null : current.status,
    }));
    this.load();
  }

  protected load(options: { silent?: boolean } = {}): void {
    if (!options.silent) {
      this.loading.set(true);
    }

    const activeQuery: WorkOrderQuery =
      this.viewMode() === 'board'
        ? { ...this.query(), page: 0, size: 100, status: null }
        : { ...this.query(), size: 20 };

    this.api.list(activeQuery).subscribe({
      next: (result) => {
        this.page.set(result);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected onSearch(term: string): void {
    this.query.update((current) => ({ ...current, q: term, page: 0 }));
    this.load();
  }

  protected onStatusFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as WorkOrderStatus | '';
    this.query.update((current) => ({ ...current, status: value || null, page: 0 }));
    this.load();
  }

  protected onMechanicFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.query.update((current) => ({ ...current, mechanicId: value || null, page: 0 }));
    this.load();
  }

  protected onPageChange(page: number): void {
    this.query.update((current) => ({ ...current, page }));
    this.load();
  }

  protected open(order: WorkOrderSummary): void {
    void this.router.navigate(['/ordens', order.id]);
  }

  protected onKanbanMove({ order, targetStatus }: KanbanMoveEvent): void {
    const allowed = ALLOWED_NEXT_WORK_ORDER_STATUSES[order.status];
    if (!allowed.includes(targetStatus)) {
      const nextLabels = allowed.map((s) => WORK_ORDER_STATUS_LABELS[s]).join(', ');
      this.snackbar.warning(
        `Não dá para ir direto de ${order.statusLabel} para ${WORK_ORDER_STATUS_LABELS[targetStatus]}. Permitido: ${nextLabels}.`,
      );
      return;
    }

    if (targetStatus === 'DELIVERED') {
      this.dialog
        .open(ConfirmDialogComponent, {
          data: {
            title: `Entregar OS #${order.number}?`,
            message: `Confirma a entrega da moto (${order.vehiclePlate}) para ${order.customerName}?`,
            confirmText: 'Confirmar entrega',
            cancelText: 'Voltar',
            type: 'info',
          },
        })
        .afterClosed()
        .subscribe((ok) => {
          if (!ok) {
            return;
          }
          this.executeMove(order.id, targetStatus);
        });
      return;
    }

    this.executeMove(order.id, targetStatus);
  }

  private executeMove(orderId: string, targetStatus: WorkOrderStatus): void {
    this.movingId.set(orderId);
    const req$ =
      targetStatus === 'DELIVERED'
        ? this.api.deliver(orderId)
        : targetStatus === 'CANCELED'
          ? this.api.cancel(orderId)
          : this.api.changeStatus(orderId, { status: targetStatus });

    req$.subscribe({
      next: (updated) => {
        this.movingId.set(null);
        this.page.update((current) => ({
          ...current,
          content: current.content.map((item) =>
            item.id === orderId
              ? { ...item, status: updated.status, statusLabel: updated.statusLabel }
              : item,
          ),
        }));
        this.snackbar.success(`OS #${updated.number} movida para ${updated.statusLabel}.`);
      },
      error: (err: unknown) => {
        this.movingId.set(null);
        this.snackbar.error(apiErrorMessage(err));
        this.load({ silent: true });
      },
    });
  }
}
