import type { StokBalance, StokMovementBrief } from "@/types/stokBalance";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1";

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

export const stokBalanceService = {
  /**
   * Fetch all stock balances from Golang backend API.
   * Supports optional query params: wirehouse_id & ingredient_id.
   */
  async getAll(filters?: {
    wirehouse_id?: number;
    ingredient_id?: number;
  }): Promise<{ data: StokBalance[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (filters?.wirehouse_id && filters.wirehouse_id > 0) {
        params.set("wirehouse_id", String(filters.wirehouse_id));
      }
      if (filters?.ingredient_id && filters.ingredient_id > 0) {
        params.set("ingredient_id", String(filters.ingredient_id));
      }

      const queryString = params.toString();
      const url = `${API_BASE_URL}/inventory/stok-balances${
        queryString ? `?${queryString}` : ""
      }`;

      const response = await fetchWithTimeout(
        url,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
        3000,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<StokBalance[]> = await response.json();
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
   * Fetch single stock balance by ID from Golang backend API.
   */
  async getById(id: number): Promise<{
    data: StokBalance | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-balances/${id}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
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

      const resJson: BackendResponse<StokBalance> = await response.json();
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

  /**
   * Fetch related stock movements for a given warehouse & ingredient (read-only audit trail).
   */
  async getMovementsByScope(
    wirehouseId: number,
    ingredientId: number,
  ): Promise<{ data: StokMovementBrief[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (wirehouseId > 0) params.set("wirehouse_id", String(wirehouseId));
      if (ingredientId > 0) params.set("ingredient_id", String(ingredientId));

      const response = await fetchWithTimeout(
        `${API_BASE_URL}/inventory/stok-movements?${params.toString()}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
        3000,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<StokMovementBrief[]> =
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
};
