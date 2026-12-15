export interface ExpenseResponse {
  id: string;
  description: string;
  amount: number;
  /** Data no formato ISO (yyyy-MM-dd). Despesa pertence a um dia, não a um instante. */
  expenseDate: string;
  categoryId: string;
  categoryName: string;
  notes: string | null;
  createdById: string | null;
  /** Quem lançou. Vem como texto para a listagem não precisar de uma segunda busca. */
  createdBy: string | null;
  fixedExpenseId: string | null;
  competenceMonth: string | null;
  createdAt: string;
}

export interface ExpenseRequest {
  description: string;
  amount: number;
  expenseDate: string;
  categoryId: string;
  notes?: string | null;
}

export type FixedExpenseMonthStatus = 'LAUNCHED' | 'WAIVED' | 'PAUSED' | 'PENDING';

export interface FixedExpenseResponse {
  id: string;
  description: string;
  amount: number;
  dueDay: number;
  categoryId: string;
  categoryName: string;
  notes: string | null;
  active: boolean;
  monthStatus: FixedExpenseMonthStatus;
  monthExpenseId: string | null;
  monthAmount: number | null;
  monthExpenseDate: string | null;
  waiverReason: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface FixedExpenseSummaryResponse {
  month: string;
  monthLabel: string;
  activeMonthlyTotal: number;
  launchedMonthlyTotal: number;
  launchedCount: number;
  waivedCount: number;
  pausedCount: number;
  items: FixedExpenseResponse[];
}

export interface FixedExpenseRequest {
  description: string;
  amount: number;
  dueDay: number;
  categoryId: string;
  notes?: string | null;
  launchCurrentMonth?: boolean;
  updateCurrentMonth?: boolean;
}

export interface FixedExpenseWaiveRequest {
  month?: string | null;
  reason?: string | null;
}

export interface FixedExpenseStatusRequest {
  active: boolean;
  removeCurrentMonth?: boolean;
}

export interface ExpenseCategoryResponse {
  id: string;
  name: string;
  description: string | null;
  /** Quantos lançamentos usam a categoria, para o aviso antes de desativar. */
  expenseCount: number;
  active: boolean;
  createdAt: string;
}

export interface ExpenseCategoryRequest {
  name: string;
  description?: string | null;
}
