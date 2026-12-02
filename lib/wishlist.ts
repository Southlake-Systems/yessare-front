import { CUSTOMER_BASE_URL, customerFetch } from "./customerAuth";
import type { CartProduct } from "./orders";

export type WishlistItem = {
  id: number;
  product: CartProduct;
  created_at: string;
};

export async function getWishlist(): Promise<WishlistItem[]> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/wishlist/`);
  if (!res.ok) throw new Error("Could not load wishlist.");
  const data = await res.json();
  return data.response || [];
}

export async function toggleWishlist(
  productId: number | string
): Promise<{ wishlisted: boolean }> {
  const res = await customerFetch(`${CUSTOMER_BASE_URL}/wishlist/toggle/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product_id: Number(productId) }),
  });
  if (!res.ok) {
    let message = "Could not update wishlist.";
    try {
      const data = await res.json();
      message = data?.detail || message;
    } catch {
      // keep default
    }
    throw new Error(message);
  }
  return res.json();
}

export async function removeWishlistItem(id: number): Promise<void> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/wishlist/items/${id}/`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error("Could not remove item.");
}
