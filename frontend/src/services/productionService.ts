import type {
  CreateProductionData,
  Production,
  ProductionStatus,
  StockCheckResult,
} from '@/types/production';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface ProductionListQuery {
  product_id?: number;
  warehouse_id?: number;
  outlet_id?: number;
  status?: ProductionStatus;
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

const parseBackendError = async (
  response: Response,
  fallbackMessage: string,
): Promise<string> => {
  try {
    const errJson = await response.json();
    if (errJson?.error && typeof errJson.error === 'object') {
      const details = Object.values(errJson.error as Record<string, unknown>)
        .filter(Boolean)
        .join(', ');
      if (details) return details;
    }
    if (typeof errJson?.error === 'string' && errJson.error.trim()) {
      return errJson.error;
    }
    if (errJson?.message) {
      return errJson.message;
    }
  } catch {
    // use fallback
  }
  return `${fallbackMessage} (${response.status})`;
};

export const productionService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/production/productions`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        3000,
      );
      return response.ok;
    } catch {
      return false;
    }
  },

  async getAll(
    query?: ProductionListQuery,
  ): Promise<{ data: Production[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.product_id && query.product_id > 0) {
        params.set('product_id', String(query.product_id));
      }
      if (query?.warehouse_id && query.warehouse_id > 0) {
        params.set('warehouse_id', String(query.warehouse_id));
      }
      if (query?.outlet_id && query.outlet_id > 0) {
        params.set('outlet_id', String(query.outlet_id));
      }
      if (query?.status) {
        params.set('status', query.status);
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/production/productions${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<Production[]> = await response.json();
      const list = resJson.datas ?? resJson.data ?? [];

      return {
        data: list,
        isLive: true,
      };
    } catch {
      return {
        data: [],
        isLive: false,
      };
    }
  },

  async getById(id: number): Promise<{
    data: Production | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/production/productions/${id}`,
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

      const resJson: BackendResponse<Production> = await response.json();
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

  async checkStockRequirement(id: number): Promise<{
    data: StockCheckResult | null;
    isLive: boolean;
    error?: string;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/production/productions/${id}/check-stock`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        5000,
      );

      if (!response.ok) {
        return {
          data: null,
          isLive: true,
          error: await parseBackendError(
            response,
            'Gagal melakukan simulasi kebutuhan stok',
          ),
        };
      }

      const resJson: BackendResponse<StockCheckResult> = await response.json();
      return {
        data: resJson.datas ?? resJson.data ?? null,
        isLive: true,
      };
    } catch {
      return {
        data: null,
        isLive: false,
      };
    }
  },

  async create(data: CreateProductionData): Promise<Production> {
    const payload: Record<string, unknown> = {
      outlet_id: Number(data.outlet_id),
      warehouse_id: Number(data.warehouse_id),
      unit_id: Number(data.unit_id),
      created_by: Number(data.created_by),
      product_id: Number(data.product_id),
      qty: Number(data.qty),
      notes: data.notes.trim(),
    };

    if (data.production_date) {
      payload.production_date = new Date(data.production_date).toISOString();
    }

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/production/productions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal membuat batch produksi'),
      );
    }

    const resJson: BackendResponse<Production> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Production);
  },

  async updateStatus(
    id: number,
    status: Exclude<ProductionStatus, 'draft'>,
    userId: number,
  ): Promise<Production> {
    const payload = {
      status,
      user_id: Number(userId),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/production/productions/${id}/status`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal mengubah status produksi'),
      );
    }

    const resJson: BackendResponse<Production> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Production);
  },
};
