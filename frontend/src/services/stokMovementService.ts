import type { StokMovement } from '@/types/stokMovement';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

/**
 * Fetch wrapper with configurable timeout via AbortController
 */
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

export interface StokMovementQueryFilters {
  wirehouse_id?: number;
  ingredient_id?: number;
  movement_type?: string;
  start_date?: string;
  end_date?: string;
}

export const stokMovementService = {
  /**
   * Fetch all stock movements from Golang backend API.
   * Supports optional query params: wirehouse_id, ingredient_id, movement_type, start_date, end_date.
   */
  async getAll(
    filters?: StokMovementQueryFilters,
  ): Promise<{ data: StokMovement[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (filters?.wirehouse_id && filters.wirehouse_id > 0) {
        params.set('wirehouse_id', String(filters.wirehouse_id));
      }
      if (filters?.ingredient_id && filters.ingredient_id > 0) {
        params.set('ingredient_id', String(filters.ingredient_id));
      }
      if (filters?.movement_type) {
        params.set('movement_type', filters.movement_type);
      }
      if (filters?.start_date && filters?.end_date) {
        params.set('start_date', filters.start_date);
        params.set('end_date', filters.end_date);
      }

      const queryString = params.toString();
      const url = `${API_BASE_URL}/inventory/stok-movements${
        queryString ? `?${queryString}` : ''
      }`;

      const response = await fetchWithTimeout(
        url,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        },
        3000,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<StokMovement[]> = await response.json();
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
   * Fetch single stock movement by ID from Golang backend API.
   */
  async getById(
    id: number,
  ): Promise<{ data: StokMovement | null; isLive: boolean; notFound?: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-movements/${id}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        },
        3000,
      );

      if (response.status === 404) {
        return {
          data: null,
          isLive: true,
          notFound: true,
        };
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<StokMovement> = await response.json();
      const item = resJson.datas ?? resJson.data ?? null;

      return {
        data: item,
        isLive: true,
      };
    } catch {
      return {
        data: null,
        isLive: false,
      };
    }
  },
};
