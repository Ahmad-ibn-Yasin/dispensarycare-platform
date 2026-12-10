import mobileApiClient from '../api/client';
import {
  MedicineCategory,
  OrderRecord,
  PublicMedicine,
  PublicPharmacy,
} from '../types';

function unwrapList<T>(data: T[] | { results?: T[] } | null | undefined): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
}

export async function fetchCategories(): Promise<MedicineCategory[]> {
  const res = await mobileApiClient.get<MedicineCategory[] | { results: MedicineCategory[] }>(
    '/inventory/categories/'
  );
  return unwrapList(res.data);
}

export interface MedicineQueryParams {
  search?: string;
  category?: string;
  category_id?: number;
  city?: string;
  pharmacy_id?: number;
}

export async function fetchPublicMedicines(
  params: MedicineQueryParams = {}
): Promise<PublicMedicine[]> {
  const res = await mobileApiClient.get<PublicMedicine[] | { results: PublicMedicine[] }>(
    '/inventory/public-medicines/',
    { params }
  );
  return unwrapList(res.data);
}

export async function fetchPublicPharmacies(params: {
  city?: string;
  search?: string;
} = {}): Promise<PublicPharmacy[]> {
  const res = await mobileApiClient.get<PublicPharmacy[] | { results: PublicPharmacy[] }>(
    '/pharmacies/public/',
    { params }
  );
  return unwrapList(res.data);
}

export interface CreateOrderPayload {
  pharmacy_id: number;
  fulfillment_type: 'PICKUP' | 'HOME_DELIVERY';
  delivery_address?: string;
  delivery_city?: string;
  contact_phone: string;
  customer_notes?: string;
  items: Array<{ batch_id: number; quantity: number }>;
}

export async function createOrder(payload: CreateOrderPayload): Promise<OrderRecord> {
  const res = await mobileApiClient.post<OrderRecord>('/orders/', payload);
  return res.data;
}

export async function fetchMyOrders(): Promise<OrderRecord[]> {
  const res = await mobileApiClient.get<OrderRecord[] | { results: OrderRecord[] }>(
    '/orders/my-orders/'
  );
  return unwrapList(res.data);
}

export async function fetchOrderDetail(orderId: number): Promise<OrderRecord> {
  const res = await mobileApiClient.get<OrderRecord>(`/orders/${orderId}/`);
  return res.data;
}
