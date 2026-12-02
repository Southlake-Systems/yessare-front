"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { isCustomerLoggedIn } from "@/lib/customerAuth";
import {
  getProductReviews,
  getReviewEligibility,
  submitReview,
  type ReviewEligibility,
  type ReviewSummary,
} from "@/lib/reviews";

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-yellow-500">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
          fill={value <= Math.round(rating) ? "currentColor" : "none"}
          className={value <= Math.round(rating) ? "" : "text-slate-300"}
        />
      ))}
    </span>
  );
}

export default function ProductReviews({
  productId,
}: {
  productId: number | string;
}) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [eligibility, setEligibility] = useState<ReviewEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = () => {
    getProductReviews(productId)
      .then(setSummary)
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    if (isCustomerLoggedIn()) {
      getReviewEligibility(productId)
        .then(setEligibility)
        .catch(() => setEligibility(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 10) {
      setError("Please write at least a short sentence.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await submitReview(productId, { rating, title, body });
      setSuccess("Thanks — your review is awaiting moderation.");
      setBody("");
      setTitle("");
      setEligibility((current) =>
        current
          ? {
              ...current,
              can_review: false,
              has_reviewed: true,
              review_approved: false,
            }
          : current
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-16 border-t border-slate-100 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">
            Reviews
          </h2>
          {summary && summary.review_count > 0 ? (
            <div className="mt-2 flex items-center gap-3 text-sm text-slate-500">
              <Stars rating={summary.average_rating || 0} size={16} />
              <span>
                {summary.average_rating} / 5 · {summary.review_count} review
                {summary.review_count === 1 ? "" : "s"}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              No approved reviews yet.
            </p>
          )}
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-400">Loading reviews…</p>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-5">
            {summary?.results.length ? (
              summary.results.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-bold text-slate-800">
                      {review.customer_name || "Yessare customer"}
                    </p>
                    <Stars rating={review.rating} />
                  </div>
                  {review.title && (
                    <h3 className="mt-2 font-bold text-slate-900">
                      {review.title}
                    </h3>
                  )}
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {review.body}
                  </p>
                  <p className="mt-3 text-xs text-slate-400">
                    {new Date(review.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </article>
              ))
            ) : (
              <p className="text-sm text-slate-500">
                Be the first to review this product after purchase.
              </p>
            )}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-500">
              Write a review
            </h3>

            {!isCustomerLoggedIn() ? (
              <p className="mt-3 text-sm text-slate-500">
                <Link
                  href={`/account/login?next=${encodeURIComponent(`/product/${productId}`)}`}
                  className="font-bold text-blue-600 hover:underline"
                >
                  Sign in
                </Link>{" "}
                to review a product you purchased.
              </p>
            ) : eligibility?.has_reviewed ? (
              <p className="mt-3 text-sm text-slate-600">
                You reviewed this product.{" "}
                {eligibility.review_approved
                  ? "It is published."
                  : "It is awaiting moderation."}
              </p>
            ) : eligibility?.can_review ? (
              <form onSubmit={submit} className="mt-3 space-y-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Rating
                  </p>
                  <div className="mt-1 flex gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setRating(value)}
                        aria-label={`${value} stars`}
                        className="text-yellow-500"
                      >
                        <Star
                          size={22}
                          fill={value <= rating ? "currentColor" : "none"}
                          className={value <= rating ? "" : "text-slate-300"}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (optional)"
                  className="input"
                />
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={5}
                  placeholder="How did the product perform?"
                  className="input resize-none"
                />

                {error && <p className="text-xs text-red-600">{error}</p>}
                {success && (
                  <p className="text-xs font-semibold text-emerald-700">
                    {success}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
                >
                  {submitting ? "Submitting…" : "Submit review"}
                </button>
              </form>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Reviews are available after a delivered purchase. Order this
                product to share your experience.
              </p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
