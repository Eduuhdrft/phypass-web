import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import {
  CounterSaleApi,
  PAYMENT_METHOD_OPTIONS,
  PaymentMethod,
} from '../../core/api/counter-sale.api';
import { PartApi } from '../../core/api/part.api';
import { apiErrorMessage } from '../../core/http/api-error.util';
import { PartResponse } from '../../core/models/part.model';
import { SnackbarService } from '../../core/services/snackbar.service';
import { BarcodeScannerDialog } from '../../shared/components/barcode-scanner/barcode-scanner.dialog';

interface CartItem {
  part: PartResponse;
  quantity: number;
  unitPrice: number;
}

@Component({
  selector: 'cp-counter-sale-dialog',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Venda rápida de balcão</h2>

    <mat-dialog-content>
      <div class="pdv-search-row">
        <input
          type="text"
          class="cp-input"
          [(ngModel)]="searchTerm"
          (keydown.enter)="onEnterSearch()"
          (ngModelChange)="onSearchInput($event)"
          placeholder="Bipe o código (USB + Enter) ou busque por nome / moto..."
        />
        <button type="button" class="cp-btn cp-btn-ghost" (click)="scanCamera()" aria-label="Ler câmera">
          <mat-icon aria-hidden="true">qr_code_scanner</mat-icon>
          Câmera
        </button>
      </div>

      @if (searchResults().length > 0) {
        <div class="pdv-results">
          @for (part of searchResults(); track part.id) {
            <button type="button" class="pdv-result-item" (click)="addPart(part)">
              <div class="pdv-thumb">
                @if (part.imageUrl) {
                  <img [src]="part.imageUrl" [alt]="part.name" />
                } @else {
                  <mat-icon aria-hidden="true">inventory_2</mat-icon>
                }
              </div>
              <div class="pdv-result-info">
                <strong>{{ part.name }}</strong>
                <span>
                  {{ part.code || 'Sem código' }} · Estoque: {{ part.stockQuantity }}
                  @if (part.compatibility) { · {{ part.compatibility }} }
                </span>
              </div>
              <span class="pdv-result-price">
                {{ part.salePrice != null ? (part.salePrice | currency: 'BRL' : 'symbol' : '1.2-2') : '—' }}
              </span>
            </button>
          }
        </div>
      }

      @if (cart().length === 0) {
        <p class="pdv-empty">Bipe ou selecione as peças para iniciar a venda.</p>
      } @else {
        <div class="pdv-cart">
          @for (item of cart(); track item.part.id) {
            <div class="pdv-cart-row">
              <div class="pdv-thumb">
                @if (item.part.imageUrl) {
                  <img [src]="item.part.imageUrl" [alt]="item.part.name" />
                } @else {
                  <mat-icon aria-hidden="true">inventory_2</mat-icon>
                }
              </div>
              <div class="pdv-cart-info">
                <strong>{{ item.part.name }}</strong>
                <span>Disp.: {{ item.part.stockQuantity }}</span>
              </div>
              <div class="pdv-qty">
                <button type="button" class="icon-btn" (click)="changeQty(item.part.id, -1)" aria-label="Diminuir">
                  <mat-icon aria-hidden="true">remove</mat-icon>
                </button>
                <input
                  type="number"
                  min="1"
                  [max]="item.part.stockQuantity"
                  class="cp-input qty-input"
                  [ngModel]="item.quantity"
                  (ngModelChange)="setQty(item.part.id, $event)"
                />
                <button type="button" class="icon-btn" (click)="changeQty(item.part.id, 1)" aria-label="Aumentar">
                  <mat-icon aria-hidden="true">add</mat-icon>
                </button>
              </div>
              <div class="pdv-price">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  class="cp-input price-input"
                  [ngModel]="item.unitPrice"
                  (ngModelChange)="setPrice(item.part.id, $event)"
                  aria-label="Preço unitário"
                />
              </div>
              <button type="button" class="icon-btn danger" (click)="removePart(item.part.id)" aria-label="Remover">
                <mat-icon aria-hidden="true">delete_outline</mat-icon>
              </button>
            </div>
          }
        </div>
      }

      <div class="pdv-checkout-grid">
        <div class="cp-field">
          <label class="cp-label" for="pdv-payment">Forma de pagamento</label>
          <select id="pdv-payment" class="cp-select" [(ngModel)]="paymentMethod">
            @for (opt of paymentOptions; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div class="cp-field">
          <label class="cp-label" for="pdv-customer">Cliente (opcional)</label>
          <input id="pdv-customer" type="text" class="cp-input" [(ngModel)]="customerName" placeholder="Balcão" />
        </div>
      </div>

      <div class="pdv-total-bar">
        <span>Total da venda</span>
        <strong>{{ total() | currency: 'BRL' : 'symbol' : '1.2-2' }}</strong>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button type="button" class="cp-btn cp-btn-ghost" (click)="close()">Cancelar</button>
      <button type="button" class="cp-btn cp-btn-primary" [disabled]="cart().length === 0 || saving()" (click)="submit()">
        {{ saving() ? 'Finalizando...' : 'Finalizar venda' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .pdv-search-row {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
    }

    .pdv-results {
      border: 1px solid var(--cp-border);
      border-radius: 10px;
      max-height: 190px;
      overflow-y: auto;
      margin-bottom: 12px;
      background: var(--cp-bg-card);
    }

    .pdv-result-item {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: none;
      border-bottom: 1px solid var(--cp-border);
      background: transparent;
      text-align: left;
      cursor: pointer;
      color: var(--cp-text);
    }

    .pdv-result-item:last-child {
      border-bottom: none;
    }

    .pdv-result-item:hover {
      background: var(--cp-bg-subtle);
    }

    .pdv-result-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      font-size: 13px;
    }

    .pdv-result-info span {
      font-size: 12px;
      color: var(--cp-text-secondary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .pdv-result-price {
      font-weight: 600;
      font-size: 13px;
    }

    .pdv-thumb {
      width: 36px;
      height: 36px;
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

    .pdv-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .pdv-empty {
      padding: 20px;
      text-align: center;
      color: var(--cp-text-secondary);
      border: 1px dashed var(--cp-border);
      border-radius: 10px;
      margin: 8px 0 14px;
      font-size: 13px;
    }

    .pdv-cart {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin: 8px 0 14px;
    }

    .pdv-cart-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border: 1px solid var(--cp-border);
      border-radius: 10px;
    }

    .pdv-cart-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      font-size: 13px;
    }

    .pdv-cart-info span {
      font-size: 12px;
      color: var(--cp-text-secondary);
    }

    .pdv-qty {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .qty-input {
      width: 56px;
      text-align: center;
      padding: 6px 4px;
    }

    .price-input {
      width: 84px;
      text-align: right;
      padding: 6px 8px;
    }

    .icon-btn {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      border: 1px solid var(--cp-border);
      background: var(--cp-bg-card);
      color: var(--cp-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }

    .icon-btn.danger {
      color: var(--cp-danger-fg);
    }

    .pdv-checkout-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 12px;
    }

    .pdv-total-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 14px;
      border-radius: 10px;
      background: var(--cp-bg-subtle);
      font-size: 15px;
    }

    .pdv-total-bar strong {
      font-size: 18px;
    }

    @media (max-width: 600px) {
      .pdv-checkout-grid {
        grid-template-columns: 1fr;
      }
      .pdv-cart-row {
        flex-wrap: wrap;
      }
    }
  `,
})
export class CounterSaleDialog {
  private readonly partApi = inject(PartApi);
  private readonly counterSaleApi = inject(CounterSaleApi);
  private readonly dialog = inject(MatDialog);
  private readonly dialogRef = inject(MatDialogRef<CounterSaleDialog, boolean>);
  private readonly snackbar = inject(SnackbarService);

  protected readonly paymentOptions = PAYMENT_METHOD_OPTIONS;
  protected searchTerm = '';
  protected customerName = '';
  protected paymentMethod: PaymentMethod = 'PIX';

  protected readonly searchResults = signal<PartResponse[]>([]);
  protected readonly cart = signal<CartItem[]>([]);
  protected readonly saving = signal(false);

  protected readonly total = computed(() =>
    this.cart().reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
  );

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  protected onSearchInput(term: string): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    const clean = term.trim();
    if (!clean) {
      this.searchResults.set([]);
      return;
    }
    this.searchTimer = setTimeout(() => {
      this.partApi.list({ q: clean, active: true, size: 8 }).subscribe({
        next: (page) => this.searchResults.set(page.content),
        error: () => this.searchResults.set([]),
      });
    }, 220);
  }

  protected onEnterSearch(): void {
    const code = this.searchTerm.trim();
    if (!code) {
      return;
    }
    this.partApi.findByCode(code).subscribe({
      next: (part) => {
        this.addPart(part);
        this.searchTerm = '';
        this.searchResults.set([]);
      },
      error: () => {
        this.onSearchInput(code);
      },
    });
  }

  protected scanCamera(): void {
    const ref = this.dialog.open(BarcodeScannerDialog, { width: '460px', maxWidth: '95vw' });
    ref.afterClosed().subscribe((code) => {
      if (!code) {
        return;
      }
      this.partApi.findByCode(code).subscribe({
        next: (part) => this.addPart(part),
        error: () => this.snackbar.error(`Nenhuma peça encontrada com o código "${code}".`),
      });
    });
  }

  protected addPart(part: PartResponse): void {
    if (part.stockQuantity <= 0) {
      this.snackbar.error(`"${part.name}" está sem saldo em estoque.`);
      return;
    }
    const existing = this.cart().find((c) => c.part.id === part.id);
    if (existing) {
      if (existing.quantity >= part.stockQuantity) {
        this.snackbar.error(`Estoque máximo disponível para "${part.name}": ${part.stockQuantity}.`);
        return;
      }
      this.cart.update((items) =>
        items.map((c) => (c.part.id === part.id ? { ...c, quantity: c.quantity + 1 } : c)),
      );
    } else {
      this.cart.update((items) => [
        ...items,
        { part, quantity: 1, unitPrice: part.salePrice ?? 0 },
      ]);
    }
    this.searchTerm = '';
    this.searchResults.set([]);
  }

  protected changeQty(partId: string, delta: number): void {
    this.cart.update((items) =>
      items.map((c) => {
        if (c.part.id !== partId) return c;
        const next = Math.max(1, Math.min(c.part.stockQuantity, c.quantity + delta));
        return { ...c, quantity: next };
      }),
    );
  }

  protected setQty(partId: string, value: number): void {
    const parsed = Math.max(1, Number(value) || 1);
    this.cart.update((items) =>
      items.map((c) =>
        c.part.id === partId ? { ...c, quantity: Math.min(c.part.stockQuantity, parsed) } : c,
      ),
    );
  }

  protected setPrice(partId: string, value: number): void {
    const parsed = Math.max(0, Number(value) || 0);
    this.cart.update((items) =>
      items.map((c) => (c.part.id === partId ? { ...c, unitPrice: parsed } : c)),
    );
  }

  protected removePart(partId: string): void {
    this.cart.update((items) => items.filter((c) => c.part.id !== partId));
  }

  protected submit(): void {
    if (this.cart().length === 0) return;
    this.saving.set(true);
    this.counterSaleApi
      .register({
        customerName: this.customerName.trim() || null,
        paymentMethod: this.paymentMethod,
        items: this.cart().map((c) => ({
          partId: c.part.id,
          quantity: c.quantity,
          unitPrice: c.unitPrice,
        })),
      })
      .subscribe({
        next: (sale) => {
          this.snackbar.success(
            `Venda de balcão concluída (${sale.paymentMethodLabel})! Estoque e financeiro atualizados.`,
          );
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackbar.error(apiErrorMessage(err));
        },
      });
  }

  protected close(): void {
    this.dialogRef.close(false);
  }
}
