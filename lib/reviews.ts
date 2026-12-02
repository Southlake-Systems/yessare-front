import { CUSTOMER_BASE_URL, customerFetch } from "./customerAuth";
import { API_BASE } from "./orders";

export type Review = {
  id: number;
  customer_name: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
};

export type ReviewSummary = {
  average_rating: number | null;
  review_count: number;
  results: Review[];
};

export type ReviewEligibility = {
  can_review: boolean;
  has_reviewed: boolean;
  review_approved: boolean | null;
  review: Review | null;
};

export async function getProductReviews(
  productId: number | string
): Promise<ReviewSummary> {
  const res = await fetch(
    `${API_BASE}/reviews/products/${productId}/`,
    { cache: "no-store" }
  );
  if (!res.ok) throw new Error("Could not load reviews.");
  return (await res.json()) as ReviewSummary;
}

export async function getReviewEligibility(
  productId: number | string
): Promise<ReviewEligibility> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/reviews/products/${productId}/eligibility/`
  );
  if (!res.ok) throw new Error("Could not check review eligibility.");
  return (await res.json()) as ReviewEligibility;
}

export async function submitReview(
  productId: number | string,
  payload: { rating: number; title?: string; body: string }
): Promise<Review> {
  const res = await customerFetch(
    `${CUSTOMER_BASE_URL}/reviews/products/${productId}/create/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    let message = "Could not submit review.";
    try {
      const data = await res.json();
      message = data?.detail || message;
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  const data = await res.json();
  return data.review as Review;
}
