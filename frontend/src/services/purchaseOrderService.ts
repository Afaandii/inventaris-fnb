import type {
  CreatePOData,
  PurchaseOrder,
  PurchaseStatus,
} from '@/types/purchaseOrder';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface PurchaseOrderListQuery {
  supplier_id?: number;
  warehouse_id?: number;
  status?: PurchaseStatus;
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

export const purchaseOrderService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/purchasing/purchase-orders`,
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
    query?: PurchaseOrderListQuery,
  ): Promise<{ data: PurchaseOrder[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.supplier_id && query.supplier_id > 0) {
        params.set('supplier_id', String(query.supplier_id));
      }
      if (query?.warehouse_id && query.warehouse_id > 0) {
        params.set('warehouse_id', String(query.warehouse_id));
      }
      if (query?.status) {
        params.set('status', query.status);
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/purchasing/purchase-orders${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<PurchaseOrder[]> = await response.json();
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
    data: PurchaseOrder | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/purchasing/purchase-orders/${id}`,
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

      const resJson: BackendResponse<PurchaseOrder> = await response.json();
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

  async create(data: CreatePOData): Promise<PurchaseOrder> {
    const payload: Record<string, unknown> = {
      supplier_id: Number(data.supplier_id),
      warehouse_id: Number(data.warehouse_id),
      created_by: Number(data.created_by),
      notes: data.notes.trim(),
      items: data.items.map((item) => ({
        ingredient_id: Number(item.ingredient_id),
        unit_id: Number(item.unit_id),
        qty: Math.max(1, Math.floor(Number(item.qty))),
        unit_price: Number(item.unit_price),
      })),
    };

    if (data.expected_date) {
      payload.expected_date = new Date(data.expected_date).toISOString();
    }

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/purchasing/purchase-orders`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal membuat purchase order'),
      );
    }

    const resJson: BackendResponse<PurchaseOrder> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as PurchaseOrder);
  },

  async updateStatus(
    id: number,
    status: Exclude<PurchaseStatus, 'draft'>,
    approvedBy: number,
  ): Promise<PurchaseOrder> {
    const payload = {
      status,
      approved_by: Number(approvedBy),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/purchasing/purchase-orders/${id}/status`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal mengubah status PO'),
      );
    }

    const resJson: BackendResponse<PurchaseOrder> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as PurchaseOrder);
  },
};
