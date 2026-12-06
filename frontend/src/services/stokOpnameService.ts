import type {
  CreateStokOpnameFormData,
  StokOpname,
  UpdateStokOpnameStatusPayload,
  WarehouseStockSummary,
} from '@/types/stokOpname';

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

export interface StokOpnameQueryFilters {
  warehouse_id?: number;
  status?: string;
}

export const stokOpnameService = {
  async getAll(
    filters?: StokOpnameQueryFilters,
  ): Promise<{ data: StokOpname[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (filters?.warehouse_id && filters.warehouse_id > 0) {
        params.set('warehouse_id', String(filters.warehouse_id));
      }
      if (filters?.status) {
        params.set('status', filters.status);
      }

      const queryString = params.toString();
      const url = `${API_BASE_URL}/inventory/stok-opnames${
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

      const resJson: BackendResponse<StokOpname[]> = await response.json();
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

  async getStockSummary(
    warehouseId: number,
  ): Promise<{ data: WarehouseStockSummary[]; isLive: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-opnames/summary-balance?warehouse_id=${warehouseId}`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        5000,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<WarehouseStockSummary[]> =
        await response.json();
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
  ): Promise<{ data: StokOpname | null; isLive: boolean; notFound?: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-opnames/${id}`,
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

      const resJson: BackendResponse<StokOpname> = await response.json();
      const item = resJson.datas ?? resJson.data ?? null;

      return { data: item, isLive: true };
    } catch {
      return { data: null, isLive: false };
    }
  },

  async create(data: CreateStokOpnameFormData): Promise<StokOpname> {
    const payload = {
      warehouse_id: Number(data.warehouse_id),
      created_by: Number(data.created_by),
      notes: data.notes.trim(),
      items: data.items.map((item) => ({
        ingredient_id: Number(item.ingredient_id),
        unit_id: Number(item.unit_id),
        physical_qty: Number(item.physical_qty),
        remarks: item.remarks.trim(),
      })),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/inventory/stok-opnames`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      let errMsg = `Gagal membuat draft stok opname (${response.status})`;
      try {
        errMsg = extractErrorMessage(await response.json(), errMsg);
      } catch {
        // fallback errMsg
      }
      throw new Error(errMsg);
    }

    const resJson: BackendResponse<StokOpname> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as StokOpname);
  },

  async updateStatus(
    id: number,
    payload: UpdateStokOpnameStatusPayload,
  ): Promise<StokOpname> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/inventory/stok-opnames/${id}/status`,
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
      let errMsg = `Gagal memperbarui status stok opname (${response.status})`;
      try {
        errMsg = extractErrorMessage(await response.json(), errMsg);
      } catch {
        // fallback errMsg
      }
      throw new Error(errMsg);
    }

    const resJson: BackendResponse<StokOpname> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as StokOpname);
  },
};
