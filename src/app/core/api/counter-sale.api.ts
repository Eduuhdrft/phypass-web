import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PageQuery, PageResponse } from '../models/common.model';
import { toHttpParams } from './http-params.util';

export type PaymentMethod = 'PIX' | 'CASH' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'TRANSFER';

export const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'PIX', label: 'Pix' },
  { value: 'CASH', label: 'Dinheiro' },
  { value: 'CREDIT_CARD', label: 'Cartão de crédito' },
  { value: 'DEBIT_CARD', label: 'Cartão de débito' },
  { value: 'TRANSFER', label: 'Transferência' },
];

export interface CounterSaleItemRequest {
  partId: string;
  quantity: number;
  unitPrice?: number | null;
}

export interface CounterSaleRequest {
  customerName?: string | null;
  paymentMethod: PaymentMethod;
  notes?: string | null;
  items: CounterSaleItemRequest[];
}

export interface CounterSaleResponse {
  id: string;
  saleNumber: number;
  customerName: string | null;
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  totalAmount: number;
  notes: string | null;
  soldAt: string;
  items: {
    id: string;
    partId: string;
    partName: string;
    partCode: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
}

@Injectable({ providedIn: 'root' })
export class CounterSaleApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/counter-sales`;

  register(body: CounterSaleRequest): Observable<CounterSaleResponse> {
    return this.http.post<CounterSaleResponse>(this.url, body);
  }

  list(query: PageQuery = {}): Observable<PageResponse<CounterSaleResponse>> {
    return this.http.get<PageResponse<CounterSaleResponse>>(this.url, {
      params: toHttpParams(query),
    });
  }
}
