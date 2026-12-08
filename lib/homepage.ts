import { BASE_URL } from "./api";
import { authFetch } from "./http";
import { mapHomeSection, type HomeSectionData, type RawHomeSection } from "./api";
import type { StoreCategory } from "./storefront";

export type AdminHomeSection = HomeSectionData & {
  is_active: boolean;
  category: number | null;
  category_name: string;
  brand: number | null;
  brand_name: string;
  sales_window_days: number;
  min_discount_percent: number;
  sort_by: string;
  manual_product_ids: number[];
  manual_category_ids: number[];
  manual_brand_ids: number[];
  updated_at: string | null;
};

export type HomeSectionPayload = {
  title?: string;
  eyebrow?: string;
  description?: string;
  section_type?: "products" | "categories" | "brands";
  source?: string;
  category?: number | null;
  brand?: number | null;
  limit?: number;
  sales_window_days?: number;
  min_discount_percent?: number;
  sort_by?: string;
  layout?: "rail" | "grid";
  cta_label?: string;
  cta_url?: string;
  order?: number;
  is_active?: boolean;
  product_ids?: number[];
  category_ids?: number[];
  brand_ids?: number[];
};

async function parseError(res: Response) {
  try {
    const data = await res.json();
    if (typeof data === "string") return data;
    if (data?.detail) return data.detail;
    const firstKey = Object.keys(data ?? {})[0];
    if (firstKey) {
      const value = data[firstKey];
      return `${firstKey}: ${Array.isArray(value) ? value.join(", ") : value}`;
    }
  } catch {
    // ignore non-JSON errors
  }
  return `Request failed (${res.status})`;
}

export async function getAdminHomeSections(): Promise<AdminHomeSection[]> {
  const res = await authFetch(`${BASE_URL}/home/all/?include_inactive=true`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();

  return ((Array.isArray(data) ? data : []) as RawHomeSection[]).map((section) => ({
    ...mapHomeSection(section),
    is_active: Boolean(section.is_active),
    category: section.category ?? null,
    category_name: section.category_name ?? "",
    brand: section.brand ?? null,
    brand_name: section.brand_name ?? "",
    sales_window_days: Number(section.sales_window_days ?? 30),
    min_discount_percent: Number(section.min_discount_percent ?? 0),
    sort_by: section.sort_by ?? "newest",
    manual_product_ids: section.manual_product_ids ?? [],
    manual_category_ids: section.manual_category_ids ?? [],
    manual_brand_ids: section.manual_brand_ids ?? [],
    updated_at: section.updated_at ?? null,
  }));
}

export async function createHomeSection(
  payload: HomeSectionPayload
): Promise<AdminHomeSection> {
  const res = await authFetch(`${BASE_URL}/home/sections/create/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return {
    ...mapHomeSection(data),
    is_active: Boolean(data.is_active),
    category: data.category ?? null,
    category_name: data.category_name ?? "",
    brand: data.brand ?? null,
    brand_name: data.brand_name ?? "",
    sales_window_days: Number(data.sales_window_days ?? 30),
    min_discount_percent: Number(data.min_discount_percent ?? 0),
    sort_by: data.sort_by ?? "newest",
    manual_product_ids: data.manual_product_ids ?? [],
    manual_category_ids: data.manual_category_ids ?? [],
    manual_brand_ids: data.manual_brand_ids ?? [],
    updated_at: data.updated_at ?? null,
  };
}

export async function updateHomeSection(
  id: number,
  payload: HomeSectionPayload
): Promise<AdminHomeSection> {
  const res = await authFetch(`${BASE_URL}/home/sections/update/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await res.json();
  return {
    ...mapHomeSection(data),
    is_active: Boolean(data.is_active),
    category: data.category ?? null,
    category_name: data.category_name ?? "",
    brand: data.brand ?? null,
    brand_name: data.brand_name ?? "",
    sales_window_days: Number(data.sales_window_days ?? 30),
    min_discount_percent: Number(data.min_discount_percent ?? 0),
    sort_by: data.sort_by ?? "newest",
    manual_product_ids: data.manual_product_ids ?? [],
    manual_category_ids: data.manual_category_ids ?? [],
    manual_brand_ids: data.manual_brand_ids ?? [],
    updated_at: data.updated_at ?? null,
  };
}

export async function deleteHomeSection(id: number) {
  const res = await authFetch(`${BASE_URL}/home/sections/delete/${id}/`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function reorderHomeSections(
  sections: { id: number; order: number }[]
) {
  const res = await authFetch(`${BASE_URL}/home/sections/reorder/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sections }),
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function getAdminCategories(): Promise<StoreCategory[]> {
  const res = await authFetch(`${BASE_URL}/product/category/?all=true`, {
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.response ?? []) as StoreCategory[];
}

export type AdminBrandOption = {
  id: number;
  name: string;
  slug?: string | null;
  image_original?: string | null;
};

export async function getAdminBrands(): Promise<AdminBrandOption[]> {
  const res = await authFetch(`${BASE_URL}/brand/all/?all=true`, {
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.response ?? []) as AdminBrandOption[];
}
