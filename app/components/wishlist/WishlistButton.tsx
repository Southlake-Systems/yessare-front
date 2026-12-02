"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { isCustomerLoggedIn } from "@/lib/customerAuth";
import { getWishlist, toggleWishlist } from "@/lib/wishlist";

export default function WishlistButton({
  productId,
}: {
  productId: number | string;
}) {
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isCustomerLoggedIn()) return;
    getWishlist()
      .then((items) =>
        setWishlisted(
          items.some((item) => item.product.id === Number(productId))
        )
      )
      .catch(() => {
        // Wishlist state is non-critical for the product page.
      });
  }, [productId]);

  const toggle = async () => {
    if (!isCustomerLoggedIn()) {
      const next = encodeURIComponent(window.location.pathname);
      router.push(`/account/login?next=${next}`);
      return;
    }

    setLoading(true);
    try {
      const result = await toggleWishlist(productId);
      setWishlisted(result.wishlisted);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not update wishlist.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-red-200 hover:text-red-500 disabled:opacity-50"
    >
      <Heart
        size={18}
        fill={wishlisted ? "currentColor" : "none"}
        className={wishlisted ? "text-red-500" : ""}
      />
    </button>
  );
}
