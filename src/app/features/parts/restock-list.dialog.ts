import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { PartApi } from '../../core/api/part.api';
import { PartResponse } from '../../core/models/part.model';
import { SnackbarService } from '../../core/services/snackbar.service';

interface RestockItem {
  part: PartResponse;
  buyQuantity: number;
}

@Component({
  selector: 'cp-restock-list-dialog',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Lista de compras (Estoque mínimo)</h2>

    <mat-dialog-content>
      @if (loading()) {
        <p class="restock-empty">Carregando itens abaixo do mínimo...</p>
      } @else if (items().length === 0) {
        <p class="restock-empty">Nenhuma peça está zerada ou abaixo do estoque mínimo.</p>
      } @else {
        <p class="restock-hint">
          {{ items().length }} {{ items().length === 1 ? 'peça precisa' : 'peças precisam' }} de reposição. Ajuste as quantidades e copie para enviar ao fornecedor.
        </p>

        <div class="restock-list">
          @for (item of items(); track item.part.id) {
            <div class="restock-row">
              <div class="restock-thumb">
                @if (item.part.imageUrl) {
                  <img [src]="item.part.imageUrl" [alt]="item.part.name" />
                } @else {
                  <mat-icon aria-hidden="true">inventory_2</mat-icon>
                }
              </div>
              <div class="restock-info">
                <strong>{{ item.part.name }}</strong>
                <span>
                  Atual: <strong>{{ item.part.stockQuantity }}</strong> · Mín.: {{ item.part.minimumStock }}
                  @if (item.part.code) { · Cód: {{ item.part.code }} }
                </span>
              </div>
              <div class="restock-qty">
                <label class="cp-visually-hidden" [for]="'buy-' + item.part.id">Comprar</label>
                <input
                  [id]="'buy-' + item.part.id"
                  type="number"
                  min="0"
                  step="1"
                  class="cp-input buy-input"
                  [ngModel]="item.buyQuantity"
                  (ngModelChange)="setQty(item.part.id, $event)"
                />
              </div>
            </div>
          }
        </div>

        <div class="restock-total">
          <span>Custo estimado da reposição</span>
          <strong>{{ estimatedTotal() | currency: 'BRL' : 'symbol' : '1.2-2' }}</strong>
        </div>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button type="button" class="cp-btn cp-btn-ghost" (click)="close()">Fechar</button>
      @if (items().length > 0) {
        <button type="button" class="cp-btn cp-btn-primary" (click)="copyForWhatsApp()">
          <mat-icon aria-hidden="true">content_copy</mat-icon>
          Copiar para WhatsApp
        </button>
      }
    </mat-dialog-actions>
  `,
  styles: `
    .restock-hint {
      font-size: 13px;
      color: var(--cp-text-secondary);
      margin: 0 0 12px;
    }

    .restock-empty {
      padding: 20px;
      text-align: center;
      color: var(--cp-text-secondary);
      font-size: 14px;
    }

    .restock-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 360px;
      overflow-y: auto;
      margin-bottom: 12px;
    }

    .restock-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 1px solid var(--cp-border);
      border-radius: 10px;
    }

    .restock-thumb {
      width: 38px;
      height: 38px;
      border-radius: 8px;
      border: 1px solid var(--cp-border);
      background: var(--cp-bg-subtle);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
      color: var(--cp-text-secondary);
    }

    .restock-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .restock-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      font-size: 13px;
    }

    .restock-info span {
      font-size: 12px;
      color: var(--cp-text-secondary);
    }

    .buy-input {
      width: 68px;
      text-align: center;
      padding: 6px 8px;
    }

    .restock-total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      border-radius: 10px;
      background: var(--cp-bg-subtle);
      font-size: 14px;
    }
  `,
})
export class RestockListDialog {
  private readonly partApi = inject(PartApi);
  private readonly dialogRef = inject(MatDialogRef<RestockListDialog>);
  private readonly snackbar = inject(SnackbarService);

  protected readonly loading = signal(true);
  protected readonly items = signal<RestockItem[]>([]);

  protected readonly estimatedTotal = computed(() =>
    this.items().reduce(
      (sum, item) => sum + item.buyQuantity * (item.part.costPrice ?? 0),
      0,
    ),
  );

  constructor() {
    this.partApi
      .list({ lowStock: true, active: true, size: 200, sort: 'stockQuantity,asc' })
      .subscribe({
        next: (page) => {
          this.items.set(
            page.content.map((part) => ({
              part,
              buyQuantity: Math.max(part.minimumStock * 2 - part.stockQuantity, 1),
            })),
          );
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.snackbar.error('Não foi possível carregar a lista de compras.');
        },
      });
  }

  protected setQty(partId: string, value: number): void {
    const qty = Math.max(0, Number(value) || 0);
    this.items.update((list) =>
      list.map((i) => (i.part.id === partId ? { ...i, buyQuantity: qty } : i)),
    );
  }

  protected async copyForWhatsApp(): Promise<void> {
    const lines = this.items()
      .filter((i) => i.buyQuantity > 0)
      .map((i) => {
        const code = i.part.code ? ` (Cód: ${i.part.code})` : '';
        const brand = i.part.manufacturer ? ` - ${i.part.manufacturer}` : '';
        return `• ${i.buyQuantity}x ${i.part.name}${brand}${code}`;
      });

    if (lines.length === 0) {
      this.snackbar.error('Informe quantidade maior que zero em ao menos um item.');
      return;
    }

    const text = `*Lista de Cotação / Reposição*\n\n${lines.join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      this.snackbar.success('Lista copiada! Agora é só colar no WhatsApp do fornecedor.');
    } catch {
      this.snackbar.error('Não foi possível copiar automaticamente.');
    }
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
