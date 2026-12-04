import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export interface SendQuoteDialogData {
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  resend: boolean;
}

export type SendQuoteDialogResult =
  | { mode: 'whatsapp'; phone: string | null }
  | { mode: 'none' };

@Component({
  selector: 'cp-send-quote-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>{{ data.resend ? 'Reenviar orçamento no WhatsApp' : 'Enviar orçamento no WhatsApp' }}</h2>

    <mat-dialog-content>
      <p class="intro">
        {{ data.resend ? 'O link anterior deixa de valer.' : 'O WhatsApp abre com a mensagem pronta e o link' }}
        {{ data.resend ? 'Um novo link será gerado para o cliente aprovar ou recusar.' : 'para o cliente aprovar ou recusar com 1 clique, sem precisar de conta.' }}
      </p>

      <form [formGroup]="form" novalidate>
        <div class="cp-field">
          <label class="cp-label" for="quote-phone">WhatsApp de {{ data.customerName }}</label>
          <input id="quote-phone" type="tel" class="cp-input" formControlName="phone"
                 placeholder="(11) 99999-9999" />
          @if (data.customerPhone) {
            <span class="field-hint">Veio do cadastro. Pode trocar só para este envio.</span>
          } @else {
            <span class="field-hint">
              Se deixar em branco, o WhatsApp abrirá para você escolher o contato na hora.
            </span>
          }
        </div>
      </form>

      <p class="sem-email">
        <mat-icon aria-hidden="true">info</mat-icon>
        Se o cliente estiver no balcão, você também pode registrar sem enviar mensagem.
      </p>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button type="button" class="cp-btn cp-btn-ghost" (click)="close()">Cancelar</button>
      @if (!data.resend) {
        <button type="button" class="cp-btn cp-btn-ghost" (click)="semEnvio()">Aguardar balcão</button>
      }
      <button type="button" class="cp-btn cp-btn-primary" (click)="confirmWhatsapp()">
        <mat-icon aria-hidden="true">chat</mat-icon>
        {{ data.resend ? 'Reenviar no WhatsApp' : 'Enviar no WhatsApp' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    :host {
      display: block;
    }
    .intro {
      margin: 0 0 20px;
      font-size: 14px;
      line-height: 1.6;
      color: var(--cp-text-secondary);
    }
    .sem-email {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 20px 0 0;
      padding: 10px 12px;
      border-radius: var(--cp-radius-sm);
      background: var(--cp-neutral-bg);
      color: var(--cp-neutral-fg);
      font-size: 13px;
      line-height: 1.5;
    }
    .sem-email mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }
  `,
})
export class SendQuoteDialog {
  protected readonly data = inject<SendQuoteDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<SendQuoteDialog, SendQuoteDialogResult>);
  private readonly fb = inject(FormBuilder);

  protected readonly form = this.fb.nonNullable.group({
    phone: [this.data.customerPhone ?? ''],
  });

  protected close(): void {
    this.dialogRef.close(undefined);
  }

  protected semEnvio(): void {
    this.dialogRef.close({ mode: 'none' });
  }

  protected confirmWhatsapp(): void {
    const raw = this.form.getRawValue().phone.trim();
    this.dialogRef.close({ mode: 'whatsapp', phone: raw || null });
  }
}
