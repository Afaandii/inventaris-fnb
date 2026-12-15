import type {
  CreateSalesOrderData,
  DiningTable,
  OrderPaymentStatus,
  OrderStatus,
  OrderType,
  SalesOrder,
} from '@/types/salesOrder';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface SalesOrderListQuery {
  outlet_id?: number;
  cashier_id?: number;
  table_id?: number;
  status?: OrderStatus;
  payment_status?: OrderPaymentStatus;
  order_type?: OrderType;
  start_date?: string;
  end_date?: string;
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

export const salesOrderService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/sales/orders`,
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
    query?: SalesOrderListQuery,
  ): Promise<{ data: SalesOrder[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.outlet_id && query.outlet_id > 0) {
        params.set('outlet_id', String(query.outlet_id));
      }
      if (query?.cashier_id && query.cashier_id > 0) {
        params.set('cashier_id', String(query.cashier_id));
      }
      if (query?.table_id && query.table_id > 0) {
        params.set('table_id', String(query.table_id));
      }
      if (query?.status) {
        params.set('status', query.status);
      }
      if (query?.payment_status) {
        params.set('payment_status', query.payment_status);
      }
      if (query?.order_type) {
        params.set('order_type', query.order_type);
      }
      if (query?.start_date) {
        params.set('start_date', query.start_date);
      }
      if (query?.end_date) {
        params.set('end_date', query.end_date);
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/sales/orders${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<SalesOrder[]> = await response.json();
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
    data: SalesOrder | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/sales/orders/${id}`,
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

      const resJson: BackendResponse<SalesOrder> = await response.json();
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

  async create(data: CreateSalesOrderData): Promise<SalesOrder> {
    const payload: Record<string, unknown> = {
      outlet_id: Number(data.outlet_id),
      cashier_id: Number(data.cashier_id),
      order_type: data.order_type,
      customer_name: data.customer_name?.trim() || '',
      discount_amount: Number(data.discount_amount) || 0,
      tax_amount: Number(data.tax_amount) || 0,
      service_charge: Number(data.service_charge) || 0,
      notes: data.notes?.trim() || '',
      items: data.items.map((item) => ({
        product_variant_id: Number(item.product_variant_id),
        quantity: Number(item.quantity),
        discount_amount: Number(item.discount_amount) || 0,
        notes: item.notes?.trim() || '',
      })),
    };

    if (data.order_type === 'dine_in' && data.table_id && data.table_id > 0) {
      payload.table_id = Number(data.table_id);
    }

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/sales/orders`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal membuat Sales Order'),
      );
    }

    const resJson: BackendResponse<SalesOrder> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as SalesOrder);
  },

  async updateStatus(
    id: number,
    status: OrderStatus,
    userId: number,
  ): Promise<SalesOrder> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/sales/orders/${id}/status`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          user_id: Number(userId),
        }),
      },
      8000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal memperbarui status Sales Order'),
      );
    }

    const resJson: BackendResponse<SalesOrder> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as SalesOrder);
  },

  async cancelOrder(id: number, userId: number): Promise<SalesOrder> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/sales/orders/${id}/cancel`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: Number(userId),
        }),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal membatalkan Sales Order'),
      );
    }

    const resJson: BackendResponse<SalesOrder> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as SalesOrder);
  },

  async getDiningTables(
    outletId?: number,
  ): Promise<{ data: DiningTable[]; isLive: boolean }> {
    try {
      const qs = outletId && outletId > 0 ? `?outlet_id=${outletId}` : '';
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/reservations/dining-tables${qs}`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        3000,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const resJson: BackendResponse<DiningTable[]> = await response.json();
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
};
