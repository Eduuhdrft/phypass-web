import { Component, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { VehicleApi, VehiclePhotoResponse } from '../../core/api/vehicle.api';
import { apiErrorMessage, apiFieldErrors } from '../../core/http/api-error.util';
import { FUEL_TYPE_LABELS, FuelType } from '../../core/models/enums.model';
import { SnackbarService } from '../../core/services/snackbar.service';
import { compressImageToDataUri } from '../../core/utils/image-compress.util';
import { CustomerPickerComponent } from '../../shared/components/customer-picker/customer-picker.component';
import { FipePickerComponent, FipeSelection } from '../../shared/components/fipe-picker/fipe-picker.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';

/** Placa nos formatos antigo (ABC1234) e Mercosul (ABC1D23). */
const PLATE_PATTERN = /^[A-Za-z]{3}[0-9][0-9A-Ja-j][0-9]{2}$/;

@Component({
  selector: 'cp-vehicle-form-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatIconModule,
    PageHeaderComponent,
    SkeletonComponent,
    CustomerPickerComponent,
    FipePickerComponent,
  ],
  templateUrl: './vehicle-form.page.html',
  styleUrl: '../_shared/form-page.css',
})
export class VehicleFormPage {
  readonly id = input<string | undefined>();
  /** Quando vem da ficha do cliente (?customerId=...), já pré-seleciona o proprietário. */
  readonly customerId = input<string | undefined>();

  private readonly fb = inject(FormBuilder);
  private readonly api = inject(VehicleApi);
  private readonly router = inject(Router);
  private readonly snackbar = inject(SnackbarService);

  protected readonly fuelTypes: { value: FuelType; label: string }[] = (
    Object.keys(FUEL_TYPE_LABELS) as FuelType[]
  ).map((value) => ({ value, label: FUEL_TYPE_LABELS[value] }));

  /** Um ano à frente porque montadora lança o modelo do ano seguinte. */
  protected readonly maxYear = new Date().getFullYear() + 1;

  protected readonly form = this.fb.nonNullable.group({
    customerId: ['', [Validators.required]],
    plate: ['', [Validators.required, Validators.pattern(PLATE_PATTERN)]],
    brand: ['', [Validators.required, Validators.maxLength(80)]],
    model: ['', [Validators.required, Validators.maxLength(120)]],
    manufactureYear: [null as number | null],
    modelYear: [null as number | null],
    mileage: [null as number | null, [Validators.min(0)]],
    fuelType: ['' as FuelType | ''],
    // Guardam de onde o cadastro veio. Vazios no caminho manual, e isso é um
    // estado legítimo — carro antigo ou importado raro não está na FIPE.
    vehicleKind: ['' as string],
    fipeCode: [''],
    color: [''],
    chassis: [''],
    renavam: [''],
    notes: [''],
  });

  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly uploadingPhoto = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly photos = signal<{ id?: string; imageUrl: string; cover: boolean }[]>([]);

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly title = computed(() => (this.isEdit() ? 'Editar veículo' : 'Novo veículo'));

  /**
   * Se a pessoa está escolhendo da FIPE ou digitando à mão.
   *
   * Cadastro novo abre na FIPE, que é o caminho que padroniza. A edição abre no
   * manual: o veículo já tem marca e modelo escritos, e obrigar a refazer a
   * escolha para corrigir a cor seria trabalho à toa.
   */
  protected readonly usandoFipe = signal(false);

  /** Resumo do que foi escolhido na FIPE, para a pessoa ver o que será salvo. */
  protected readonly escolhaFipe = signal<FipeSelection | null>(null);

  constructor() {
    queueMicrotask(() => {
      const id = this.id();
      if (id) {
        this.loadVehicle(id);
      } else {
        this.usandoFipe.set(true);
        const ownerId = this.customerId();
        if (ownerId) {
          this.form.patchValue({ customerId: ownerId });
        }
      }
    });
  }

  protected aplicarFipe(escolha: FipeSelection): void {
    this.escolhaFipe.set(escolha);

    this.form.patchValue({
      brand: escolha.brand,
      model: escolha.model,
      modelYear: escolha.modelYear,
      vehicleKind: escolha.kind,
      fipeCode: escolha.fipeCode ?? '',
    });

    if (escolha.fuelType) {
      this.form.patchValue({ fuelType: escolha.fuelType as FuelType });
    }
  }

  /** Volta para a digitação manual, mantendo o que já foi preenchido. */
  protected digitarManualmente(): void {
    this.usandoFipe.set(false);
  }

  /** Refaz a escolha na FIPE. Limpa a origem para não sobrar código de outro carro. */
  protected escolherNaFipe(): void {
    this.escolhaFipe.set(null);
    this.form.patchValue({ vehicleKind: '', fipeCode: '' });
    this.usandoFipe.set(true);
  }

  private loadVehicle(id: string): void {
    this.loading.set(true);
    this.api.getById(id).subscribe({
      next: (vehicle) => {
        this.form.patchValue({
          customerId: vehicle.customerId,
          plate: vehicle.plate,
          brand: vehicle.brand,
          model: vehicle.model,
          manufactureYear: vehicle.manufactureYear,
          modelYear: vehicle.modelYear,
          mileage: vehicle.mileage,
          fuelType: vehicle.fuelType ?? '',
          vehicleKind: vehicle.vehicleKind ?? '',
          fipeCode: vehicle.fipeCode ?? '',
          color: vehicle.color ?? '',
          chassis: vehicle.chassis ?? '',
          renavam: vehicle.renavam ?? '',
          notes: vehicle.notes ?? '',
        });
        this.loading.set(false);
        this.api.listPhotos(id).subscribe({
          next: (list: VehiclePhotoResponse[]) => this.photos.set(list),
          error: () => this.photos.set([]),
        });
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error));
      },
    });
  }

  protected async onPhotoFilesSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';
    if (!files.length) return;

    const remaining = 8 - this.photos().length;
    if (remaining <= 0) {
      this.snackbar.error('Limite máximo de 8 fotos por veículo.');
      return;
    }

    this.uploadingPhoto.set(true);
    try {
      for (const file of files.slice(0, remaining)) {
        const dataUri = await compressImageToDataUri(file);
        const vehicleId = this.id();
        const isFirst = this.photos().length === 0;
        if (vehicleId) {
          const saved = await firstValueFrom(this.api.addPhoto(vehicleId, dataUri, isFirst));
          this.photos.update((prev) => [...prev, saved]);
        } else {
          this.photos.update((prev) => [...prev, { imageUrl: dataUri, cover: isFirst }]);
        }
      }
    } catch (err) {
      this.snackbar.error(apiErrorMessage(err));
    } finally {
      this.uploadingPhoto.set(false);
    }
  }

  protected setAsCover(index: number): void {
    const target = this.photos()[index];
    if (!target) return;
    const vehicleId = this.id();
    if (vehicleId && target.id) {
      this.api.setCoverPhoto(vehicleId, target.id).subscribe({
        next: () => {
          this.photos.update((prev) =>
            prev.map((p, idx) => ({ ...p, cover: idx === index })),
          );
          this.snackbar.success('Foto de capa atualizada.');
        },
        error: (err) => this.snackbar.error(apiErrorMessage(err)),
      });
    } else {
      this.photos.update((prev) => prev.map((p, idx) => ({ ...p, cover: idx === index })));
    }
  }

  protected removePhoto(index: number): void {
    const target = this.photos()[index];
    if (!target) return;
    const vehicleId = this.id();
    if (vehicleId && target.id) {
      this.api.deletePhoto(vehicleId, target.id).subscribe({
        next: () => {
          this.api.listPhotos(vehicleId).subscribe({
            next: (list) => this.photos.set(list),
          });
        },
        error: (err) => this.snackbar.error(apiErrorMessage(err)),
      });
    } else {
      this.photos.update((prev) => {
        const next = prev.filter((_, idx) => idx !== index);
        if (next.length > 0 && !next.some((p) => p.cover)) {
          next[0] = { ...next[0], cover: true };
        }
        return next;
      });
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const value = this.form.getRawValue();
    const body = {
      customerId: value.customerId,
      plate: value.plate.replace(/[^A-Za-z0-9]/g, '').toUpperCase(),
      brand: value.brand.trim(),
      model: value.model.trim(),
      manufactureYear: value.manufactureYear,
      modelYear: value.modelYear,
      mileage: value.mileage,
      fuelType: value.fuelType || null,
      vehicleKind: value.vehicleKind || null,
      fipeCode: value.fipeCode || null,
      color: value.color || null,
      chassis: value.chassis || null,
      renavam: value.renavam || null,
      notes: value.notes || null,
    };

    const id = this.id();
    const request = id ? this.api.update(id, body) : this.api.create(body);

    request.subscribe({
      next: async (savedVehicle) => {
        if (!id && this.photos().length > 0) {
          for (const photo of this.photos()) {
            try {
              await firstValueFrom(this.api.addPhoto(savedVehicle.id, photo.imageUrl, photo.cover));
            } catch {
              // Continua salvando as demais fotos caso uma falhe
            }
          }
        }
        this.snackbar.success(id ? 'Veículo atualizado.' : 'Veículo cadastrado.');
        void this.router.navigate(['/veiculos']);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        const fields = apiFieldErrors(error);
        this.errorMessage.set(fields.length ? fields[0].message : apiErrorMessage(error));
      },
    });
  }
}
