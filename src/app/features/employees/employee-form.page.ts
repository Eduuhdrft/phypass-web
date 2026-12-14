import { Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { EmployeeApi } from '../../core/api/employee.api';
import { apiErrorMessage, apiFieldErrors } from '../../core/http/api-error.util';
import { ASSIGNABLE_ROLES, ROLE_LABELS, Role } from '../../core/models/enums.model';
import { EmployeeResponse } from '../../core/models/employee.model';
import { SnackbarService } from '../../core/services/snackbar.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { AccessCredentialsDialog } from './access-credentials.dialog';
import { GrantAccessDialog } from './grant-access.dialog';

/**
 * Cadastro e edição de funcionário.
 *
 * Permite cadastrar a pessoa apenas na escala da oficina ou já liberar o acesso
 * ao sistema na hora (gerando senha temporária + envio por e-mail).
 */
@Component({
  selector: 'cp-employee-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, PageHeaderComponent, SkeletonComponent],
  templateUrl: './employee-form.page.html',
  styleUrl: '../_shared/form-page.css',
})
export class EmployeeFormPage {
  /** Vem da rota `/equipe/:id`. Ausente significa novo cadastro. */
  readonly id = input<string | undefined>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(EmployeeApi);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);

  /** SYSTEM_ADMIN é papel da plataforma; o backend recusa se vier daqui. */
  protected readonly roles: { value: Role; label: string }[] = ASSIGNABLE_ROLES.map((value) => ({
    value,
    label: ROLE_LABELS[value],
  }));

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    role: ['MECHANIC' as Role, [Validators.required]],
    specialty: ['', [Validators.maxLength(120)]],
    phone: [''],
    email: ['', [Validators.email]],
    grantAccessNow: [false],
  });

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly loadedEmployee = signal<EmployeeResponse | null>(null);
  protected readonly hasSystemAccess = computed(() => !!this.loadedEmployee()?.hasSystemAccess);

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly title = computed(() => (this.isEdit() ? 'Editar funcionário' : 'Novo funcionário'));

  constructor() {
    this.form.controls.grantAccessNow.valueChanges.subscribe((grant) => {
      const emailCtrl = this.form.controls.email;
      if (grant) {
        emailCtrl.setValidators([Validators.required, Validators.email]);
      } else {
        emailCtrl.setValidators([Validators.email]);
      }
      emailCtrl.updateValueAndValidity();
    });

    // O input de rota chega depois da construção; carregamos quando ele aparece.
    queueMicrotask(() => {
      const id = this.id();
      if (id) {
        this.loadEmployee(id);
      }
    });
  }

  private loadEmployee(id: string): void {
    this.loading.set(true);
    this.api.getById(id).subscribe({
      next: (employee) => {
        this.form.patchValue({
          name: employee.name,
          role: employee.role,
          specialty: employee.specialty ?? '',
          phone: employee.phone ?? '',
          email: employee.email ?? '',
        });
        this.loadedEmployee.set(employee);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error));
      },
    });
  }

  protected grantAccessOnEdit(): void {
    const emp = this.loadedEmployee();
    if (!emp) return;

    this.dialog
      .open(GrantAccessDialog, {
        width: '480px',
        data: { employeeName: emp.name, suggestedEmail: this.form.controls.email.value.trim() || emp.email },
      })
      .afterClosed()
      .subscribe((email: string | null) => {
        if (!email) return;
        this.api.grantAccess(emp.id, { email }).subscribe({
          next: (granted) => {
            this.loadedEmployee.set(granted);
            this.form.patchValue({ email: granted.email ?? email });
            this.dialog.open(AccessCredentialsDialog, {
              width: '500px',
              data: { employee: granted },
            });
          },
          error: (error: unknown) => this.snackbar.error(apiErrorMessage(error)),
        });
      });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const value = this.form.getRawValue();
    const cleanEmail = value.email.trim().toLowerCase() || null;
    const body = {
      name: value.name.trim(),
      role: value.role,
      specialty: value.specialty.trim() || null,
      phone: value.phone.trim() || null,
      email: cleanEmail,
    };

    const id = this.id();
    if (id) {
      this.api.update(id, body).subscribe({
        next: () => {
          this.snackbar.success('Funcionário atualizado.');
          void this.router.navigate(['/equipe']);
        },
        error: (error: unknown) => {
          this.saving.set(false);
          const fields = apiFieldErrors(error);
          this.errorMessage.set(fields.length ? fields[0].message : apiErrorMessage(error));
        },
      });
      return;
    }

    this.api.create(body).subscribe({
      next: (created) => {
        if (!value.grantAccessNow || !cleanEmail) {
          this.snackbar.success('Funcionário cadastrado.');
          void this.router.navigate(['/equipe']);
          return;
        }

        this.api.grantAccess(created.id, { email: cleanEmail }).subscribe({
          next: (granted) => {
            this.saving.set(false);
            this.dialog
              .open(AccessCredentialsDialog, {
                width: '500px',
                data: { employee: granted },
              })
              .afterClosed()
              .subscribe(() => void this.router.navigate(['/equipe']));
          },
          error: (error: unknown) => {
            this.saving.set(false);
            this.snackbar.warning(
              `Funcionário cadastrado, mas não foi possível gerar o acesso: ${apiErrorMessage(error)}`,
            );
            void this.router.navigate(['/equipe']);
          },
        });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const fields = apiFieldErrors(error);
        this.errorMessage.set(fields.length ? fields[0].message : apiErrorMessage(error));
      },
    });
  }
}
