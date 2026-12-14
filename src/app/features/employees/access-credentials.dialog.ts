import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../core/auth/auth.service';
import { EmployeeResponse } from '../../core/models/employee.model';

export interface AccessCredentialsDialogData {
  employee: EmployeeResponse;
  resent?: boolean;
}

/**
 * Exibe o resumo logo apos conceder ou reenviar acesso para um colaborador.
 *
 * Quando uma senha temporaria e gerada, ela aparece uma unica vez aqui para
 * facilitar o envio rapido via WhatsApp enquanto o e-mail tambem segue por SMTP.
 */
@Component({
  selector: 'cp-access-credentials-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule],
  template: `
    <h2 mat-dialog-title>
      {{ data.resent ? 'Nova senha temporária gerada' : 'Acesso concedido' }}
    </h2>

    <mat-dialog-content>
      <div class="status-banner" [class.warning]="!data.employee.mailDeliveryEnabled">
        <mat-icon aria-hidden="true">
          {{ data.employee.mailDeliveryEnabled ? 'mark_email_read' : 'forward_to_inbox' }}
        </mat-icon>
        <div>
          @if (data.employee.mailDeliveryEnabled) {
            <strong>E-mail enviado!</strong>
            <span>
              {{ data.employee.name }} recebeu as instruções em
              <strong>{{ data.employee.email }}</strong>.
            </span>
          } @else {
            <strong>Envio automático de e-mail desativado no servidor.</strong>
            <span>
              Use os botões abaixo para copiar os dados de acesso e enviar direto pelo WhatsApp para
              <strong>{{ data.employee.name }}</strong>.
            </span>
          }
        </div>
      </div>

      <div class="cred-card">
        <div class="cred-row">
          <span class="cred-label">Oficina</span>
          <strong class="cred-val">{{ workshopName }}</strong>
        </div>
        <div class="cred-row">
          <span class="cred-label">Cargo liberado</span>
          <strong class="cred-val">{{ data.employee.roleLabel }}</strong>
        </div>
        <div class="cred-row">
          <span class="cred-label">E-mail de acesso</span>
          <strong class="cred-val">{{ data.employee.email }}</strong>
        </div>
        @if (data.employee.temporaryPassword) {
          <div class="cred-row temp-row">
            <span class="cred-label">Senha temporária (1º acesso)</span>
            <div class="temp-box">
              <code>{{ data.employee.temporaryPassword }}</code>
              <button type="button" class="copy-mini" (click)="copyPassword()">
                <mat-icon aria-hidden="true">{{ copiedPwd() ? 'check' : 'content_copy' }}</mat-icon>
                {{ copiedPwd() ? 'Copiada' : 'Copiar' }}
              </button>
            </div>
          </div>
        } @else {
          <p class="existing-note">
            Este colaborador já possuía conta no PhyPass e entra usando a mesma senha pessoal de sempre.
          </p>
        }
      </div>

      @if (data.employee.temporaryPassword) {
        <p class="hint">
          <mat-icon aria-hidden="true">verified_user</mat-icon>
          Ao entrar pela primeira vez com a senha temporária, o sistema bloqueará as telas operacionais
          e solicitará o cadastro da senha definitiva.
        </p>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      @if (data.employee.temporaryPassword) {
        <button type="button" class="cp-btn cp-btn-secondary" (click)="copyInviteMessage()">
          <mat-icon aria-hidden="true">{{ copiedMsg() ? 'check' : 'share' }}</mat-icon>
          {{ copiedMsg() ? 'Mensagem copiada!' : 'Copiar convite p/ WhatsApp' }}
        </button>
      }
      <button type="button" class="cp-btn cp-btn-primary" (click)="close()">Fechar</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .status-banner {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        background: rgba(var(--cp-success-rgb, 15, 118, 110), 0.1);
        border: 1px solid rgba(var(--cp-success-rgb, 15, 118, 110), 0.28);
        color: var(--cp-text);
        font-size: 13px;
        line-height: 1.45;
        margin-bottom: 16px;
      }
      .status-banner.warning {
        background: rgba(217, 119, 6, 0.1);
        border-color: rgba(217, 119, 6, 0.35);
      }
      .status-banner mat-icon {
        color: var(--cp-primary);
        flex-shrink: 0;
        margin-top: 1px;
      }
      .status-banner div {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .cred-card {
        border: 1px solid var(--cp-border);
        border-radius: 12px;
        background: var(--cp-surface-2, var(--cp-bg));
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .cred-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        font-size: 13px;
      }
      .cred-label {
        color: var(--cp-text-muted);
      }
      .cred-val {
        color: var(--cp-text);
        text-align: right;
      }
      .temp-row {
        flex-direction: column;
        align-items: flex-start;
        border-top: 1px solid var(--cp-border);
        padding-top: 10px;
        margin-top: 2px;
      }
      .temp-box {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        background: var(--cp-surface);
        border: 1px dashed var(--cp-primary);
        border-radius: 8px;
        padding: 8px 12px;
      }
      .temp-box code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: var(--cp-text);
      }
      .copy-mini {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: 1px solid var(--cp-border);
        background: var(--cp-bg);
        color: var(--cp-text);
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .copy-mini mat-icon {
        font-size: 15px;
        width: 15px;
        height: 15px;
      }
      .existing-note {
        margin: 4px 0 0;
        font-size: 13px;
        color: var(--cp-text-secondary);
        line-height: 1.5;
      }
      .hint {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-top: 14px;
        font-size: 12px;
        color: var(--cp-text-muted);
        line-height: 1.45;
      }
      .hint mat-icon {
        font-size: 16px;
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        margin-top: 1px;
      }
    `,
  ],
})
export class AccessCredentialsDialog {
  protected readonly data = inject<AccessCredentialsDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<AccessCredentialsDialog>);
  private readonly auth = inject(AuthService);

  protected readonly copiedPwd = signal(false);
  protected readonly copiedMsg = signal(false);
  protected readonly workshopName = this.auth.workshopName() ?? 'Oficina';

  protected copyPassword(): void {
    const pwd = this.data.employee.temporaryPassword;
    if (!pwd) return;
    void navigator.clipboard.writeText(pwd);
    this.copiedPwd.set(true);
    setTimeout(() => this.copiedPwd.set(false), 2000);
  }

  protected copyInviteMessage(): void {
    const emp = this.data.employee;
    if (!emp.temporaryPassword) return;
    const loginUrl = `${window.location.origin}/entrar`;
    const msg =
      `Olá ${emp.name}! Seu acesso ao PhyPass na oficina *${this.workshopName}* (${emp.roleLabel}) está pronto:\n\n` +
      `Link: ${loginUrl}\n` +
      `E-mail: ${emp.email}\n` +
      `Senha temporária: *${emp.temporaryPassword}*\n\n` +
      `Ao entrar pela primeira vez, o sistema vai pedir para você criar a sua senha definitiva.`;
    void navigator.clipboard.writeText(msg);
    this.copiedMsg.set(true);
    setTimeout(() => this.copiedMsg.set(false), 2500);
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
