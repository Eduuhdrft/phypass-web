import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import {
  ACTIVE_WORK_ORDER_STATUSES,
  ALLOWED_NEXT_WORK_ORDER_STATUSES,
  QUOTE_STATUS_TONES,
  WORK_ORDER_STATUS_LABELS,
  WORK_ORDER_STATUS_TONES,
  WorkOrderStatus,
} from '../../core/models/enums.model';
import { WorkOrderSummary } from '../../core/models/work-order.model';
import { PlateComponent } from '../../shared/components/plate/plate.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

export interface KanbanMoveEvent {
  order: WorkOrderSummary;
  targetStatus: WorkOrderStatus;
}

/**
 * Quadro Kanban das ordens em andamento na oficina.
 *
 * Agrupa as 8 etapas ativas (Aberta até Finalizada), destaca colunas de
 * destino válidas ao arrastar e oferece atalho por menu para mover sem drag.
 */
@Component({
  selector: 'cp-work-order-kanban',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    DragDropModule,
    MatIconModule,
    MatMenuModule,
    PlateComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="board" cdkDropListGroup>
      @for (col of columns(); track col.status) {
        <section
          class="column"
          [class.valid-target]="draggingFrom() !== null && isValidTarget(col.status)"
          [class.dimmed-target]="draggingFrom() !== null && draggingFrom() !== col.status && !isValidTarget(col.status)"
        >
          <header class="col-head">
            <span class="col-title-wrap">
              <span class="col-dot" [class]="'tone-' + col.tone" aria-hidden="true"></span>
              <h2 class="col-title">{{ col.label }}</h2>
            </span>
            <span class="col-count">{{ col.orders.length }}</span>
          </header>

          <div
            class="col-body"
            cdkDropList
            [cdkDropListData]="col.status"
            (cdkDropListDropped)="onDrop($event)"
          >
            @for (order of col.orders; track order.id) {
              <article
                class="ticket"
                cdkDrag
                [cdkDragData]="order"
                [cdkDragDisabled]="busyId() === order.id"
                [class.busy]="busyId() === order.id"
                (cdkDragStarted)="draggingFrom.set(order.status)"
                (cdkDragEnded)="draggingFrom.set(null)"
                (click)="openOrder.emit(order)"
                tabindex="0"
                (keydown.enter)="openOrder.emit(order)"
                [attr.aria-label]="'OS #' + order.number + ' ' + order.vehiclePlate"
              >
                <div class="ticket-top">
                  <span class="ticket-num">#{{ order.number }}</span>
                  <cp-plate [plate]="order.vehiclePlate" size="sm" />
                  <button
                    type="button"
                    class="move-btn"
                    [matMenuTriggerFor]="moveMenu"
                    (click)="$event.stopPropagation()"
                    aria-label="Mover etapa"
                    title="Mover etapa"
                  >
                    <mat-icon aria-hidden="true">more_horiz</mat-icon>
                  </button>

                  <mat-menu #moveMenu="matMenu" xPosition="before">
                    @for (next of nextOptions(order.status); track next) {
                      <button
                        mat-menu-item
                        type="button"
                        (click)="moveOrder.emit({ order, targetStatus: next })"
                      >
                        <mat-icon aria-hidden="true">
                          {{ next === 'DELIVERED' ? 'local_shipping' : next === 'CANCELED' ? 'cancel' : 'arrow_forward' }}
                        </mat-icon>
                        <span>{{ statusLabel(next) }}</span>
                      </button>
                    }
                  </mat-menu>
                </div>

                <div style="display: flex; align-items: center; gap: 8px;">
                  @if (order.vehicleCoverPhotoUrl) {
                    <img
                      [src]="order.vehicleCoverPhotoUrl"
                      [alt]="order.vehicleDescription"
                      style="width: 44px; height: 36px; border-radius: 4px; object-fit: cover; border: 1px solid var(--cp-border); flex-shrink: 0;"
                    />
                  }
                  <div style="min-width: 0;">
                    <div class="ticket-moto">{{ order.vehicleDescription }}</div>
                    <div class="ticket-customer">{{ order.customerName }}</div>
                  </div>
                </div>

                @if (order.quoteStatus === 'PENDING' || order.quoteStatus === 'REJECTED') {
                  <div class="ticket-quote">
                    <cp-status-badge
                      [label]="'Orçamento: ' + order.quoteStatusLabel"
                      [tone]="quoteTone[order.quoteStatus]"
                    />
                  </div>
                }

                <footer class="ticket-foot">
                  <span class="ticket-mech">
                    <mat-icon aria-hidden="true">engineering</mat-icon>
                    {{ order.assignedMechanicName || 'Sem mecânico' }}
                  </span>
                  <span class="ticket-meta">
                    @if (order.totalAmount != null) {
                      <span class="ticket-amount">{{ order.totalAmount | currency: 'BRL' : 'symbol' : '1.0-0' }}</span>
                    } @else if (order.estimatedDeliveryDate) {
                      <span class="ticket-date">{{ order.estimatedDeliveryDate | date: 'dd/MM' }}</span>
                    }
                  </span>
                </footer>

                @if (order.status === 'FINISHED') {
                  <button
                    type="button"
                    class="deliver-chip"
                    [disabled]="busyId() === order.id"
                    (click)="moveOrder.emit({ order, targetStatus: 'DELIVERED' }); $event.stopPropagation()"
                  >
                    Marcar como entregue →
                  </button>
                }
              </article>
            } @empty {
              <div class="col-empty">Nenhuma OS aqui</div>
            }
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .board {
      display: flex;
      gap: 12px;
      overflow-x: auto;
      padding-bottom: 12px;
      align-items: flex-start;
      -webkit-overflow-scrolling: touch;
    }

    .column {
      flex: 0 0 264px;
      display: flex;
      flex-direction: column;
      background: var(--cp-bg-card);
      border: 1px solid var(--cp-border);
      border-radius: var(--cp-radius);
      min-height: 420px;
      transition: border-color var(--cp-transition), opacity var(--cp-transition);
    }

    @media (max-width: 600px) {
      .board {
        scroll-snap-type: x mandatory;
        scroll-padding-inline: 2px;
        gap: 10px;
      }
      .column {
        flex: 0 0 calc(100vw - 56px);
        max-width: 316px;
        min-height: 360px;
        scroll-snap-align: start;
      }
    }

    .column.valid-target {
      border-color: var(--cp-primary);
      border-style: dashed;
    }

    .column.dimmed-target {
      opacity: 0.55;
    }

    .col-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 12px 10px;
      border-bottom: 1px solid var(--cp-border);
    }

    .col-title-wrap {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }

    .col-dot {
      width: 8px;
      height: 8px;
      border-radius: 2px;
      flex-shrink: 0;
      background: var(--cp-text-muted);
    }
    .col-dot.tone-waiting {
      background: var(--cp-warning);
    }
    .col-dot.tone-progress {
      background: var(--cp-primary);
    }
    .col-dot.tone-done {
      background: var(--cp-success);
    }

    .col-title {
      font-size: 13px;
      font-weight: 700;
      color: var(--cp-text);
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .col-count {
      font-family: var(--cp-font-mono);
      font-size: 12px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: var(--cp-radius-sm);
      background: var(--cp-bg);
      border: 1px solid var(--cp-border);
      color: var(--cp-text-secondary);
      flex-shrink: 0;
    }

    .col-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      min-height: 360px;
    }

    .col-empty {
      margin: auto;
      padding: 24px 12px;
      text-align: center;
      font-size: 12px;
      color: var(--cp-text-muted);
    }

    .ticket {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 11px 12px;
      background: var(--cp-bg);
      border: 1px solid var(--cp-border);
      border-radius: var(--cp-radius-sm);
      cursor: grab;
      transition: border-color var(--cp-transition), background-color var(--cp-transition);
    }
    .ticket:hover {
      border-color: var(--cp-primary);
    }
    .ticket:focus-visible {
      outline: 2px solid var(--cp-border-focus);
      outline-offset: 2px;
    }
    .ticket.busy {
      opacity: 0.55;
      pointer-events: none;
    }

    .ticket-top {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .ticket-num {
      font-family: var(--cp-font-mono);
      font-size: 12px;
      font-weight: 700;
      color: var(--cp-primary);
    }

    .move-btn {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border: none;
      border-radius: var(--cp-radius-sm);
      background: transparent;
      color: var(--cp-text-muted);
      cursor: pointer;
    }
    .move-btn:hover {
      background: var(--cp-bg-hover);
      color: var(--cp-text);
    }
    .move-btn mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .ticket-moto {
      font-size: 13px;
      font-weight: 600;
      color: var(--cp-text);
      line-height: 1.25;
    }

    .ticket-customer {
      font-size: 12px;
      color: var(--cp-text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ticket-quote {
      margin-top: 2px;
    }

    .ticket-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: 4px;
      padding-top: 7px;
      border-top: 1px dashed var(--cp-border);
      font-size: 11px;
      color: var(--cp-text-secondary);
    }

    .ticket-mech {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .ticket-mech mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }

    .ticket-amount,
    .ticket-date {
      font-family: var(--cp-font-mono);
      font-weight: 700;
      color: var(--cp-text);
      white-space: nowrap;
    }

    .deliver-chip {
      margin-top: 2px;
      padding: 6px 8px;
      border: 1px solid var(--cp-success);
      border-radius: var(--cp-radius-sm);
      background: var(--cp-success-bg);
      color: var(--cp-success-fg);
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
    }
    .deliver-chip:hover {
      filter: brightness(0.96);
    }

    .cdk-drag-preview {
      box-shadow: var(--cp-shadow-lg);
      border-color: var(--cp-primary);
    }
    .cdk-drag-placeholder {
      opacity: 0.35;
    }
  `,
})
export class WorkOrderKanbanComponent {
  readonly orders = input.required<WorkOrderSummary[]>();
  readonly busyId = input<string | null>(null);

  readonly openOrder = output<WorkOrderSummary>();
  readonly moveOrder = output<KanbanMoveEvent>();

  protected readonly draggingFrom = signal<WorkOrderStatus | null>(null);
  protected readonly quoteTone = QUOTE_STATUS_TONES;

  protected readonly columns = computed(() =>
    ACTIVE_WORK_ORDER_STATUSES.map((status) => ({
      status,
      label: WORK_ORDER_STATUS_LABELS[status],
      tone: WORK_ORDER_STATUS_TONES[status],
      orders: this.orders().filter((order) => order.status === status),
    })),
  );

  protected isValidTarget(target: WorkOrderStatus): boolean {
    const from = this.draggingFrom();
    return from !== null && ALLOWED_NEXT_WORK_ORDER_STATUSES[from].includes(target);
  }

  protected nextOptions(status: WorkOrderStatus): WorkOrderStatus[] {
    return ALLOWED_NEXT_WORK_ORDER_STATUSES[status];
  }

  protected statusLabel(status: WorkOrderStatus): string {
    return WORK_ORDER_STATUS_LABELS[status];
  }

  protected onDrop(event: CdkDragDrop<WorkOrderStatus>): void {
    const targetStatus = event.container.data;
    const order = event.item.data as WorkOrderSummary;
    this.draggingFrom.set(null);

    if (!order || order.status === targetStatus) {
      return;
    }
    this.moveOrder.emit({ order, targetStatus });
  }
}
