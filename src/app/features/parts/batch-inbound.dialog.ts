import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';

import { PartApi } from '../../core/api/part.api';
import { apiErrorMessage } from '../../core/http/api-error.util';
import { PartResponse } from '../../core/models/part.model';
import { SnackbarService } from '../../core/services/snackbar.service';

interface BatchItem {
  part: PartResponse;
  quantity: number;
  costPrice: number | null;
  salePrice: number | null;
}

/**
 * Entrada em lote com bipagem contínua (câmera do celular ou leitor USB).
 */
@Component({
  selector: 'cp-batch-inbound-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Entrada em lote (Bipagem contínua)</h2>

    <mat-dialog-content>
      <div class="batch-controls">
        <input
          type="text"
          class="cp-input"
          [(ngModel)]="searchTerm"
          (keydown.enter)="onEnterSearch()"
          (ngModelChange)="onSearchInput($event)"
          placeholder="Bipe com leitor USB (+ Enter) ou busque por nome / moto..."
        />
        <button
          type="button"
          class="cp-btn"
          [class.cp-btn-primary]="cameraActive()"
          [class.cp-btn-ghost]="!cameraActive()"
          (click)="toggleCamera()"
        >
          <mat-icon aria-hidden="true">{{ cameraActive() ? 'videocam_off' : 'qr_code_scanner' }}</mat-icon>
          {{ cameraActive() ? 'Parar câmera' : 'Câmera contínua' }}
        </button>
      </div>

      @if (cameraActive()) {
        <div class="cam-wrap">
          <video #video autoplay playsinline muted class="cam-video"></video>
          <div class="cam-guide" aria-hidden="true"></div>
          <span class="cam-badge">Bipagem contínua ativa — aponte para os códigos em sequência</span>
        </div>
      }

      @if (cameraError()) {
        <p class="cam-err" role="alert">{{ cameraError() }}</p>
      }

      @if (unregisteredCode()) {
        <div class="unknown-banner">
          <span>
            Código <strong>{{ unregisteredCode() }}</strong> não encontrado no estoque.
          </span>
          <button type="button" class="cp-btn cp-btn-ghost" (click)="registerUnknown()">
            Cadastrar peça agora
          </button>
        </div>
      }

      @if (searchResults().length > 0) {
        <div class="batch-results">
          @for (part of searchResults(); track part.id) {
            <button type="button" class="batch-result-item" (click)="addPart(part)">
              <div class="batch-thumb">
                @if (part.imageUrl) {
                  <img [src]="part.imageUrl" [alt]="part.name" />
                } @else {
                  <mat-icon aria-hidden="true">inventory_2</mat-icon>
                }
              </div>
              <div class="batch-result-info">
                <strong>{{ part.name }}</strong>
                <span>{{ part.code || 'Sem código' }} · Saldo atual: {{ part.stockQuantity }}</span>
              </div>
              <mat-icon aria-hidden="true">add_circle_outline</mat-icon>
            </button>
          }
        </div>
      }

      @if (items().length === 0) {
        <p class="batch-empty">
          Ligue a câmera contínua no celular ou bipe com o leitor USB para ir montando a lista de entrada.
        </p>
      } @else {
        <div class="batch-list">
          @for (item of items(); track item.part.id) {
            <div class="batch-row">
              <div class="batch-thumb">
                @if (item.part.imageUrl) {
                  <img [src]="item.part.imageUrl" [alt]="item.part.name" />
                } @else {
                  <mat-icon aria-hidden="true">inventory_2</mat-icon>
                }
              </div>
              <div class="batch-info">
                <strong>{{ item.part.name }}</strong>
                <span>
                  Saldo: {{ item.part.stockQuantity }} → <strong>{{ item.part.stockQuantity + item.quantity }}</strong>
                </span>
              </div>
              <div class="batch-qty">
                <button type="button" class="icon-btn" (click)="changeQty(item.part.id, -1)" aria-label="Diminuir">
                  <mat-icon aria-hidden="true">remove</mat-icon>
                </button>
                <input
                  type="number"
                  min="1"
                  class="cp-input qty-input"
                  [ngModel]="item.quantity"
                  (ngModelChange)="setQty(item.part.id, $event)"
                />
                <button type="button" class="icon-btn" (click)="changeQty(item.part.id, 1)" aria-label="Aumentar">
                  <mat-icon aria-hidden="true">add</mat-icon>
                </button>
              </div>
              <button type="button" class="icon-btn danger" (click)="removeItem(item.part.id)" aria-label="Remover">
                <mat-icon aria-hidden="true">delete_outline</mat-icon>
              </button>
            </div>
          }
        </div>
      }

      <div class="cp-field" style="margin-top: 12px;">
        <label class="cp-label" for="batch-reason">Motivo / Nota do recebimento</label>
        <input
          id="batch-reason"
          type="text"
          class="cp-input"
          [(ngModel)]="reason"
          placeholder="Ex: Recebimento NF fornecedor, conferência de caixa..."
        />
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button type="button" class="cp-btn cp-btn-ghost" (click)="close(false)">Cancelar</button>
      <button
        type="button"
        class="cp-btn cp-btn-primary"
        [disabled]="items().length === 0 || saving()"
        (click)="submit()"
      >
        {{ saving() ? 'Confirmando...' : 'Confirmar entrada (' + totalUnits() + ' un.)' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .batch-controls {
      display: flex;
      gap: 8px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .batch-controls .cp-input {
      flex: 1;
      min-width: 200px;
    }

    .cam-wrap {
      position: relative;
      width: 100%;
      max-width: 440px;
      aspect-ratio: 16 / 9;
      border-radius: 12px;
      overflow: hidden;
      background: #0f172a;
      margin: 0 auto 12px;
    }

    .cam-video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .cam-guide {
      position: absolute;
      inset: 20% 12%;
      border: 2px solid rgba(56, 189, 248, 0.9);
      border-radius: 10px;
      pointer-events: none;
    }

    .cam-badge {
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 8px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.8);
      color: #fff;
      font-size: 11px;
      text-align: center;
    }

    .cam-err {
      color: var(--cp-danger-fg);
      font-size: 13px;
      margin: 0 0 10px;
    }

    .unknown-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--cp-warning-border, #f59e0b);
      background: var(--cp-bg-subtle);
      font-size: 13px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }

    .batch-results {
      border: 1px solid var(--cp-border);
      border-radius: 10px;
      max-height: 170px;
      overflow-y: auto;
      margin-bottom: 10px;
    }

    .batch-result-item {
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

    .batch-result-item:last-child {
      border-bottom: none;
    }

    .batch-result-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      font-size: 13px;
    }

    .batch-result-info span {
      font-size: 12px;
      color: var(--cp-text-secondary);
    }

    .batch-empty {
      padding: 18px;
      text-align: center;
      color: var(--cp-text-secondary);
      border: 1px dashed var(--cp-border);
      border-radius: 10px;
      font-size: 13px;
      margin: 8px 0;
    }

    .batch-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 260px;
      overflow-y: auto;
    }

    .batch-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border: 1px solid var(--cp-border);
      border-radius: 10px;
    }

    .batch-thumb {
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

    .batch-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .batch-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      font-size: 13px;
    }

    .batch-info span {
      font-size: 12px;
      color: var(--cp-text-secondary);
    }

    .batch-qty {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .qty-input {
      width: 56px;
      text-align: center;
      padding: 6px 4px;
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
  `,
})
export class BatchInboundDialog implements OnDestroy {
  @ViewChild('video') private videoRef?: ElementRef<HTMLVideoElement>;

  private readonly partApi = inject(PartApi);
  private readonly dialogRef = inject(MatDialogRef<BatchInboundDialog, boolean>);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);

  private readonly reader = new BrowserMultiFormatReader();
  private controls: IScannerControls | null = null;
  private lastScannedCode = '';
  private lastScannedAt = 0;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  protected searchTerm = '';
  protected reason = 'Entrada em lote (recebimento)';
  protected readonly cameraActive = signal(false);
  protected readonly cameraError = signal('');
  protected readonly unregisteredCode = signal('');
  protected readonly searchResults = signal<PartResponse[]>([]);
  protected readonly items = signal<BatchItem[]>([]);
  protected readonly saving = signal(false);

  protected readonly totalUnits = computed(() =>
    this.items().reduce((sum, i) => sum + i.quantity, 0),
  );

  ngOnDestroy(): void {
    this.stopCamera();
  }

  protected toggleCamera(): void {
    if (this.cameraActive()) {
      this.stopCamera();
    } else {
      void this.startCamera();
    }
  }

  private async startCamera(): Promise<void> {
    this.cameraError.set('');
    if (!navigator.mediaDevices?.getUserMedia) {
      this.cameraError.set('Câmera indisponível neste navegador. Use HTTPS ou leitor USB.');
      return;
    }

    this.cameraActive.set(true);
    setTimeout(async () => {
      const videoEl = this.videoRef?.nativeElement;
      if (!videoEl) return;
      try {
        this.controls = await this.reader.decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          videoEl,
          (result) => {
            if (!result) return;
            const code = result.getText().trim();
            if (!code) return;
            const now = Date.now();
            if (code === this.lastScannedCode && now - this.lastScannedAt < 1600) {
              return;
            }
            this.lastScannedCode = code;
            this.lastScannedAt = now;
            navigator.vibrate?.(70);
            this.handleCode(code);
          },
        );
      } catch {
        this.cameraActive.set(false);
        this.cameraError.set('Não foi possível abrir a câmera. Verifique as permissões.');
      }
    }, 50);
  }

  private stopCamera(): void {
    this.controls?.stop();
    this.controls = null;
    this.cameraActive.set(false);
  }

  protected onSearchInput(term: string): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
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
    if (!code) return;
    this.searchTerm = '';
    this.searchResults.set([]);
    this.handleCode(code);
  }

  private handleCode(code: string): void {
    this.unregisteredCode.set('');
    this.partApi.findByCode(code).subscribe({
      next: (part) => {
        this.addPart(part);
        this.snackbar.success(`+1 ${part.name}`);
      },
      error: () => {
        this.unregisteredCode.set(code);
      },
    });
  }

  protected registerUnknown(): void {
    const code = this.unregisteredCode();
    this.close(false);
    void this.router.navigate(['/pecas/nova'], { queryParams: { code } });
  }

  protected addPart(part: PartResponse): void {
    const existing = this.items().find((i) => i.part.id === part.id);
    if (existing) {
      this.items.update((list) =>
        list.map((i) => (i.part.id === part.id ? { ...i, quantity: i.quantity + 1 } : i)),
      );
    } else {
      this.items.update((list) => [
        { part, quantity: 1, costPrice: part.costPrice, salePrice: part.salePrice },
        ...list,
      ]);
    }
    this.searchTerm = '';
    this.searchResults.set([]);
  }

  protected changeQty(partId: string, delta: number): void {
    this.items.update((list) =>
      list.map((i) =>
        i.part.id === partId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i,
      ),
    );
  }

  protected setQty(partId: string, value: number): void {
    const qty = Math.max(1, Number(value) || 1);
    this.items.update((list) =>
      list.map((i) => (i.part.id === partId ? { ...i, quantity: qty } : i)),
    );
  }

  protected removeItem(partId: string): void {
    this.items.update((list) => list.filter((i) => i.part.id !== partId));
  }

  protected submit(): void {
    if (this.items().length === 0) return;
    this.saving.set(true);
    this.partApi
      .batchInbound({
        reason: this.reason.trim() || 'Entrada em lote',
        items: this.items().map((i) => ({
          partId: i.part.id,
          quantity: i.quantity,
          costPrice: i.costPrice,
          salePrice: i.salePrice,
        })),
      })
      .subscribe({
        next: (updated) => {
          this.snackbar.success(`Entrada confirmada para ${updated.length} peça(s)!`);
          this.close(true);
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.snackbar.error(apiErrorMessage(err));
        },
      });
  }

  protected close(result: boolean): void {
    this.stopCamera();
    this.dialogRef.close(result);
  }
}
