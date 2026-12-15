import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';

import { FixedExpenseApi } from '../../core/api/fixed-expense.api';
import { apiErrorMessage } from '../../core/http/api-error.util';
import {
  FixedExpenseResponse,
  FixedExpenseSummaryResponse,
} from '../../core/models/expense.model';
import { SnackbarService } from '../../core/services/snackbar.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SearchInputComponent } from '../../shared/components/search-input/search-input.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import {
  FixedExpenseActionDialogComponent,
  FixedExpenseActionDialogResult,
} from './fixed-expense-action.dialog';

type StatusFilter = 'ALL' | 'LAUNCHED' | 'WAIVED' | 'PAUSED';

@Component({
  selector: 'cp-fixed-expense-list-page',
  standalone: true,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    MatIconModule,
    PageHeaderComponent,
    SearchInputComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  templateUrl: './fixed-expense-list.page.html',
  styleUrls: ['../_shared/list-page.css', './fixed-expense-list.page.css'],
})
export class FixedExpenseListPage {
  private readonly api = inject(FixedExpenseApi);
  private readonly dialog = inject(MatDialog);
  private readonly snackbar = inject(SnackbarService);
  private readonly router = inject(Router);

  protected readonly overview = signal<FixedExpenseSummaryResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  protected readonly statusFilter = signal<StatusFilter>('ALL');

  protected readonly filteredItems = computed(() => {
    const items = this.overview()?.items ?? [];
    const term = this.search().trim().toLowerCase();
    const filter = this.statusFilter();

    return items.filter((item) => {
      if (filter !== 'ALL' && item.monthStatus !== filter) {
        return false;
      }
      if (!term) {
        return true;
      }
      return (
        item.description.toLowerCase().includes(term) ||
        item.categoryName.toLowerCase().includes(term) ||
        (item.notes ?? '').toLowerCase().includes(term)
      );
    });
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (data) => {
        this.overview.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.snackbar.error(apiErrorMessage(err));
      },
    });
  }

  protected onSearch(term: string): void {
    this.search.set(term);
  }

  protected onFilterChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as StatusFilter);
  }

  protected edit(item: FixedExpenseResponse): void {
    void this.router.navigate(['/despesas/custos-fixos', item.id]);
  }

  protected waive(item: FixedExpenseResponse): void {
    const monthLabel = this.overview()?.monthLabel ?? 'este mês';
    this.dialog
      .open(FixedExpenseActionDialogComponent, {
        width: '440px',
        data: {
          mode: 'WAIVE',
          description: item.description,
          monthLabel,
          hasCurrentExpense: item.monthStatus === 'LAUNCHED',
        },
      })
      .afterClosed()
      .subscribe((res: FixedExpenseActionDialogResult | undefined) => {
        if (!res) return;
        this.api.waive(item.id, { month: this.overview()?.month, reason: res.reason }).subscribe({
          next: () => {
            this.snackbar.success(`"${item.description}" abonado em ${monthLabel}.`);
            this.load();
          },
          error: (err: unknown) => this.snackbar.error(apiErrorMessage(err)),
        });
      });
  }

  protected restore(item: FixedExpenseResponse): void {
    this.api.restore(item.id, this.overview()?.month).subscribe({
      next: () => {
        this.snackbar.success(`"${item.description}" relançado neste mês.`);
        this.load();
      },
      error: (err: unknown) => this.snackbar.error(apiErrorMessage(err)),
    });
  }

  protected pause(item: FixedExpenseResponse): void {
    const monthLabel = this.overview()?.monthLabel ?? 'este mês';
    this.dialog
      .open(FixedExpenseActionDialogComponent, {
        width: '440px',
        data: {
          mode: 'PAUSE',
          description: item.description,
          monthLabel,
          hasCurrentExpense: item.monthStatus === 'LAUNCHED',
        },
      })
      .afterClosed()
      .subscribe((res: FixedExpenseActionDialogResult | undefined) => {
        if (!res) return;
        this.api
          .changeStatus(item.id, { active: false, removeCurrentMonth: res.removeCurrentMonth })
          .subscribe({
            next: () => {
              this.snackbar.success(`"${item.description}" pausado para os próximos meses.`);
              this.load();
            },
            error: (err: unknown) => this.snackbar.error(apiErrorMessage(err)),
          });
      });
  }

  protected reactivate(item: FixedExpenseResponse): void {
    this.api.changeStatus(item.id, { active: true }).subscribe({
      next: () => {
        this.snackbar.success(`"${item.description}" reativado.`);
        this.load();
      },
      error: (err: unknown) => this.snackbar.error(apiErrorMessage(err)),
    });
  }

  protected remove(item: FixedExpenseResponse): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        width: '460px',
        data: {
          title: 'Remover custo fixo',
          message: `"${item.description}" deixará de ser um custo recorrente e não entrará mais nos próximos meses. Os lançamentos de meses anteriores continuam preservados no histórico.`,
          confirmText: 'Remover',
          cancelText: 'Cancelar',
          type: 'danger',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.api.delete(item.id).subscribe({
          next: () => {
            this.snackbar.success('Custo fixo removido.');
            this.load();
          },
          error: (err: unknown) => this.snackbar.error(apiErrorMessage(err)),
        });
      });
  }
}
