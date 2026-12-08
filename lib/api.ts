

import { apiClient } from "../lib/apiClient";
import { authFetch } from "./http";
import { toStoreProduct, type ApiProduct } from "./storefront";


export const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

// lib/api.ts
export async function getBrands(opts?: {
  shopOnly?: boolean;
  includeAll?: boolean;
}) {
  try {
    const query = opts?.shopOnly
      ? "?shop=true"
      : opts?.includeAll
        ? "?all=true"
        : "";
    const url = `${BASE_URL}/brand/all/${query}`;
    const res = await authFetch(url, {
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("API ERROR:", res.status);
      return [];
    }

    const data = await res.json();
    return data.response || [];
  } catch (err) {
    console.error("FETCH ERROR:", err);
    return [];
  }
}


export async function getProductsByBrand(brandId: number) {
  try {
    const res = await authFetch(
      `${BASE_URL}/brand/${brandId}/product/`,
      {
        cache: "no-store",
      }
    );

    if (!res.ok) {
      console.error("API ERROR:", res.status);
      return [];
    }

    const data = await res.json();
    const products = data.response || [];

    // Transform products to have proper price fields
    return products.map((p: any) => ({
      id: p.id,
      name: p.name,
      price: p.price?.selling_price ?? p.price ?? 0,
      originalPrice: p.price?.mrp ?? 0,
      image: p.image
        ? p.image.startsWith("http")
          ? p.image
          : `${BASE_URL}${p.image}`
        : "/1.png",
      brand: p.brand?.name ?? "",
      brandName: p.brand?.name ?? "",
      ratingAverage: p.rating_average ?? null,
      reviewCount: p.review_count ?? 0,
      inStock: p.is_in_stock ?? Number(p.stock ?? 0) > 0,
      stock: Number(p.stock ?? 0),
    }));
  } catch (err) {
    console.error("FETCH ERROR:", err);
    return [];
  }
}



export async function createBrand(data: {
  name: string;
  description?: string;
  image?: File;
}) {
  const formData = new FormData();

  formData.append("name", data.name);

  if (data.description) {
    formData.append("description", data.description);
  }

  if (data.image) {
    formData.append("image_original", data.image);
  }

  const res = await authFetch(`${BASE_URL}/brand/new/`, {
    method: "POST",
    body: formData,
  });

  const text = await res.text();

  let result;

  try {
    result = JSON.parse(text);
  } catch {
    console.error("Non-JSON response:", text);
    throw new Error(
      `API returned ${res.status} instead of JSON`
    );
  }

  if (!res.ok) {
    console.error("Create brand error:", res.status, result);
    throw new Error(
      result?.errors?.name?.[0] ||
        result?.name?.[0] ||
        result?.detail ||
        "Failed to create brand"
    );
  }

  return result;
}

export type HomeBrandData = {
  id: number;
  name: string;
  slug?: string | null;
  image?: string | null;
  description?: string | null;
};

export type HomeSectionData = {
  id: number;
  title: string;
  eyebrow: string;
  description: string;
  section_type: "products" | "categories" | "brands";
  source: string;
  layout: "rail" | "grid";
  limit: number;
  order: number;
  cta_label: string;
  cta_url: string;
  resolved_count?: number;
  products: import("./storefront").StoreProduct[];
  categories: import("./storefront").StoreCategory[];
  brands: HomeBrandData[];
};

function absoluteMedia(url?: string | null) {
  if (!url) return null;
  return url.startsWith("http") ? url : `${BASE_URL}${url}`;
}

export type RawHomeCategory = {
  id: number;
  name: string;
  slug?: string | null;
  product_count?: number;
  image?: string | null;
  min_price?: number | null;
};

export type RawHomeBrand = {
  id: number;
  name: string;
  slug?: string | null;
  image?: string | null;
  description?: string | null;
};

export type RawHomeSection = {
  id: number;
  title: string;
  eyebrow?: string;
  description?: string;
  section_type?: "products" | "categories" | "brands";
  source?: string;
  layout?: "rail" | "grid";
  limit?: number;
  order?: number;
  cta_label?: string;
  cta_url?: string;
  resolved_count?: number;
  products?: ApiProduct[];
  categories?: RawHomeCategory[];
  brands?: RawHomeBrand[];
  // Admin-only fields
  is_active?: boolean;
  category?: number | null;
  category_name?: string;
  brand?: number | null;
  brand_name?: string;
  sales_window_days?: number;
  min_discount_percent?: number;
  sort_by?: string;
  manual_product_ids?: number[];
  manual_category_ids?: number[];
  manual_brand_ids?: number[];
  updated_at?: string | null;
};

export function mapHomeSection(section: RawHomeSection): HomeSectionData {
  return {
    id: section.id,
    title: section.title,
    eyebrow: section.eyebrow ?? "",
    description: section.description ?? "",
    section_type: section.section_type ?? "products",
    source: section.source ?? "manual",
    layout: section.layout ?? "rail",
    limit: Number(section.limit ?? 10),
    order: Number(section.order ?? 0),
    cta_label: section.cta_label ?? "",
    cta_url: section.cta_url ?? "",
    resolved_count: section.resolved_count,
    products: (section.products ?? []).map(toStoreProduct),
    categories: (section.categories ?? []).map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug ?? String(category.id),
      product_count: Number(category.product_count ?? 0),
      image: absoluteMedia(category.image),
      min_price: category.min_price ?? null,
    })),
    brands: (section.brands ?? []).map((brand) => ({
      id: brand.id,
      name: brand.name,
      slug: brand.slug ?? null,
      image: absoluteMedia(brand.image),
      description: brand.description ?? null,
    })),
  };
}

export async function getHomeSections(): Promise<HomeSectionData[]> {
  const res = await authFetch(`${BASE_URL}/home/all/`, {
    cache: "no-store",
  });

  if (!res.ok) {
    console.error("Failed to fetch sections:", res.status);
    return [];
  }

  const data = await res.json();
  if (!Array.isArray(data)) return [];

  return (data as RawHomeSection[]).map(mapHomeSection);
}

export async function liveSearch(q: string) {
  if (q.length < 2) return [];

  const res = await authFetch(
    `${BASE_URL}/product/search/live/?q=${encodeURIComponent(q)}`,
    {
      cache: "no-store",
    }
  );

  if (!res.ok) return [];

  return res.json();
}

export async function searchProducts(q: string) {
  if (!q.trim()) return { results: [] };

  const res = await authFetch(
    `${BASE_URL}/product/search/?q=${encodeURIComponent(q.trim())}`,
    {
      cache: "no-store",
    }
  );

  if (!res.ok) return { results: [] };

  return res.json();
}

export async function getAllProducts(
  page: number = 1,
  opts?: { includeInactive?: boolean }
) {
  try {
    const query = opts?.includeInactive
      ? `?page=${page}&include_inactive=true`
      : `?page=${page}`;
    const res = await authFetch(`${BASE_URL}/product/${query}`, {
      cache: "no-store",
    });

    if (!res.ok) return { results: [], count: 0, next: null, previous: null };

    const data = await res.json();
    return data;
  } catch (err) {
    console.error("FETCH ERROR:", err);
    return { results: [], count: 0, next: null, previous: null };
  }
}

export async function getProduct(id: string) {
  try {
    const res = await authFetch(`${BASE_URL}/product/${id}/`, { cache: 'no-store' });
    if (!res.ok) return null;

    const data = await res.json();
    return data.response;
  } catch (error) {
    console.error("Fetch error:", error);
    return null;
  }
}

export async function getProductDetails(id: string) {
  try {
    const res = await authFetch(`${BASE_URL}/product/${id}/details/`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.product;
  } catch (error) {
    console.error("Fetch error:", error);
    return null;
  }
}

export async function updateProduct(id: number, payload: any) {
  try {
    const res = await authFetch(`${BASE_URL}/product/${id}/`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product: payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      console.error("UPDATE ERROR:", res.status, data);
      return { ok: false, errors: data.errors };
    }
    return { ok: true, data };
  } catch (err) {
    console.error("UPDATE ERROR:", err);
    return { ok: false, errors: null };
  }
}

export async function deleteProduct(id: number) {
  try {
    const res = await authFetch(`${BASE_URL}/product/${id}/`, { method: "DELETE" });
    const data = await res.json();
    return { ok: res.ok, data };
  } catch (err) {
    console.error("DELETE ERROR:", err);
    return { ok: false, data: null };
  }
}

export async function saveProduct(payload: any) {
  try {
    const res = await authFetch(`${BASE_URL}/product/add/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json(); 

    if (!res.ok) {
      console.error("SAVE ERROR:", res.status, data);
      return null;
    }

    return data;
  } catch (err) {
    console.error("SAVE ERROR:", err);
    return null;
  }
}


export async function deleteBrand(id: number) {
  const res = await authFetch(
    `${BASE_URL}/brand/${id}/delete/`,
    {
      method: "DELETE",
    }
  );

  return res.json();
}

export async function updateBrand(
  id: number,
  data: {
    name?: string;
    description?: string;
    image?: File;
  }
) {
  const formData = new FormData();

  if (data.name)
    formData.append("name", data.name);

  if (data.description)
    formData.append("description", data.description);

  if (data.image)
    formData.append("image_original", data.image);

  const res = await authFetch(
    `${BASE_URL}/brand/${id}/update/`,
    {
      method: "PUT",
      body: formData,
    }
  );

  return res.json();
}

export async function setBrandShopVisibility(
  id: number,
  value: boolean
) {
  const formData = new FormData();
  formData.append("show_on_shop", value ? "true" : "false");

  const res = await authFetch(
    `${BASE_URL}/brand/${id}/update/`,
    {
      method: "PUT",
      body: formData,
    }
  );

  if (!res.ok) {
    throw new Error(`Update failed: ${res.status}`);
  }

  return res.json();
}

export async function getBrand(id: string) {
  return apiClient(`/brand/${id}/`);
}

export async function getSectionProducts(
  sectionId: string
) {
  const res = await authFetch(
    `${BASE_URL}/home/sections/${sectionId}/products/`,
    {
      cache: "no-store",
    }
  );

  return res.json();
}

export async function uploadProductImage(
  formData: FormData
) {
  const res = await authFetch(
    `${BASE_URL}/product/image/upload/`,
    {
      method: "POST",
      body: formData,
    }
  );

  return await res.json();
}

export type CategoryOption = {
  id: number;
  name: string;
  slug?: string;
  product_count?: number;
};

export async function getCategories(opts?: {
  includeAll?: boolean;
}): Promise<CategoryOption[]> {
  try {
    const query = opts?.includeAll ? "?all=true" : "";
    const res = await authFetch(`${BASE_URL}/product/category/${query}`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.response || [];
  } catch (err) {
    console.error("FETCH CATEGORIES ERROR:", err);
    return [];
  }
}

export async function createCategory(name: string): Promise<CategoryOption> {
  const res = await authFetch(`${BASE_URL}/product/category/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      data?.errors?.name?.[0] ||
      data?.detail ||
      `Could not create the category (${res.status})`;
    throw new Error(message);
  }

  return data.category;
}

/**
 * Creates a product and uploads its images in one request, the way the
 * Shopify/WooCommerce product forms save: a single submit covers everything.
 */
export async function createProductWithImages(
  product: Record<string, unknown>,
  images: File[] = []
) {
  const formData = new FormData();
  formData.append("product", JSON.stringify(product));
  images.forEach((file) => formData.append("images", file, file.name));

  const res = await authFetch(`${BASE_URL}/product/add/`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    return {
      ok: false as const,
      status: res.status,
      errors: (data?.errors ?? null) as Record<string, string[]> | null,
      message:
        data?.error ||
        data?.detail ||
        "Could not save the product. Please check the highlighted fields.",
      data,
    };
  }

  return { ok: true as const, ...data };
}

export async function deleteProductImage(imageId: number) {
  const res = await authFetch(`${BASE_URL}/product-images/${imageId}/`, {
    method: "DELETE",
  });
  return { ok: res.ok, status: res.status };
}

export async function downloadBulkTemplate(): Promise<Blob> {
  const res = await authFetch(`${BASE_URL}/product/bulk-upload/template/`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to download template: ${res.status}`);
  return res.blob();
}

export async function uploadBulkFile(
  file: File,
  dryRun = false,
  imagesZip?: File | null
) {
  const formData = new FormData();
  formData.append("file", file);
  if (dryRun) formData.append("dry_run", "true");
  if (imagesZip) formData.append("images", imagesZip);

  const res = await authFetch(`${BASE_URL}/product/bulk-upload/v2/`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.message || data?.detail || `Upload failed: ${res.status}`
    );
  }
  return data as {
    job_id: number;
    status: string;
    preview: boolean;
    [key: string]: any;
  };
}

export async function commitImportJob(id: number) {
  const res = await authFetch(`${BASE_URL}/product/import-jobs/${id}/commit/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.message || data?.detail || `Could not start the import (${res.status})`
    );
  }
  return data as {
    job_id: number;
    status: string;
    already_committed?: boolean;
    message?: string;
  };
}

export async function getImportJobs() {
  const res = await authFetch(`${BASE_URL}/product/import-jobs/`, {
    cache: "no-store",
  });
  if (!res.ok) return [];
  return res.json() as Promise<ImportJob[]>;
}

export async function getImportJob(id: number) {
  const res = await authFetch(`${BASE_URL}/product/import-jobs/${id}/`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch job ${id}`);
  return res.json() as Promise<ImportJob>;
}

export type ImportRowResult = {
  row: number;
  status: "created" | "updated" | "error";
  product_id: number | null;
  name: string | null;
  brand?: string | null;
  sku?: string | null;
  error: string | null;
};

export type ImportJob = {
  id: number;
  original_name?: string;
  status: "pending" | "processing" | "done" | "failed";
  dry_run: boolean;
  committed_job_id?: number | null;
  total_rows: number;
  rows_processed: number;
  created_count: number;
  updated_count: number;
  failed_count: number;
  images_attached?: number;
  images_total?: number;
  images_matched?: number;
  has_image_zip?: boolean;
  warnings?: string[];
  unmatched_images?: string[];
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  results?: ImportRowResult[];
  errors?: { row?: number; error: string }[];
};

// ── Supplier stock-report import ────────────────────────────────────────────

export type CatalogImportStatus =
  | "parsing"
  | "preview_ready"
  | "committing"
  | "done"
  | "failed";

export type CatalogImportJob = {
  id: number;
  original_name: string;
  source: string;
  status: CatalogImportStatus;
  total_rows: number;
  valid_rows: number;
  skipped_rows: number;
  product_count: number;
  duplicate_rows: number;
  branded_count: number;
  unbranded_count: number;
  missing_price_count: number;
  products_processed: number;
  created_count: number;
  updated_count: number;
  failed_count: number;
  images_total: number;
  images_matched: number;
  image_rows_matched: number;
  image_rows_unmatched: number;
  images_attached: number;
  progress: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  stats: Record<string, any>;
  brand_summary: { brand: string; count: number }[];
  unmatched_brands: {
    candidate: string;
    count: number;
    samples: string[];
  }[];
  unmatched_images: string[];
  errors: { row?: number; item?: string; error: string }[];
};

export type CatalogImportRow = {
  id: number;
  row_number: number;
  row_numbers: number[];
  item_code: string;
  item_name: string;
  group_key: string;
  source_rows: number;
  quantity: string;
  rate: string | null;
  rate_min: string | null;
  rate_max: string | null;
  rate_values: string[];
  brand_id: number | null;
  brand_name: string;
  brand_alias: string;
  brand_candidate: string;
  brand_confidence: string;
  brand_source: string;
  status: "ready" | "unbranded" | "no_price" | "error" | "ignored";
  issues: string[];
  image_matched: boolean;
  image_count: number;
  product_id: number | null;
};

export async function createCatalogImport(
  file: File,
  images?: File | null
) {
  const formData = new FormData();
  formData.append("file", file);
  if (images) formData.append("images", images);

  const res = await authFetch(`${BASE_URL}/product/catalog-imports/`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || `Upload failed: ${res.status}`);
  }
  return data as {
    success: boolean;
    job: CatalogImportJob;
    image_message: string | null;
  };
}

export async function getCatalogImports() {
  const res = await authFetch(`${BASE_URL}/product/catalog-imports/`, {
    cache: "no-store",
  });
  if (!res.ok) return [] as CatalogImportJob[];
  return res.json() as Promise<CatalogImportJob[]>;
}

export async function getCatalogImport(id: number) {
  const res = await authFetch(`${BASE_URL}/product/catalog-imports/${id}/`, {
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `Failed to fetch job ${id}`);
  return data as CatalogImportJob;
}

export async function getCatalogImportRows(
  id: number,
  opts: {
    status?: string;
    unbranded?: boolean;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {}
) {
  const params = new URLSearchParams();
  if (opts.status) params.set("status", opts.status);
  if (opts.unbranded) params.set("unbranded", "true");
  if (opts.search) params.set("search", opts.search);
  params.set("page", String(opts.page || 1));
  params.set("page_size", String(opts.pageSize || 50));

  const res = await authFetch(
    `${BASE_URL}/product/catalog-imports/${id}/rows/?${params.toString()}`,
    { cache: "no-store" }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Failed to load rows");
  return data as {
    count: number;
    page: number;
    page_size: number;
    results: CatalogImportRow[];
  };
}

export async function mapCatalogBrand(
  id: number,
  payload: { candidate: string; brand_id?: number; brand_name?: string }
) {
  const res = await authFetch(
    `${BASE_URL}/product/catalog-imports/${id}/map-brand/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not map brand");
  return data as {
    updated: number;
    brand: { id: number; name: string };
    job: CatalogImportJob;
  };
}

export async function updateCatalogRow(
  id: number,
  rowId: number,
  payload: { brand_id?: number | null; item_name?: string; rate?: string }
) {
  const res = await authFetch(
    `${BASE_URL}/product/catalog-imports/${id}/rows/${rowId}/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not update row");
  return data as CatalogImportRow;
}

export async function commitCatalogImport(id: number) {
  const res = await authFetch(
    `${BASE_URL}/product/catalog-imports/${id}/commit/`,
    { method: "POST" }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not start commit");
  return data as { mode: string; job: CatalogImportJob };
}

export async function uploadCatalogImages(id: number, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await authFetch(
    `${BASE_URL}/product/catalog-imports/${id}/images/`,
    { method: "POST", body: formData }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not match images");
  return data as { images: Record<string, any>; job: CatalogImportJob };
}

// ── Photo inbox ─────────────────────────────────────────────────────────────

export type PhotoSuggestion = {
  id: number;
  name: string;
  brand: string;
  score: number;
  reason: string;
};

export type PhotoAsset = {
  id: number;
  original_name: string;
  source: "zip" | "manual" | "brochure";
  kind: "image" | "page";
  status: "unassigned" | "suggested" | "assigned" | "ignored";
  brochure_name: string;
  page_number: number | null;
  folder_hint: string;
  page_text: string;
  caption_text: string;
  suggested_products: PhotoSuggestion[];
  assigned_product: number | null;
  assigned_product_name: string;
  assigned_product_code: string;
  thumbnail_url: string | null;
  file_url: string | null;
  created_at: string;
};

export type PhotoSummary = {
  total: number;
  unassigned: number;
  suggested: number;
  assigned: number;
  ignored: number;
  inbox: number;
  sources: Record<string, number>;
};

export async function uploadPhotoAssets(files: File[], ocr = false) {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));
  if (ocr) formData.append("ocr", "true");
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/upload/`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Photo upload failed");
  return data as { result: Record<string, any>; summary: PhotoSummary };
}

export async function uploadBrochure(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/brochures/`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Brochure upload failed");
  return data as { result: Record<string, any>; summary: PhotoSummary };
}

export async function getPhotoAssets(
  opts: {
    status?: string;
    source?: string;
    kind?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  } = {}
) {
  const params = new URLSearchParams();
  if (opts.status) params.set("status", opts.status);
  if (opts.source) params.set("source", opts.source);
  if (opts.kind) params.set("kind", opts.kind);
  if (opts.search) params.set("search", opts.search);
  params.set("page", String(opts.page || 1));
  params.set("page_size", String(opts.pageSize || 60));

  const res = await authFetch(
    `${BASE_URL}/product/photo-inbox/?${params.toString()}`,
    { cache: "no-store" }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not load photos");
  return data as {
    count: number;
    page: number;
    page_size: number;
    summary: PhotoSummary;
    results: PhotoAsset[];
  };
}

export async function assignPhotoAssets(assetIds: number[], productId: number) {
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/assign/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_ids: assetIds, product_id: productId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not assign photos");
  return data as {
    assigned: number;
    product: { id: number; name: string };
    summary: PhotoSummary;
  };
}

export async function acceptPhotoSuggestions(
  assetIds: number[] = [],
  minScore = 0.9
) {
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/accept/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_ids: assetIds, min_score: minScore }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not accept suggestions");
  return data as { assigned: number; summary: PhotoSummary };
}

export async function resuggestPhotoAssets(assetIds: number[] = []) {
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/resuggest/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_ids: assetIds }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not re-run suggestions");
  return data as { updated: number; summary: PhotoSummary };
}

export async function ignorePhotoAssets(assetIds: number[]) {
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/ignore/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_ids: assetIds }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not ignore photos");
  return data as { updated: number; summary: PhotoSummary };
}

export async function unassignPhotoAsset(assetId: number) {
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/unassign/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_id: assetId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not unassign photo");
  return data as { summary: PhotoSummary };
}

export async function deletePhotoAssets(assetIds: number[]) {
  const res = await authFetch(`${BASE_URL}/product/photo-inbox/delete/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ asset_ids: assetIds }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Could not delete photos");
  return data as { deleted: number; summary: PhotoSummary };
}

// ── Panel users / admin access ─────────────────────────────────────────────

export type PanelUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  role: "admin" | "viewer" | "customer";
  last_login: string | null;
  date_joined: string;
};

export async function getPanelUsers() {
  const res = await authFetch(`${BASE_URL}/auth/users/`, {
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.detail || "Could not load users");
  return data as PanelUser[];
}

export async function createPanelUser(payload: {
  username: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  password: string;
  role: "admin" | "viewer";
}) {
  const res = await authFetch(`${BASE_URL}/auth/users/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      data?.detail ||
      (typeof data === "object" ? JSON.stringify(data) : "Could not add user");
    throw new Error(detail);
  }
  return data as PanelUser;
}

export async function updatePanelUser(
  id: number,
  payload: { role?: "admin" | "viewer"; is_active?: boolean; email?: string; first_name?: string; last_name?: string }
) {
  const res = await authFetch(`${BASE_URL}/auth/users/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.detail || "Could not update user");
  return data as PanelUser;
}

export async function setPanelUserPassword(id: number, password: string) {
  const res = await authFetch(`${BASE_URL}/auth/users/${id}/password/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      data?.password?.[0] ||
      data?.detail ||
      (typeof data === "object" ? JSON.stringify(data) : "Could not reset password");
    throw new Error(detail);
  }
  return data as { success: boolean; username: string };
}

export async function searchPhotoProducts(query: string) {
  if (query.trim().length < 2) return [] as {
    id: number;
    name: string;
    brand: string;
    code: string;
  }[];
  const res = await authFetch(
    `${BASE_URL}/product/photo-inbox/products/?q=${encodeURIComponent(query)}`,
    { cache: "no-store" }
  );
  if (!res.ok) return [];
  return res.json() as Promise<
    { id: number; name: string; brand: string; code: string }[]
  >;
}