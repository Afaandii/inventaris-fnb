import type { MenuItem, MenuItemFormData } from '@/types/menuItem';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface MenuItemListQuery {
  outlet_id?: number;
  product_id?: number;
  is_available?: boolean;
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

export const menuItemService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/menu-items`,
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
    query?: MenuItemListQuery,
  ): Promise<{ data: MenuItem[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.outlet_id && query.outlet_id > 0) {
        params.set('outlet_id', String(query.outlet_id));
      }
      if (query?.product_id && query.product_id > 0) {
        params.set('product_id', String(query.product_id));
      }
      if (typeof query?.is_available === 'boolean') {
        params.set('is_available', String(query.is_available));
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/product/menu-items${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<MenuItem[]> = await response.json();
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

  async getCatalogByOutlet(
    outletId: number,
  ): Promise<{ data: MenuItem[]; isLive: boolean; error?: string }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/menu-items/catalog/outlet/${outletId}`,
        {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        },
        3000,
      );

      if (!response.ok) {
        return {
          data: [],
          isLive: true,
          error: await parseBackendError(
            response,
            'Gagal memuat katalog outlet',
          ),
        };
      }

      const resJson: BackendResponse<MenuItem[]> = await response.json();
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
    data: MenuItem | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/menu-items/${id}`,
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

      const resJson: BackendResponse<MenuItem> = await response.json();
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

  async create(data: MenuItemFormData): Promise<MenuItem> {
    const payload = {
      product_id: Number(data.product_id),
      outlet_id: Number(data.outlet_id),
      sort_order: Number(data.sort_order) || 0,
      is_available: Boolean(data.is_available),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/menu-items`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menambahkan menu item'),
      );
    }

    const resJson: BackendResponse<MenuItem> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as MenuItem);
  },

  async update(id: number, data: MenuItemFormData): Promise<MenuItem> {
    const payload = {
      product_id: Number(data.product_id),
      outlet_id: Number(data.outlet_id),
      sort_order: Number(data.sort_order) || 0,
      is_available: Boolean(data.is_available),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/menu-items/${id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal memperbarui menu item'),
      );
    }

    const resJson: BackendResponse<MenuItem> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as MenuItem);
  },

  async delete(id: number): Promise<boolean> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/menu-items/${id}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menghapus menu item'),
      );
    }

    return true;
  },
};
