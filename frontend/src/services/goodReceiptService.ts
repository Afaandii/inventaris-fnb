import type {
  CreateGRData,
  GoodReceipt,
  GoodReceiptStatus,
} from '@/types/goodReceipt';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface GoodReceiptListQuery {
  purchase_id?: number;
  warehouse_id?: number;
  status?: GoodReceiptStatus;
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

export const goodReceiptService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/purchasing/good-receipts`,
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
    query?: GoodReceiptListQuery,
  ): Promise<{ data: GoodReceipt[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.purchase_id && query.purchase_id > 0) {
        params.set('purchase_id', String(query.purchase_id));
      }
      if (query?.warehouse_id && query.warehouse_id > 0) {
        params.set('warehouse_id', String(query.warehouse_id));
      }
      if (query?.status) {
        params.set('status', query.status);
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/purchasing/good-receipts${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<GoodReceipt[]> = await response.json();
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
    data: GoodReceipt | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/purchasing/good-receipts/${id}`,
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

      const resJson: BackendResponse<GoodReceipt> = await response.json();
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

  async create(data: CreateGRData): Promise<GoodReceipt> {
    const payload = {
      purchase_id: Number(data.purchase_id),
      warehouse_id: Number(data.warehouse_id),
      received_by: Number(data.received_by),
      checked_by: Number(data.checked_by),
      supplier_invoice: data.supplier_invoice.trim(),
      notes: data.notes.trim(),
      items: data.items.map((item) => {
        const mapped: Record<string, unknown> = {
          purchase_item_id: Number(item.purchase_item_id),
          ingredient_id: Number(item.ingredient_id),
          unit_id: Number(item.unit_id),
          received_qty: Number(item.received_qty),
          accepted_qty: Number(item.accepted_qty),
          rejected_qty: Number(item.rejected_qty) || 0,
          unit_cost: Number(item.unit_cost),
          batch_no: item.batch_no.trim(),
          notes: item.notes.trim(),
        };
        if (item.expiry_date) {
          mapped.expiry_date = new Date(item.expiry_date).toISOString();
        }
        return mapped;
      }),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/purchasing/good-receipts`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal membuat good receipt'),
      );
    }

    const resJson: BackendResponse<GoodReceipt> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as GoodReceipt);
  },

  async updateStatus(
    id: number,
    status: Exclude<GoodReceiptStatus, 'draft'>,
    checkedBy: number,
  ): Promise<GoodReceipt> {
    const payload = {
      status,
      checked_by: Number(checkedBy),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/purchasing/good-receipts/${id}/status`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal mengubah status good receipt'),
      );
    }

    const resJson: BackendResponse<GoodReceipt> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as GoodReceipt);
  },
};
