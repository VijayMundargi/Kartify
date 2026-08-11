import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  Loader2,
  MessageSquareText,
  Pencil,
  Star,
  Trash2,
  X,
} from "lucide-react";

import API from "../../../api/axios.js";

const MAX_COMMENT_LENGTH = 1000;

const formatReviewDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || fallback;

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

const getReviewUserId = (review) =>
  String(review?.user?._id || review?.user || "");

function Spinner({ className = "h-4 w-4" }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden="true" />;
}

function StarRating({ value, onChange, size = "md", readOnly = false }) {
  const [hoveredRating, setHoveredRating] = useState(0);
  const iconClass = size === "lg" ? "h-7 w-7" : "h-4 w-4";

  if (readOnly) {
    return (
      <div className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(Number(value || 0));
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled
                  ? "fill-amber-400 text-amber-400"
                  : "fill-slate-100 text-slate-300"
              }`}
              aria-hidden="true"
            />
          );
        })}
      </div>
    );
  }

  const activeRating = hoveredRating || value;

  return (
    <div
      className="flex items-center gap-1"
      onMouseLeave={() => setHoveredRating(0)}
      role="radiogroup"
      aria-label="Choose a rating"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? "" : "s"}`}
          onMouseEnter={() => setHoveredRating(star)}
          onFocus={() => setHoveredRating(star)}
          onBlur={() => setHoveredRating(0)}
          onClick={() => onChange(star)}
          className="rounded-md p-0.5 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2"
        >
          <Star
            className={`${iconClass} transition ${
              star <= activeRating
                ? "fill-amber-400 text-amber-400"
                : "fill-slate-100 text-slate-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function RatingBreakdown({ reviews, total }) {
  const breakdown = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((review) => {
      const rating = Number(review.rating);
      if (counts[rating] !== undefined) counts[rating] += 1;
    });
    return counts;
  }, [reviews]);

  return (
    <div className="space-y-2">
      {[5, 4, 3, 2, 1].map((rating) => {
        const percentage = total > 0 ? (breakdown[rating] / total) * 100 : 0;

        return (
          <div key={rating} className="flex items-center gap-2 text-xs">
            <span className="w-3 text-right font-medium text-slate-600">{rating}</span>
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-amber-400 transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="w-6 text-right text-slate-400">{breakdown[rating]}</span>
          </div>
        );
      })}
    </div>
  );
}

function ReviewForm({ mode, initialReview, productId, onCancel, onSuccess }) {
  const [rating, setRating] = useState(initialReview?.rating || 0);
  const [comment, setComment] = useState(initialReview?.comment || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setRating(initialReview?.rating || 0);
    setComment(initialReview?.comment || "");
  }, [initialReview]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const cleanComment = comment.trim();

    if (!rating) {
      toast.error("Select a rating from 1 to 5 stars.");
      return;
    }

    if (cleanComment.length < 3) {
      toast.error("Your review must contain at least 3 characters.");
      return;
    }

    if (cleanComment.length > MAX_COMMENT_LENGTH) {
      toast.error(`Your review cannot exceed ${MAX_COMMENT_LENGTH} characters.`);
      return;
    }

    try {
      setSubmitting(true);

      if (mode === "edit") {
        const { data } = await API.put(`/reviews/${initialReview._id}`, {
          rating,
          comment: cleanComment,
        });
        toast.success(data.message || "Review updated successfully.");
      } else {
        const { data } = await API.post("/reviews", {
          productId,
          rating,
          comment: cleanComment,
        });
        toast.success(data.message || "Review submitted successfully.");
      }

      onSuccess();
    } catch (error) {
      const status = error?.response?.status;
      const fallback =
        status === 403
          ? "Only customers who purchased and received this product can review it."
          : status === 409
            ? "You have already reviewed this product."
            : "Unable to submit your review.";

      toast.error(getErrorMessage(error, fallback));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-950">
            {mode === "edit" ? "Edit your review" : "Write a product review"}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Reviews are available to verified customers after delivery.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white hover:text-slate-700"
            aria-label="Close review form"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-4">
        <label className="mb-2 block text-xs font-semibold text-slate-700">
          Your rating
        </label>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="review-comment" className="text-xs font-semibold text-slate-700">
            Your review
          </label>
          <span className="text-[11px] text-slate-400">
            {comment.length}/{MAX_COMMENT_LENGTH}
          </span>
        </div>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          rows={4}
          placeholder="Share your experience with this product..."
          className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
        />
      </div>

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || !rating || comment.trim().length < 3}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting && <Spinner />}
          {submitting
            ? mode === "edit"
              ? "Saving review"
              : "Submitting review"
            : mode === "edit"
              ? "Save changes"
              : "Submit review"}
        </button>
      </div>
    </form>
  );
}

function ReviewCard({ review, isOwner, onEdit, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const reviewerName = review?.user?.name || "Kartify customer";
  const initials = reviewerName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Delete this review? This action cannot be undone.",
    );
    if (!confirmed) return;

    try {
      setDeleting(true);
      await onDelete(review._id);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article className="border-b border-slate-100 py-5 last:border-b-0">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">
          {initials || "KC"}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">{reviewerName}</p>
                {review.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <BadgeCheck className="h-3 w-3" />
                    Verified purchase
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <StarRating value={review.rating} readOnly />
                <span className="text-[11px] text-slate-400">
                  {formatReviewDate(review.createdAt)}
                  {review.updatedAt !== review.createdAt ? " • Edited" : ""}
                </span>
              </div>
            </div>

            {isOwner && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(review)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  {deleting ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                  Delete
                </button>
              </div>
            )}
          </div>

          <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
            {review.comment}
          </p>
        </div>
      </div>
    </article>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="space-y-5">
      {[1, 2, 3].map((item) => (
        <div key={item} className="flex animate-pulse gap-3 border-b border-slate-100 pb-5">
          <div className="h-9 w-9 rounded-full bg-slate-200" />
          <div className="flex-1">
            <div className="h-3.5 w-32 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-24 rounded bg-slate-100" />
            <div className="mt-4 h-3 w-full rounded bg-slate-100" />
            <div className="mt-2 h-3 w-3/4 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Reusable reviews section.
 *
 * Usage:
 * <ProductReviews productId={product._id} productName={product.name} />
 */
export default function ProductReviews({ productId, productName = "this product" }) {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState({ average: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);

  const storedUser = useMemo(() => getStoredUser(), []);
  const currentUserId = String(storedUser?._id || storedUser?.id || "");
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  const ownReview = useMemo(
    () => reviews.find((review) => getReviewUserId(review) === currentUserId),
    [reviews, currentUserId],
  );

  const fetchReviews = useCallback(async () => {
    if (!productId) return;

    try {
      setLoading(true);
      setError("");
      const { data } = await API.get(`/reviews/product/${productId}`);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setRating({
        average: Number(data.rating?.average || 0),
        count: Number(data.rating?.count || 0),
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Unable to load customer reviews."));
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const openCreateForm = () => {
    if (!isAuthenticated) {
      toast.error("Sign in to write a review.");
      navigate("/login");
      return;
    }

    if (ownReview) {
      setEditingReview(ownReview);
    } else {
      setEditingReview(null);
    }
    setFormOpen(true);
  };

  const openEditForm = (review) => {
    setEditingReview(review);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingReview(null);
  };

  const handleFormSuccess = async () => {
    closeForm();
    await fetchReviews();
  };

  const handleDelete = async (reviewId) => {
    try {
      const { data } = await API.delete(`/reviews/${reviewId}`);
      toast.success(data.message || "Review deleted successfully.");
      await fetchReviews();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete your review."));
      throw requestError;
    }
  };

  return (
    <section className="border-t border-slate-200 bg-white px-5 py-7 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
              Customer feedback
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-950">
              Ratings and reviews
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Feedback from verified customers who purchased {productName}.
            </p>
          </div>

          {!formOpen && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10"
            >
              {ownReview ? <Pencil className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}
              {ownReview ? "Edit your review" : "Write a review"}
            </button>
          )}
        </div>

        {!loading && !error && (
          <div className="mt-6 grid gap-6 rounded-xl border border-slate-200 bg-slate-50/60 p-5 sm:grid-cols-[180px_1fr] sm:p-6">
            <div className="flex flex-col items-center justify-center border-b border-slate-200 pb-6 text-center sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6">
              <p className="text-4xl font-bold tracking-tight text-slate-950">
                {rating.average.toFixed(1)}
              </p>
              <div className="mt-2">
                <StarRating value={rating.average} readOnly />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {rating.count} {rating.count === 1 ? "review" : "reviews"}
              </p>
            </div>
            <RatingBreakdown reviews={reviews} total={rating.count} />
          </div>
        )}

        {formOpen && (
          <div className="mt-6">
            <ReviewForm
              mode={editingReview ? "edit" : "create"}
              initialReview={editingReview}
              productId={productId}
              onCancel={closeForm}
              onSuccess={handleFormSuccess}
            />
          </div>
        )}

        <div className="mt-6">
          {loading && <ReviewsSkeleton />}

          {!loading && error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-6 text-center">
              <p className="text-sm font-semibold text-red-800">Reviews could not be loaded</p>
              <p className="mt-1 text-xs text-red-600">{error}</p>
              <button
                type="button"
                onClick={fetchReviews}
                className="mt-4 h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && reviews.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-12 text-center">
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">No reviews yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Be the first verified customer to review this product.
              </p>
            </div>
          )}

          {!loading && !error && reviews.length > 0 && (
            <div>
              {reviews.map((review) => (
                <ReviewCard
                  key={review._id}
                  review={review}
                  isOwner={getReviewUserId(review) === currentUserId}
                  onEdit={openEditForm}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
