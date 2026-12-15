import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { apiErrorMessage } from '../../core/http/api-error.util';
import { WorkshopProfileOption } from '../../core/models/workshop.model';

export interface SwitchProfileDialogData {
  profile: WorkshopProfileOption;
  workshopId: string | null;
}

@Component({
  selector: 'cp-switch-profile-dialog',
  standalone: true,
  imports: [MatDialogModule, MatIconModule, ReactiveFormsModule],
  template: `
    <div class="switch-box">
      <div class="switch-head">
        <span class="switch-avatar" aria-hidden="true">{{ initials() }}</span>
        <div class="switch-meta">
          <div class="switch-title-row">
            <h2 class="switch-title">{{ data.profile.fullName }}</h2>
            <span class="cp-badge cp-badge-neutral">{{ data.profile.roleLabel }}</span>
          </div>
          <p class="switch-email">{{ data.profile.email }}</p>
        </div>
      </div>

      @if (data.profile.pendingFirstLogin) {
        <div class="switch-hint">
          <mat-icon aria-hidden="true">info</mat-icon>
          <span>Primeiro acesso pendente: informe a senha temporária para cadastrar a definitiva.</span>
        </div>
      }

      @if (errorMessage()) {
        <div class="switch-error" role="alert">
          <mat-icon aria-hidden="true">error_outline</mat-icon>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="cp-field">
          <label class="cp-label" for="switch-password">Senha de {{ firstName() }}</label>
          <div class="pw-wrap">
            <input
              id="switch-password"
              [type]="showPassword() ? 'text' : 'password'"
              class="cp-input"
              formControlName="password"
              autocomplete="current-password"
              placeholder="Digite a senha para entrar"
              autofocus
            />
            <button
              type="button"
              class="pw-toggle"
              (click)="showPassword.set(!showPassword())"
              [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'"
            >
              <mat-icon aria-hidden="true">{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </div>
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <span class="cp-error-msg">Informe a senha para trocar de perfil.</span>
          }
        </div>

        <div class="switch-actions">
          <button type="button" class="cp-btn cp-btn-ghost" (click)="close()" [disabled]="loading()">
            Cancelar
          </button>
          <button type="submit" class="cp-btn cp-btn-primary" [disabled]="loading()">
            {{ loading() ? 'Entrando...' : 'Entrar neste perfil' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .switch-box {
      padding: 24px;
      width: 100%;
      max-width: 420px;
      background: var(--cp-bg-card);
      color: var(--cp-text);
    }
    .switch-head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .switch-avatar {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--cp-primary);
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .switch-meta {
      min-width: 0;
      flex: 1;
    }
    .switch-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .switch-title {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--cp-text);
    }
    .switch-email {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--cp-text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .switch-hint {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 10px 12px;
      margin-bottom: 14px;
      border-radius: var(--cp-radius-sm);
      background: var(--cp-warning-bg);
      color: var(--cp-warning-fg);
      font-size: 12px;
      line-height: 1.45;
    }
    .switch-hint mat-icon,
    .switch-error mat-icon {
      font-size: 17px;
      width: 17px;
      height: 17px;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .switch-error {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      margin-bottom: 14px;
      border-radius: var(--cp-radius-sm);
      background: var(--cp-danger-bg);
      color: var(--cp-danger-fg);
      font-size: 13px;
    }
    .pw-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .pw-wrap .cp-input {
      padding-right: 42px;
    }
    .pw-toggle {
      position: absolute;
      right: 6px;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: var(--cp-text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .pw-toggle:hover {
      color: var(--cp-text);
    }
    .switch-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 18px;
    }
  `],
})
export class SwitchProfileDialogComponent {
  private readonly ref = inject(MatDialogRef<SwitchProfileDialogComponent>);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly data = inject<SwitchProfileDialogData>(MAT_DIALOG_DATA);

  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required]],
  });

  protected firstName(): string {
    return this.data.profile.fullName.trim().split(/\s+/)[0] || 'usuário';
  }

  protected initials(): string {
    const parts = this.data.profile.fullName.trim().split(/\s+/);
    const first = parts[0]?.charAt(0) ?? '';
    const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
    return (first + last).toUpperCase() || '?';
  }

  protected close(): void {
    this.ref.close(false);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.auth
      .login({
        email: this.data.profile.email,
        password: this.form.controls.password.value,
      })
      .subscribe({
        next: () => {
          if (this.auth.mustChangePassword()) {
            this.ref.close(true);
            void this.router.navigate(['/primeiro-acesso']);
            return;
          }

          if (this.auth.needsWorkshopChoice() && this.data.workshopId) {
            this.auth.selectWorkshop(this.data.workshopId).subscribe({
              next: () => window.location.assign('/painel'),
              error: () => {
                this.ref.close(true);
                void this.router.navigate(['/escolher-oficina']);
              },
            });
            return;
          }

          window.location.assign('/painel');
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.errorMessage.set(apiErrorMessage(err));
        },
      });
  }
}
