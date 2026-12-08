import type {
  ProductVariant,
  ProductVariantFormData,
} from '@/types/productVariant';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface ProductVariantListQuery {
  product_id?: number;
  is_active?: boolean;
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

export const productVariantService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/variants`,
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
    query?: ProductVariantListQuery,
  ): Promise<{ data: ProductVariant[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.product_id && query.product_id > 0) {
        params.set('product_id', String(query.product_id));
      }
      if (typeof query?.is_active === 'boolean') {
        params.set('is_active', String(query.is_active));
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/product/variants${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<ProductVariant[]> = await response.json();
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
    data: ProductVariant | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/variants/${id}`,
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

      const resJson: BackendResponse<ProductVariant> = await response.json();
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

  async create(data: ProductVariantFormData): Promise<ProductVariant> {
    const payload = {
      product_id: Number(data.product_id),
      variant_name: data.variant_name.trim(),
      sell_price: Number(data.sell_price),
      cost_price: Number(data.cost_price),
      barcode: data.barcode.trim(),
      is_available: Boolean(data.is_available),
      is_active: Boolean(data.is_active),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/variants`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menyimpan varian produk'),
      );
    }

    const resJson: BackendResponse<ProductVariant> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as ProductVariant);
  },

  async update(
    id: number,
    data: ProductVariantFormData,
  ): Promise<ProductVariant> {
    const payload = {
      product_id: Number(data.product_id),
      variant_name: data.variant_name.trim(),
      sell_price: Number(data.sell_price),
      cost_price: Number(data.cost_price),
      barcode: data.barcode.trim(),
      is_available: Boolean(data.is_available),
      is_active: Boolean(data.is_active),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/variants/${id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal memperbarui varian produk'),
      );
    }

    const resJson: BackendResponse<ProductVariant> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as ProductVariant);
  },

  async delete(id: number): Promise<boolean> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/variants/${id}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menghapus varian produk'),
      );
    }

    return true;
  },
};
