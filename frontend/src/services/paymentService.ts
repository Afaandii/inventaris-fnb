import type {
  CreatePaymentData,
  Payment,
  PaymentMethod,
  PaymentProvider,
  PaymentStatus,
} from '@/types/payment';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface PaymentListQuery {
  sales_order_id?: number;
  status?: PaymentStatus;
  method?: PaymentMethod;
  provider?: PaymentProvider;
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

export const paymentService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/sales/payments`,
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
    query?: PaymentListQuery,
  ): Promise<{ data: Payment[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.sales_order_id && query.sales_order_id > 0) {
        params.set('sales_order_id', String(query.sales_order_id));
      }
      if (query?.status) {
        params.set('status', query.status);
      }
      if (query?.method) {
        params.set('method', query.method);
      }
      if (query?.provider) {
        params.set('provider', query.provider);
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/sales/payments${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<Payment[]> = await response.json();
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
    data: Payment | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/sales/payments/${id}`,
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

      const resJson: BackendResponse<Payment> = await response.json();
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

  async create(data: CreatePaymentData): Promise<Payment> {
    const payload: Record<string, unknown> = {
      sales_order_id: Number(data.sales_order_id),
      payment_method: data.payment_method,
      paid_amount: Number(data.paid_amount),
      reference_number: data.reference_number?.trim() || '',
      payment_reference: data.payment_reference?.trim() || '',
    };

    if (
      data.payment_method === 'cash' &&
      data.cash_received !== undefined &&
      data.cash_received >= 0
    ) {
      payload.cash_received = Number(data.cash_received);
    }

    if (data.payment_provider) {
      payload.payment_provider = data.payment_provider;
    }

    if (data.payment_status) {
      payload.payment_status = data.payment_status;
    }

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/sales/payments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal mencatat pembayaran'),
      );
    }

    const resJson: BackendResponse<Payment> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Payment);
  },
};
