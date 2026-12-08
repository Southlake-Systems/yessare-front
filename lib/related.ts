import { BASE_URL } from "./api";
import { authFetch } from "./http";

export type RelatedProductLite = {
  id: number;
  name: string;
  image: string | null;
};

export type RelatedManagement = {
  manual_ids: number[];
  manual: RelatedProductLite[];
  auto: RelatedProductLite[];
  resolved: RelatedProductLite[];
};

function imageUrl(value?: string | null) {
  if (!value) return null;
  return value.startsWith("http") ? value : `${BASE_URL}${value}`;
}

type ApiRelatedProduct = {
  id: number;
  name: string;
  thumbnail?: string | null;
  image?: string | null;
};

function mapProduct(row: ApiRelatedProduct): RelatedProductLite {
  return {
    id: row.id,
    name: row.name,
    image: imageUrl(row.thumbnail ?? row.image),
  };
}

export async function getRelatedManagement(
  productId: number | string
): Promise<RelatedManagement> {
  const res = await authFetch(
    `${BASE_URL}/product/${productId}/related/manage/`,
    { cache: "no-store" }
  );
  if (!res.ok) throw new Error("Could not load related products.");

  const data = await res.json();
  return {
    manual_ids: data.manual_ids ?? [],
    manual: (data.manual ?? []).map(mapProduct),
    auto: (data.auto ?? []).map(mapProduct),
    resolved: (data.resolved ?? []).map(mapProduct),
  };
}

export async function saveRelatedProducts(
  productId: number | string,
  productIds: number[]
): Promise<RelatedManagement> {
  const res = await authFetch(
    `${BASE_URL}/product/${productId}/related/manage/`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_ids: productIds }),
    }
  );

  if (!res.ok) {
    let message = "Could not save related products.";
    try {
      const data = await res.json();
      message = data?.product_ids || data?.detail || message;
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  const data = await res.json();
  return {
    manual_ids: data.manual_ids ?? [],
    manual: (data.manual ?? []).map(mapProduct),
    auto: (data.auto ?? []).map(mapProduct),
    resolved: (data.resolved ?? []).map(mapProduct),
  };
}
