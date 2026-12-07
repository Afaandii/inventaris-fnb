import type { Product, ProductFormData, ProductType } from '@/types/product';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface ProductListQuery {
  category_id?: number;
  prod_type?: ProductType;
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

export const productService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/products`,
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
    query?: ProductListQuery,
  ): Promise<{ data: Product[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.category_id && query.category_id > 0) {
        params.set('category_id', String(query.category_id));
      }
      if (query?.prod_type) {
        params.set('prod_type', query.prod_type);
      }
      if (typeof query?.is_active === 'boolean') {
        params.set('is_active', String(query.is_active));
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/product/products${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<Product[]> = await response.json();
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

  async getById(
    id: number,
  ): Promise<{ data: Product | null; isLive: boolean; notFound?: boolean }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/products/${id}`,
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

      const resJson: BackendResponse<Product> = await response.json();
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

  async create(data: ProductFormData): Promise<Product> {
    const payload = {
      category_id: Number(data.category_id),
      prod_name: data.prod_name.trim(),
      sku: data.sku.trim(),
      prod_type: data.prod_type,
      is_available: Boolean(data.is_available),
      is_active: Boolean(data.is_active),
      description: data.description.trim(),
      prod_thumbnail: data.prod_thumbnail.trim(),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/products`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menyimpan produk'),
      );
    }

    const resJson: BackendResponse<Product> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Product);
  },

  async update(id: number, data: ProductFormData): Promise<Product> {
    const payload = {
      category_id: Number(data.category_id),
      prod_name: data.prod_name.trim(),
      sku: data.sku.trim(),
      prod_type: data.prod_type,
      is_available: Boolean(data.is_available),
      is_active: Boolean(data.is_active),
      description: data.description.trim(),
      prod_thumbnail: data.prod_thumbnail.trim(),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/products/${id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal memperbarui produk'),
      );
    }

    const resJson: BackendResponse<Product> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Product);
  },

  async delete(id: number): Promise<boolean> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/products/${id}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menghapus produk'),
      );
    }

    return true;
  },
};
