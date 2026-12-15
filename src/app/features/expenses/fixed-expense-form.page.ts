import { Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { ExpenseApi } from '../../core/api/expense.api';
import { FixedExpenseApi } from '../../core/api/fixed-expense.api';
import { apiErrorMessage, apiFieldErrors } from '../../core/http/api-error.util';
import { ExpenseCategoryResponse, FixedExpenseRequest } from '../../core/models/expense.model';
import { SnackbarService } from '../../core/services/snackbar.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

@Component({
  selector: 'cp-fixed-expense-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, PageHeaderComponent, SkeletonComponent],
  templateUrl: './fixed-expense-form.page.html',
  styleUrl: '../_shared/form-page.css',
})
export class FixedExpenseFormPage {
  readonly id = input<string | undefined>();

  private readonly fb = inject(FormBuilder);
  private readonly fixedApi = inject(FixedExpenseApi);
  private readonly expenseApi = inject(ExpenseApi);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);

  protected readonly form = this.fb.nonNullable.group({
    description: ['', [Validators.required, Validators.maxLength(180)]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    dueDay: [5, [Validators.required, Validators.min(1), Validators.max(31)]],
    categoryId: ['', [Validators.required]],
    notes: [''],
    launchCurrentMonth: [true],
    updateCurrentMonth: [true],
  });

  protected readonly categories = signal<ExpenseCategoryResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly title = computed(() => (this.isEdit() ? 'Editar custo fixo' : 'Novo custo fixo'));

  constructor() {
    this.expenseApi.listActiveCategories().subscribe({
      next: (list) => this.categories.set(list),
      error: () => this.categories.set([]),
    });

    queueMicrotask(() => {
      const id = this.id();
      if (id) {
        this.load(id);
      }
    });
  }

  private load(id: string): void {
    this.loading.set(true);
    this.fixedApi.getById(id).subscribe({
      next: (item) => {
        this.form.patchValue({
          description: item.description,
          amount: item.amount,
          dueDay: item.dueDay,
          categoryId: item.categoryId,
          notes: item.notes ?? '',
        });
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(err));
      },
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();
    const payload: FixedExpenseRequest = {
      description: v.description.trim(),
      amount: Number(v.amount),
      dueDay: Number(v.dueDay),
      categoryId: v.categoryId,
      notes: v.notes.trim() || null,
      launchCurrentMonth: v.launchCurrentMonth,
      updateCurrentMonth: v.updateCurrentMonth,
    };

    this.saving.set(true);
    this.errorMessage.set('');

    const id = this.id();
    const req$ = id ? this.fixedApi.update(id, payload) : this.fixedApi.create(payload);

    req$.subscribe({
      next: () => {
        this.snackbar.success(id ? 'Custo fixo atualizado.' : 'Custo fixo cadastrado.');
        void this.router.navigate(['/despesas/custos-fixos']);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(apiErrorMessage(err));
        const fieldErrors = apiFieldErrors(err);
        for (const [field, msg] of Object.entries(fieldErrors)) {
          const ctrl = this.form.get(field);
          if (ctrl) {
            ctrl.setErrors({ server: msg });
          }
        }
      },
    });
  }
}
