import type {
  CreateStokTransferFormData,
  StokTransfer,
  UpdateStokTransferStatusPayload,
} from '@/types/stokTransfer';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {},
  timeoutMs = 3000,
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timeoutId);
  }
};

function extractErrorMessage(errJson: unknown, fallback: string): string {
  if (!errJson || typeof errJson !== 'object') return fallback;
  const obj = errJson as { error?: unknown; message?: unknown };
  if (typeof obj.error === 'string' && obj.error) return obj.error;
  if (typeof obj.message === 'string' && obj.message) return obj.message;
  return fallback;
}

export interface StokTransferQueryFilters {
  warehouse_from?: number;
  warehouse_to?: number;
  status?: string;
}

export const stokTransferService = {
  async getAll(
    filters?: StokTransferQueryFilters,
  ): Promise<{ data: StokTransfer[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (filters?.warehouse_from && filters.warehouse_from > 0) {
        params.set('warehouse_from', String(filters.warehouse_from));
      }
      if (filters?.warehouse_to && filters.warehouse_to > 0) {
        params.set('warehouse_to', String(filters.warehouse_to));
      }
      if (filters?.status) {
        params.set('status', filters.status);
      }

      const queryString = params.toString();
      const url = `${API_BASE_URL}/inventory/stok-transfers${
        queryString ? `?${queryString}` : ''
      }`;

      const response = await fetchWithTimeout(
        url,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        3000,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<StokTransfer[]> = await response.json();
      const list = resJson.datas ?? resJson.data ?? [];

      return {
        data: Array.isArray(list) ? list : [],
        isLive: true,
      };
    } catch {
      return {
        data: [],
        isLive: false,
      };
    }
  },

  async getById(
    id: number,
  ): Promise<{ data: StokTransfer | null; isLive: boolean; notFound?: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-transfers/${id}`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        3000,
      );

      if (response.status === 404) {
        return { data: null, isLive: true, notFound: true };
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<StokTransfer> = await response.json();
      const item = resJson.datas ?? resJson.data ?? null;

      return { data: item, isLive: true };
    } catch {
      return { data: null, isLive: false };
    }
  },

  async create(data: CreateStokTransferFormData): Promise<StokTransfer> {
    const payload = {
      warehouse_from: Number(data.warehouse_from),
      warehouse_to: Number(data.warehouse_to),
      created_by: Number(data.created_by),
      notes: data.notes.trim(),
      items: data.items.map((item) => ({
        ingredient_id: Number(item.ingredient_id),
        unit_id: Number(item.unit_id),
        qty: Math.round(Number(item.qty)),
        remarks: item.remarks.trim(),
      })),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/inventory/stok-transfers`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      let errMsg = `Gagal membuat draft transfer (${response.status})`;
      try {
        errMsg = extractErrorMessage(await response.json(), errMsg);
      } catch {
        // fallback errMsg
      }
      throw new Error(errMsg);
    }

    const resJson: BackendResponse<StokTransfer> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as StokTransfer);
  },

  async updateStatus(
    id: number,
    payload: UpdateStokTransferStatusPayload,
  ): Promise<StokTransfer> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/inventory/stok-transfers/${id}/status`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: payload.status,
          approved_by: Number(payload.approved_by),
        }),
      },
      5000,
    );

    if (!response.ok) {
      let errMsg = `Gagal memperbarui status transfer (${response.status})`;
      try {
        errMsg = extractErrorMessage(await response.json(), errMsg);
      } catch {
        // fallback errMsg
      }
      throw new Error(errMsg);
    }

    const resJson: BackendResponse<StokTransfer> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as StokTransfer);
  },
};
