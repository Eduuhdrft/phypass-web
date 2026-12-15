import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export type FixedExpenseActionMode = 'WAIVE' | 'PAUSE';

export interface FixedExpenseActionDialogData {
  mode: FixedExpenseActionMode;
  description: string;
  monthLabel: string;
  hasCurrentExpense: boolean;
}

export interface FixedExpenseActionDialogResult {
  reason?: string | null;
  removeCurrentMonth?: boolean;
}

@Component({
  selector: 'cp-fixed-expense-action-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule, FormsModule],
  template: `
    <div class="dialog-box">
      <div class="dialog-head">
        <div class="dialog-badge" [class.warn]="data.mode === 'WAIVE'" [class.danger]="data.mode === 'PAUSE'">
          <mat-icon aria-hidden="true">{{ data.mode === 'WAIVE' ? 'event_busy' : 'pause_circle' }}</mat-icon>
        </div>
        <div>
          <h2 class="dialog-title">
            {{ data.mode === 'WAIVE' ? 'Abonar neste mês' : 'Tirar dos custos fixos' }}
          </h2>
          <p class="dialog-sub">{{ data.description }}</p>
        </div>
      </div>

      @if (data.mode === 'WAIVE') {
        <p class="dialog-copy">
          O lançamento de <strong>{{ data.monthLabel }}</strong> será removido do caixa e do financeiro deste mês,
          mas o custo fixo continua ativo e volta automaticamente no próximo mês.
        </p>

        <div class="cp-field" style="margin-top: 14px; text-align: left;">
          <label class="cp-label" for="waive-reason">Motivo do abono (opcional)</label>
          <input
            id="waive-reason"
            type="text"
            class="cp-input"
            maxlength="300"
            [(ngModel)]="reason"
            placeholder="Ex.: Atendente desligado, licença ou desconto do mês"
          />
        </div>
      } @else {
        <p class="dialog-copy">
          Este custo fixo será pausado e <strong>não entrará nos próximos meses</strong> (ideal quando um
          funcionário sai ou um serviço é cancelado). O histórico de meses passados continua salvo.
        </p>

        @if (data.hasCurrentExpense) {
          <label class="check-row">
            <input type="checkbox" [(ngModel)]="removeCurrentMonth" />
            <span>Remover também o lançamento já criado em <strong>{{ data.monthLabel }}</strong></span>
          </label>
        }
      }

      <div class="dialog-actions">
        <button type="button" class="cp-btn cp-btn-ghost" (click)="close()">Cancelar</button>
        <button
          type="button"
          class="cp-btn"
          [class.cp-btn-danger]="data.mode === 'PAUSE'"
          [class.cp-btn-primary]="data.mode === 'WAIVE'"
          (click)="confirm()"
        >
          {{ data.mode === 'WAIVE' ? 'Confirmar abono' : 'Pausar custo fixo' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .dialog-box {
      padding: 24px;
      max-width: 440px;
      background: var(--cp-bg-card);
      color: var(--cp-text);
    }
    .dialog-head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
    }
    .dialog-badge {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .dialog-badge.warn {
      background: var(--cp-warning-bg);
      color: var(--cp-warning-fg);
    }
    .dialog-badge.danger {
      background: var(--cp-danger-bg);
      color: var(--cp-danger-fg);
    }
    .dialog-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--cp-text);
    }
    .dialog-sub {
      margin: 2px 0 0;
      font-size: 13px;
      font-weight: 600;
      color: var(--cp-text-secondary);
    }
    .dialog-copy {
      margin: 0;
      font-size: 13px;
      line-height: 1.55;
      color: var(--cp-text-secondary);
    }
    .check-row {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-top: 14px;
      padding: 12px;
      border: 1px solid var(--cp-border);
      border-radius: var(--cp-radius-sm);
      background: var(--cp-bg);
      font-size: 13px;
      color: var(--cp-text);
      cursor: pointer;
    }
    .check-row input {
      margin-top: 3px;
      accent-color: var(--cp-primary);
      width: 16px;
      height: 16px;
      flex-shrink: 0;
    }
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 20px;
    }
  `],
})
export class FixedExpenseActionDialogComponent {
  private readonly ref = inject(MatDialogRef<FixedExpenseActionDialogComponent>);
  protected readonly data = inject<FixedExpenseActionDialogData>(MAT_DIALOG_DATA);

  protected reason = '';
  protected removeCurrentMonth = true;

  protected close(): void {
    this.ref.close(undefined);
  }

  protected confirm(): void {
    this.ref.close({
      reason: this.reason.trim() || null,
      removeCurrentMonth: this.removeCurrentMonth,
    } satisfies FixedExpenseActionDialogResult);
  }
}
