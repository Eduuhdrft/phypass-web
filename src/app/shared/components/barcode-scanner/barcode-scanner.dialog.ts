import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';

/**
 * Leitor de código de barras / QR Code pela câmera do dispositivo.
 *
 * Usa a câmera traseira por padrão (`facingMode: 'environment'`) e fecha
 * automaticamente assim que o primeiro código válido é lido.
 */
@Component({
  selector: 'cp-barcode-scanner-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>Escanear código de barras</h2>

    <mat-dialog-content>
      @if (error()) {
        <div class="scanner-error" role="alert">
          <mat-icon aria-hidden="true">videocam_off</mat-icon>
          <p>{{ error() }}</p>
        </div>
      } @else {
        <div class="scanner-box">
          <video #video autoplay playsinline muted class="scanner-video"></video>
          <div class="scanner-guide" aria-hidden="true"></div>
        </div>
        <p class="scanner-hint">
          Aponte a câmera para o código de barras ou QR Code da embalagem.
        </p>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button type="button" class="cp-btn cp-btn-ghost" (click)="close()">Fechar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .scanner-box {
      position: relative;
      width: 100%;
      max-width: 420px;
      aspect-ratio: 4 / 3;
      border-radius: 12px;
      overflow: hidden;
      background: #0f172a;
      margin: 0 auto;
    }

    .scanner-video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .scanner-guide {
      position: absolute;
      inset: 22% 10%;
      border: 2px solid rgba(56, 189, 248, 0.85);
      border-radius: 10px;
      box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.35);
      pointer-events: none;
    }

    .scanner-hint {
      margin: 12px 0 0;
      font-size: 13px;
      color: var(--cp-text-secondary);
      text-align: center;
    }

    .scanner-error {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 24px 12px;
      text-align: center;
      color: var(--cp-text-secondary);
    }

    .scanner-error mat-icon {
      font-size: 36px;
      width: 36px;
      height: 36px;
      color: var(--cp-danger-fg);
    }
  `,
})
export class BarcodeScannerDialog implements AfterViewInit, OnDestroy {
  @ViewChild('video') private videoRef?: ElementRef<HTMLVideoElement>;

  private readonly dialogRef = inject(MatDialogRef<BarcodeScannerDialog, string | undefined>);
  private readonly reader = new BrowserMultiFormatReader();
  private controls: IScannerControls | null = null;
  private resolved = false;

  protected readonly error = signal('');

  ngAfterViewInit(): void {
    void this.startCamera();
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }

  protected close(code?: string): void {
    this.stopCamera();
    this.dialogRef.close(code);
  }

  private async startCamera(): Promise<void> {
    const videoEl = this.videoRef?.nativeElement;
    if (!videoEl) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      this.error.set('Este navegador não liberou acesso à câmera. Use HTTPS ou um leitor USB.');
      return;
    }

    try {
      this.controls = await this.reader.decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } } },
        videoEl,
        (result) => {
          if (result && !this.resolved) {
            const text = result.getText().trim();
            if (text) {
              this.resolved = true;
              this.close(text);
            }
          }
        },
      );
    } catch {
      this.error.set(
        'Não foi possível abrir a câmera. Verifique as permissões do navegador ou use o leitor USB.',
      );
    }
  }

  private stopCamera(): void {
    this.controls?.stop();
    this.controls = null;
  }
}
