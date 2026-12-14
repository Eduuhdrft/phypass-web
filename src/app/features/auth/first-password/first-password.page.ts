import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { ProfileApi } from '../../../core/api/profile.api';
import { AuthService } from '../../../core/auth/auth.service';
import { apiErrorMessage } from '../../../core/http/api-error.util';
import { SnackbarService } from '../../../core/services/snackbar.service';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('newPassword')?.value;
  const confirmation = group.get('confirmation')?.value;
  return password && confirmation && password !== confirmation ? { passwordMismatch: true } : null;
}

/**
 * Tela obrigatória para quem acabou de entrar usando a senha temporária do e-mail.
 *
 * O colaborador cadastra a senha definitiva aqui antes de liberar o painel da oficina.
 */
@Component({
  selector: 'cp-first-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule],
  templateUrl: './first-password.page.html',
  styleUrl: '../auth-form.css',
})
export class FirstPasswordPage {
  private readonly fb = inject(FormBuilder);
  private readonly profileApi = inject(ProfileApi);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);

  protected readonly form = this.fb.nonNullable.group(
    {
      newPassword: [
        '',
        [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)],
      ],
      confirmation: ['', [Validators.required]],
    },
    { validators: passwordsMatch },
  );

  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal('');

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.profileApi.completeFirstPassword(this.form.controls.newPassword.value).subscribe({
      next: (updatedUser) => {
        this.auth.setUser(updatedUser);
        this.snackbar.success('Senha definitiva cadastrada! Bem-vindo ao PhyPass.');

        if (this.auth.needsWorkshopChoice()) {
          void this.router.navigate(['/escolher-oficina']);
          return;
        }
        if (this.auth.hasNoWorkshop()) {
          void this.router.navigate(['/nova-oficina']);
          return;
        }
        void this.router.navigate(['/painel']);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error));
      },
    });
  }

  protected switchAccount(): void {
    this.auth.logout();
  }
}
