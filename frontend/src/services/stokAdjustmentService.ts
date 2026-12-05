import type {
  StokAdjustment,
  StokAdjustmentFormData,
} from '@/types/stokAdjustment';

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

export interface StokAdjustmentQueryFilters {
  warehouse_id?: number;
  ingredient_id?: number;
}

export const stokAdjustmentService = {
  /**
   * Fetch all stock adjustments from Golang backend API.
   * Note: backend query param is `warehouse_id` and `ingredient_id`.
   */
  async getAll(
    filters?: StokAdjustmentQueryFilters,
  ): Promise<{ data: StokAdjustment[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (filters?.warehouse_id && filters.warehouse_id > 0) {
        params.set('warehouse_id', String(filters.warehouse_id));
      }
      if (filters?.ingredient_id && filters.ingredient_id > 0) {
        params.set('ingredient_id', String(filters.ingredient_id));
      }

      const queryString = params.toString();
      const url = `${API_BASE_URL}/inventory/stok-adjustments${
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

      const resJson: BackendResponse<StokAdjustment[]> = await response.json();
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

  /**
   * Fetch single stock adjustment by ID.
   */
  async getById(
    id: number,
  ): Promise<{ data: StokAdjustment | null; isLive: boolean; notFound?: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-adjustments/${id}`,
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

      const resJson: BackendResponse<StokAdjustment> = await response.json();
      const item = resJson.datas ?? resJson.data ?? null;

      return { data: item, isLive: true };
    } catch {
      return { data: null, isLive: false };
    }
  },

  /**
   * Create and immediately execute a stock adjustment in Golang backend.
   * `qty` is the desired final physical stock count (>= 1 integer).
   */
  async create(data: StokAdjustmentFormData): Promise<StokAdjustment> {
    const payload = {
      warehouse_id: Number(data.warehouse_id),
      ingredient_id: Number(data.ingredient_id),
      created_by: Number(data.created_by),
      qty: Math.round(Number(data.qty)),
      reason: data.reason.trim(),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/inventory/stok-adjustments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      let errMsg = `Gagal menyimpan penyesuaian stok (${response.status})`;
      try {
        const errJson = await response.json();
        if (typeof errJson.error === 'string' && errJson.error) {
          errMsg = errJson.error;
        } else if (errJson.message) {
          errMsg = errJson.message;
        }
      } catch {
        // fallback errMsg
      }
      throw new Error(errMsg);
    }

    const resJson: BackendResponse<StokAdjustment> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as StokAdjustment);
  },
};
