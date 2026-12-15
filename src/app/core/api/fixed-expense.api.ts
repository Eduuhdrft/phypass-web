import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  FixedExpenseRequest,
  FixedExpenseResponse,
  FixedExpenseStatusRequest,
  FixedExpenseSummaryResponse,
  FixedExpenseWaiveRequest,
} from '../models/expense.model';
import { toHttpParams } from './http-params.util';

/** Custos fixos mensais da oficina (aluguel, salários, assinaturas, contas fixas). */
@Injectable({ providedIn: 'root' })
export class FixedExpenseApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/fixed-expenses`;

  list(month?: string | null): Observable<FixedExpenseSummaryResponse> {
    return this.http.get<FixedExpenseSummaryResponse>(this.url, {
      params: toHttpParams(month ? { month } : {}),
    });
  }

  getById(id: string): Observable<FixedExpenseResponse> {
    return this.http.get<FixedExpenseResponse>(`${this.url}/${id}`);
  }

  create(body: FixedExpenseRequest): Observable<FixedExpenseResponse> {
    return this.http.post<FixedExpenseResponse>(this.url, body);
  }

  update(id: string, body: FixedExpenseRequest): Observable<FixedExpenseResponse> {
    return this.http.put<FixedExpenseResponse>(`${this.url}/${id}`, body);
  }

  changeStatus(id: string, body: FixedExpenseStatusRequest): Observable<FixedExpenseResponse> {
    return this.http.patch<FixedExpenseResponse>(`${this.url}/${id}/status`, body);
  }

  waive(id: string, body: FixedExpenseWaiveRequest = {}): Observable<FixedExpenseResponse> {
    return this.http.post<FixedExpenseResponse>(`${this.url}/${id}/waive`, body);
  }

  restore(id: string, month?: string | null): Observable<FixedExpenseResponse> {
    return this.http.post<FixedExpenseResponse>(`${this.url}/${id}/restore`, month ? { month } : {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
