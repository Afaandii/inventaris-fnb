import type {
  RecipeItem,
  RecipeItemCreateData,
  RecipeItemUpdateData,
} from '@/types/recipeItem';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

interface BackendResponse<T> {
  status: string;
  message: string;
  datas?: T;
  data?: T;
  error?: unknown;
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

export const recipeItemService = {
  async checkBackend(): Promise<boolean> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/recipe-items`,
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
    recipeId?: number,
  ): Promise<{ data: RecipeItem[]; isLive: boolean }> {
    try {
      const params = new URLSearchParams();
      if (recipeId && recipeId > 0) {
        params.set('recipe_id', String(recipeId));
      }
      const qs = params.toString();
      const url = `${API_BASE_URL}/product/recipe-items${qs ? `?${qs}` : ''}`;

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

      const resJson: BackendResponse<RecipeItem[]> = await response.json();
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
    data: RecipeItem | null;
    isLive: boolean;
    notFound?: boolean;
  }> {
    try {
      const response = await fetchWithTimeout(
        `${API_BASE_URL}/product/recipe-items/${id}`,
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

      const resJson: BackendResponse<RecipeItem> = await response.json();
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

  async create(data: RecipeItemCreateData): Promise<RecipeItem> {
    const payload = {
      recipe_id: Number(data.recipe_id),
      ingredient_id: Number(data.ingredient_id),
      unit_id: Number(data.unit_id),
      quantity: Number(data.quantity),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/recipe-items`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menambahkan item resep'),
      );
    }

    const resJson: BackendResponse<RecipeItem> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as RecipeItem);
  },

  async update(id: number, data: RecipeItemUpdateData): Promise<RecipeItem> {
    const payload = {
      ingredient_id: Number(data.ingredient_id),
      unit_id: Number(data.unit_id),
      quantity: Number(data.quantity),
    };

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/recipe-items/${id}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal memperbarui item resep'),
      );
    }

    const resJson: BackendResponse<RecipeItem> = await response.json();
    return resJson.datas ?? resJson.data ?? ({} as RecipeItem);
  },

  async delete(id: number): Promise<boolean> {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/product/recipe-items/${id}`,
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      },
      5000,
    );

    if (!response.ok) {
      throw new Error(
        await parseBackendError(response, 'Gagal menghapus item resep'),
      );
    }

    return true;
  },
};
