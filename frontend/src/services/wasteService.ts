import type { Waste, WasteFormData } from '@/types/waste';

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

export interface WasteQueryFilters {
  warehouse_id?: number;
  ingredient_id?: number;
}

export const wasteService = {
  async getAll(
    filters?: WasteQueryFilters,
  ): Promise<{ data: Waste[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (filters?.warehouse_id && filters.warehouse_id > 0) {
        params.set('warehouse_id', String(filters.warehouse_id));
      }
      if (filters?.ingredient_id && filters.ingredient_id > 0) {
        params.set('ingredient_id', String(filters.ingredient_id));
      }

      const queryString = params.toString();
      const url = `${API_BASE_URL}/inventory/wastes${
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

      const resJson: BackendResponse<Waste[]> = await response.json();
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
  ): Promise<{ data: Waste | null; isLive: boolean; notFound?: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/wastes/${id}`,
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

      const resJson: BackendResponse<Waste> = await response.json();
      const item = resJson.datas ?? resJson.data ?? null;

      return { data: item, isLive: true };
    } catch {
      return { data: null, isLive: false };
    }
  },

  async create(data: WasteFormData): Promise<Waste> {
    const payload = {
      warehouse_id: Number(data.warehouse_id),
      ingredient_id: Number(data.ingredient_id),
      created_by: Number(data.created_by),
      qty: Math.round(Number(data.qty)),
      reason: data.reason.trim(),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/inventory/wastes`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      let errMsg = `Gagal mencatat waste (${response.status})`;
      try {
        errMsg = extractErrorMessage(await response.json(), errMsg);
      } catch {
        // fallback errMsg
      }
      throw new Error(errMsg);
    }

    const resJson: BackendResponse<Waste> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Waste);
  },
};
