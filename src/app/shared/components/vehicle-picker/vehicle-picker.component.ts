import { Component, effect, forwardRef, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';

import { VehicleApi } from '../../../core/api/vehicle.api';
import { VehicleResponse } from '../../../core/models/vehicle.model';

/**
 * Seletor de veículo com busca no servidor.
 *
 * Quando recebe `customerId`, carrega automaticamente os veículos daquele
 * cliente, pré-seleciona se houver apenas 1 e mostra os demais em botões
 * rápidos logo abaixo do campo.
 */
@Component({
  selector: 'cp-vehicle-picker',
  standalone: true,
  imports: [MatAutocompleteModule, MatIconModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => VehiclePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="picker">
      <mat-icon class="picker-icon" aria-hidden="true">search</mat-icon>
      <input
        type="text"
        class="cp-input"
        [value]="text()"
        [disabled]="disabled()"
        (input)="onInput($event)"
        (blur)="onTouched()"
        [matAutocomplete]="auto"
        [placeholder]="placeholder()"
        aria-label="Veículo"
      />
      @if (text() && !disabled()) {
        <button type="button" class="picker-clear" (click)="clear()" aria-label="Limpar veículo">
          <mat-icon aria-hidden="true">close</mat-icon>
        </button>
      }
    </div>

    @if (customerId() && customerVehicles().length > 0) {
      <div class="client-vehicles" aria-label="Veículos do cliente">
        @for (v of customerVehicles(); track v.id) {
          <button
            type="button"
            class="client-vehicle-chip"
            [class.selected]="selectedId() === v.id"
            (click)="select(v)"
          >
            <span class="chip-plate">{{ v.plate }}</span>
            <span>{{ v.brand }} {{ v.model }}</span>
          </button>
        }
      </div>
    } @else if (customerId() && loadedCustomerVehicles() && customerVehicles().length === 0) {
      <p class="client-empty">Nenhum veículo cadastrado para este cliente ainda.</p>
    }

    <mat-autocomplete #auto="matAutocomplete" (optionSelected)="select($event.option.value)">
      @for (vehicle of options(); track vehicle.id) {
        <mat-option [value]="vehicle">
          <span class="option-plate">{{ vehicle.plate }}</span>
          <span class="option-desc">{{ vehicle.brand }} {{ vehicle.model }}</span>
        </mat-option>
      }
      @if (searched() && !options().length) {
        <mat-option [disabled]="true">{{ emptyMessage() }}</mat-option>
      }
    </mat-autocomplete>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .picker {
        position: relative;
        display: flex;
        align-items: center;
      }
      .picker .cp-input {
        padding-left: 44px;
        padding-right: 44px;
      }
      .picker-icon {
        position: absolute;
        left: 14px;
        color: var(--cp-text-muted);
        font-size: 20px;
        width: 20px;
        height: 20px;
        pointer-events: none;
      }
      .picker-clear {
        position: absolute;
        right: 6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border: none;
        border-radius: 50%;
        background: transparent;
        color: var(--cp-text-muted);
        cursor: pointer;
      }
      .picker-clear:hover {
        background: var(--cp-bg-hover);
        color: var(--cp-text);
      }
      .picker-clear mat-icon {
        font-size: 18px;
        width: 18px;
        height: 18px;
      }
      .client-vehicles {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      .client-vehicle-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border: 1px solid var(--cp-border);
        border-radius: 999px;
        background: var(--cp-bg-card);
        color: var(--cp-text);
        font-size: 12px;
        cursor: pointer;
        transition: border-color var(--cp-transition), background var(--cp-transition);
      }
      .client-vehicle-chip:hover {
        border-color: var(--cp-primary);
      }
      .client-vehicle-chip.selected {
        border-color: var(--cp-primary);
        background: var(--cp-primary-soft, rgba(59, 130, 246, 0.1));
        font-weight: 600;
      }
      .chip-plate {
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .client-empty {
        margin: 6px 0 0;
        font-size: 12px;
        color: var(--cp-text-muted);
      }
      .option-plate {
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .option-desc {
        margin-left: 8px;
        font-size: 12px;
        color: var(--cp-text-secondary);
      }
    `,
  ],
})
export class VehiclePickerComponent implements ControlValueAccessor {
  /** Quando presente, restringe e pré-carrega a frota deste cliente. */
  readonly customerId = input<string | null>(null);
  readonly vehicleSelected = output<VehicleResponse | null>();

  private readonly api = inject(VehicleApi);

  protected readonly text = signal('');
  protected readonly selectedId = signal<string | null>(null);
  protected readonly options = signal<VehicleResponse[]>([]);
  protected readonly customerVehicles = signal<VehicleResponse[]>([]);
  protected readonly loadedCustomerVehicles = signal(false);
  protected readonly searched = signal(false);
  protected readonly disabled = signal(false);

  private timer: ReturnType<typeof setTimeout> | null = null;
  private onChange: (value: string | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const cid = this.customerId();
      if (!cid) {
        this.customerVehicles.set([]);
        this.loadedCustomerVehicles.set(false);
        return;
      }

      this.loadedCustomerVehicles.set(false);
      this.api
        .list({
          customerId: cid,
          active: true,
          size: 20,
          sort: 'plate,asc',
        })
        .subscribe({
          next: (page) => {
            this.customerVehicles.set(page.content);
            this.loadedCustomerVehicles.set(true);
            if (page.content.length === 1) {
              this.select(page.content[0]);
            }
          },
          error: () => {
            this.customerVehicles.set([]);
            this.loadedCustomerVehicles.set(true);
          },
        });
    });
  }

  protected placeholder(): string {
    return this.customerId()
      ? 'Digite a placa ou escolha abaixo'
      : 'Digite a placa ou o modelo';
  }

  protected emptyMessage(): string {
    return this.customerId()
      ? 'Este cliente não tem veículo com esse termo'
      : 'Nenhum veículo encontrado';
  }

  // ------------------------------------------------ ControlValueAccessor
  writeValue(value: string | null): void {
    this.selectedId.set(value);
    if (!value) {
      this.text.set('');
      return;
    }
    this.api.getById(value).subscribe({
      next: (vehicle) => this.text.set(`${vehicle.plate} — ${vehicle.brand} ${vehicle.model}`),
      error: () => this.text.set(''),
    });
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  // ----------------------------------------------------------- interação
  protected onInput(event: Event): void {
    const term = (event.target as HTMLInputElement).value;
    this.text.set(term);
    this.selectedId.set(null);
    this.onChange(null);
    this.vehicleSelected.emit(null);

    if (this.timer) {
      clearTimeout(this.timer);
    }
    if (term.trim().length < 2) {
      this.options.set([]);
      this.searched.set(false);
      return;
    }
    this.timer = setTimeout(() => this.search(term.trim()), 300);
  }

  private search(term: string): void {
    this.api
      .list({
        q: term,
        customerId: this.customerId(),
        active: true,
        size: 10,
        sort: 'plate,asc',
      })
      .subscribe({
        next: (page) => {
          this.options.set(page.content);
          this.searched.set(true);
        },
        error: () => {
          this.options.set([]);
          this.searched.set(true);
        },
      });
  }

  protected select(vehicle: VehicleResponse): void {
    this.selectedId.set(vehicle.id);
    this.text.set(`${vehicle.plate} — ${vehicle.brand} ${vehicle.model}`);
    this.options.set([]);
    this.onChange(vehicle.id);
    this.vehicleSelected.emit(vehicle);
    this.onTouched();
  }

  protected clear(): void {
    this.selectedId.set(null);
    this.text.set('');
    this.options.set([]);
    this.searched.set(false);
    this.onChange(null);
    this.vehicleSelected.emit(null);
  }
}
