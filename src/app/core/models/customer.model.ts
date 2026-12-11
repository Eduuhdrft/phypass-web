import { Address } from './common.model';
import { CustomerType } from './enums.model';

export interface CustomerVehicleSummary {
  id: string;
  plate: string;
  brand: string;
  model: string;
  modelYear: number | null;
  color: string | null;
  active: boolean;
  coverPhotoUrl: string | null;
}

export interface CustomerResponse {
  id: string;
  type: CustomerType;
  typeLabel: string;
  name: string;
  document: string | null;
  phone: string | null;
  email: string | null;
  address: Address | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
  vehicles?: CustomerVehicleSummary[];
}

export interface CustomerRequest {
  type: CustomerType;
  name: string;
  document?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: Address | null;
  notes?: string | null;
}
