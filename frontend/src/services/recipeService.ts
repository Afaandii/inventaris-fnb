import type { Recipe, RecipeFormData } from '@/types/recipe';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
}

export interface RecipeListQuery {
  product_id?: number;
  outlet_id?: number;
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

export const recipeService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/recipes`,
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
    query?: RecipeListQuery,
  ): Promise<{ data: Recipe[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (query?.product_id && query.product_id > 0) {
        params.set('product_id', String(query.product_id));
      }
      if (query?.outlet_id && query.outlet_id > 0) {
        params.set('outlet_id', String(query.outlet_id));
      }
      if (typeof query?.is_active === 'boolean') {
        params.set('is_active', String(query.is_active));
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/product/recipes${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<Recipe[]> = await response.json();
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
    data: Recipe | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/recipes/${id}`,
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

      const resJson: BackendResponse<Recipe> = await response.json();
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

  async create(data: RecipeFormData): Promise<Recipe> {
    const payload = {
      product_id: Number(data.product_id),
      outlet_id: Number(data.outlet_id),
      yield_qty: Number(data.yield_qty),
      yield_unit: data.yield_unit.trim(),
      instruction: data.instruction.trim(),
      recipe_version: data.recipe_version.trim(),
      notes: data.notes.trim(),
      is_active: Boolean(data.is_active),
      items: (data.items ?? []).map((item) => ({
        ingredient_id: Number(item.ingredient_id),
        unit_id: Number(item.unit_id),
        quantity: Number(item.quantity),
      })),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/recipes`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menyimpan resep'),
      );
    }

    const resJson: BackendResponse<Recipe> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Recipe);
  },

  async update(
    id: number,
    data: Omit<RecipeFormData, 'items'>,
  ): Promise<Recipe> {
    const payload = {
      product_id: Number(data.product_id),
      outlet_id: Number(data.outlet_id),
      yield_qty: Number(data.yield_qty),
      yield_unit: data.yield_unit.trim(),
      instruction: data.instruction.trim(),
      recipe_version: data.recipe_version.trim(),
      notes: data.notes.trim(),
      is_active: Boolean(data.is_active),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/recipes/${id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal memperbarui resep'),
      );
    }

    const resJson: BackendResponse<Recipe> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as Recipe);
  },

  async delete(id: number): Promise<boolean> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/recipes/${id}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menghapus resep'),
      );
    }

    return true;
  },
};
