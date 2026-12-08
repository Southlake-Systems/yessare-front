const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export type ApiProductImage = {
  id?: number;
  url?: string;
  original?: string;
};

export type ApiProduct = {
  id: number;
  slug?: string | null;
  name: string;
  description?: string | null;
  model_number?: string | null;
  brand?: { id?: number; name?: string; slug?: string } | string | null;
  price?: {
    mrp?: number | string | null;
    selling_price?: number | string | null;
    discount_rate?: number | string | null;
  } | null;
  image?: string | ApiProductImage[] | null;
  thumbnail?: string | null;
  categories?: { id: number; name: string }[];
  warranty?: string;
  stock?: number;
  is_in_stock?: boolean;
  rating_average?: number | string | null;
  review_count?: number | string | null;
  specification?: { id: number; name: string; spec: string }[];
  features?: { id: number; name: string }[];
  gst_rate?: string | number;
  price_includes_tax?: boolean;
};

export type StoreProduct = {
  id: number;
  slug?: string | null;
  name: string;
  brandName: string;
  brandId?: number;
  description: string;
  sellingPrice: number;
  mrp: number;
  discountPercent: number | null;
  image: string | null;
  categories: { id: number; name: string }[];
  warranty: string;
  stock: number;
  inStock: boolean;
  ratingAverage: number | null;
  reviewCount: number;
  specification: { id: number; name: string; spec: string }[];
  features: { id: number; name: string }[];
  gstRate: number;
  priceIncludesTax: boolean;
};

function absoluteUrl(url: string) {
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

function resolveImage(product: ApiProduct): string | null {
  if (product.thumbnail) return absoluteUrl(product.thumbnail);

  const image = product.image;
  if (typeof image === "string") return absoluteUrl(image);
  const candidate = image?.[0]?.url ?? image?.[0]?.original ?? null;
  return candidate ? absoluteUrl(candidate) : null;
}

export function toStoreProduct(product: ApiProduct): StoreProduct {
  const sellingPrice = Number(product.price?.selling_price ?? 0);
  const mrp = Number(product.price?.mrp ?? sellingPrice);
  const discountPercent =
    mrp > sellingPrice && sellingPrice > 0
      ? Math.round(((mrp - sellingPrice) / mrp) * 100)
      : null;
  const stock = Number(product.stock ?? 0);
  const rating = product.rating_average;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brandName:
      typeof product.brand === "string"
        ? product.brand
        : product.brand?.name ?? "",
    brandId:
      typeof product.brand === "object" ? product.brand?.id : undefined,
    description: product.description ?? "",
    sellingPrice,
    mrp,
    discountPercent,
    image: resolveImage(product),
    categories: product.categories ?? [],
    warranty: product.warranty ?? "No Warranty",
    stock,
    inStock: product.is_in_stock ?? stock > 0,
    ratingAverage:
      rating === null || rating === undefined ? null : Number(rating),
    reviewCount: Number(product.review_count ?? 0),
    specification: product.specification ?? [],
    features: product.features ?? [],
    gstRate: Number(product.gst_rate ?? 18),
    priceIncludesTax: product.price_includes_tax ?? true,
  };
}

export type StoreCategory = {
  id: number;
  name: string;
  slug: string;
  product_count: number;
  image: string | null;
  min_price: number | null;
};

const SORTS = new Set([
  "newest",
  "price_asc",
  "price_desc",
  "rating",
  "bestsellers",
  "name",
]);

export type StorefrontQuery = {
  page?: number;
  pageSize?: number;
  sort?: string;
  category?: string | number;
  brand?: string | number;
  minPrice?: string | number;
  maxPrice?: string | number;
  inStock?: boolean;
  deals?: boolean;
};

export type StorefrontPage = {
  count: number;
  next: string | null;
  previous: string | null;
  results: StoreProduct[];
  pageSize: number;
};

export async function getStorefrontProducts(
  query: StorefrontQuery = {}
): Promise<StorefrontPage> {
  const params = new URLSearchParams();
  params.set("page", String(query.page ?? 1));
  params.set("page_size", String(query.pageSize ?? 15));

  if (query.sort && SORTS.has(query.sort)) params.set("sort", query.sort);
  if (query.category) params.set("category", String(query.category));
  if (query.brand) params.set("brand", String(query.brand));
  if (query.minPrice !== undefined && query.minPrice !== "")
    params.set("min_price", String(query.minPrice));
  if (query.maxPrice !== undefined && query.maxPrice !== "")
    params.set("max_price", String(query.maxPrice));
  if (query.inStock) params.set("in_stock", "true");
  if (query.deals) params.set("deals", "true");

  try {
    const res = await fetch(`${API_BASE}/product/?${params.toString()}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("Failed to load products:", res.status);
      return {
        count: 0,
        next: null,
        previous: null,
        results: [],
        pageSize: query.pageSize ?? 15,
      };
    }

    const data = await res.json();
    return {
      count: data.count ?? 0,
      next: data.next ?? null,
      previous: data.previous ?? null,
      results: (data.results ?? []).map(toStoreProduct),
      pageSize: query.pageSize ?? 15,
    };
  } catch (error) {
    console.error("Failed to load products:", error);
    return {
      count: 0,
      next: null,
      previous: null,
      results: [],
      pageSize: query.pageSize ?? 15,
    };
  }
}

export async function getCategories(): Promise<StoreCategory[]> {
  try {
    const res = await fetch(`${API_BASE}/product/category/`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.response ?? []) as StoreCategory[];
  } catch (error) {
    console.error("Failed to load categories:", error);
    return [];
  }
}

export async function getRelatedProducts(
  productId: number | string,
  limit = 5
): Promise<StoreProduct[]> {
  try {
    const res = await fetch(
      `${API_BASE}/product/${productId}/related/?limit=${limit}`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];

    const data = await res.json();
    return (data.results ?? []).map(toStoreProduct);
  } catch (error) {
    console.error("Failed to load related products:", error);
    return [];
  }
}
