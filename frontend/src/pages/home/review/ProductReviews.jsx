import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Loader2,
  MessageSquareText,
  Pencil,
  Quote,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";

import API from "../../../api/axios.js";

const MAX_COMMENT_LENGTH = 1000;
const STAR_VALUES = [1, 2, 3, 4, 5];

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

function StarRating({ value = 0, onChange, size = "sm", readOnly = false }) {
  const [hoveredRating, setHoveredRating] = useState(0);
  const iconClass = size === "lg" ? "h-7 w-7" : "h-4 w-4";
  const roundedValue = Math.round(Number(value || 0));

  if (readOnly) {
    return (
      <div
        className="flex items-center gap-0.5"
        aria-label={`${Number(value).toFixed(1)} out of 5 stars`}
      >
        {STAR_VALUES.map((star) => (
          <Star
            key={star}
            className={`${iconClass} ${
              star <= roundedValue
                ? "fill-amber-400 text-amber-400"
                : "fill-slate-100 text-slate-300"
            }`}
            aria-hidden="true"
          />
        ))}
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
      {STAR_VALUES.map((star) => (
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
                : "fill-white text-slate-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function RatingBreakdown({ reviews }) {
  const breakdown = useMemo(() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((review) => {
      const rating = Number(review.rating);
      if (counts[rating] !== undefined) counts[rating] += 1;
    });
    return counts;
  }, [reviews]);

  return (
    <div className="space-y-2.5">
      {[5, 4, 3, 2, 1].map((rating) => {
        const count = breakdown[rating];
        const percentage = reviews.length ? (count / reviews.length) * 100 : 0;

        return (
          <div key={rating} className="grid grid-cols-[28px_1fr_28px] items-center gap-2.5">
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
              {rating}
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            </span>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/70">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-500"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="text-right text-[11px] font-medium text-slate-400">
              {count}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ReviewSummary({ rating, reviews }) {
  const verifiedCount = reviews.filter((review) => review.verifiedPurchase).length;

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid lg:grid-cols-[220px_1fr_220px]">
        <div className="flex flex-col items-center justify-center bg-slate-950 px-6 py-7 text-center text-white">
          <p className="text-5xl font-semibold tracking-tight">
            {Number(rating.average || 0).toFixed(1)}
          </p>
          <div className="mt-2.5">
            <StarRating value={rating.average} readOnly />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Based on {rating.count} {rating.count === 1 ? "review" : "reviews"}
          </p>
        </div>

        <div className="border-b border-slate-200 px-6 py-6 lg:border-b-0 lg:border-r">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            Rating distribution
          </p>
          <RatingBreakdown reviews={reviews} />
        </div>

        <div className="flex flex-col justify-center px-6 py-6">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Purchase verified</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {verifiedCount} of {reviews.length} reviews are from confirmed customers.
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Authentic customer feedback
          </div>
        </div>
      </div>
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

    if (!rating) return toast.error("Select a rating from 1 to 5 stars.");
    if (cleanComment.length < 3) {
      return toast.error("Your review must contain at least 3 characters.");
    }
    if (cleanComment.length > MAX_COMMENT_LENGTH) {
      return toast.error(
        `Your review cannot exceed ${MAX_COMMENT_LENGTH} characters.`,
      );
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

      await onSuccess();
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
      className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
            {mode === "edit" ? "Update feedback" : "Verified buyer feedback"}
          </p>
          <h3 className="mt-1 text-base font-semibold text-slate-950">
            {mode === "edit" ? "Edit your review" : "Share your experience"}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Your review helps other customers make confident purchasing decisions.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white hover:text-slate-700 disabled:opacity-50"
          aria-label="Close review form"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label className="text-xs font-semibold text-slate-700">Overall rating</label>
            <p className="mt-0.5 text-[11px] text-slate-400">Select one to five stars</p>
          </div>
          <StarRating value={rating} onChange={setRating} size="lg" />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="review-comment" className="text-xs font-semibold text-slate-700">
              Review details
            </label>
            <span
              className={`text-[11px] ${
                comment.length > MAX_COMMENT_LENGTH * 0.9
                  ? "text-amber-600"
                  : "text-slate-400"
              }`}
            >
              {comment.length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>
          <textarea
            id="review-comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            rows={5}
            placeholder="Describe product quality, delivery experience, and how the product met your requirements..."
            className="w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !rating || comment.trim().length < 3}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Spinner />}
            {submitting
              ? mode === "edit"
                ? "Saving changes"
                : "Publishing review"
              : mode === "edit"
                ? "Save changes"
                : "Publish review"}
          </button>
        </div>
      </div>
    </form>
  );
}

function DeleteReviewDialog({ review, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape" && !deleting) onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [deleting, onClose]);

  if (!review) return null;

  const handleConfirm = async () => {
    try {
      setDeleting(true);
      await onConfirm(review._id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="delete-review-title">
      <button
        type="button"
        onClick={deleting ? undefined : onClose}
        className="absolute inset-0 cursor-default bg-slate-950/60 backdrop-blur-sm"
        aria-label="Close confirmation"
      />
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="px-6 py-6">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-200">
            <Trash2 className="h-5 w-5" />
          </div>
          <h3 id="delete-review-title" className="mt-4 text-lg font-semibold text-slate-950">
            Delete this review?
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your rating and feedback will be permanently removed. This action cannot be undone.
          </p>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            Keep review
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? <Spinner /> : <Trash2 className="h-4 w-4" />}
            {deleting ? "Deleting review" : "Delete review"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReviewCard({ review, isOwner, onEdit, onRequestDelete }) {
  const reviewerName = review?.user?.name || "Kartify customer";
  const initials = reviewerName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const wasEdited =
    review.updatedAt &&
    review.createdAt &&
    new Date(review.updatedAt).getTime() !== new Date(review.createdAt).getTime();

  return (
    <article className="group relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md sm:p-6">
      <Quote className="absolute right-5 top-5 h-8 w-8 text-slate-100" aria-hidden="true" />

      <div className="flex items-start gap-3.5">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-xs font-semibold text-white shadow-sm">
          {initials || "KC"}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-950">{reviewerName}</p>
                {review.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    <BadgeCheck className="h-3 w-3" />
                    Verified buyer
                  </span>
                )}
                {isOwner && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    Your review
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <StarRating value={review.rating} readOnly />
                <span className="h-1 w-1 rounded-full bg-slate-300" />
                <span className="text-[11px] text-slate-400">
                  {formatReviewDate(review.createdAt)}
                  {wasEdited ? " • Edited" : ""}
                </span>
              </div>
            </div>
          </div>

          <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">
            {review.comment}
          </p>

          {isOwner && (
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => onEdit(review)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit review
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(review)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-200" />
            <div className="flex-1">
              <div className="h-3.5 w-32 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-24 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-5 h-3 w-full rounded bg-slate-100" />
          <div className="mt-2 h-3 w-4/5 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export default function ProductReviews({ productId, productName = "this product" }) {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState({ average: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [sortBy, setSortBy] = useState("newest");

  const storedUser = useMemo(() => getStoredUser(), []);
  const currentUserId = String(storedUser?._id || storedUser?.id || "");
  const isAuthenticated = Boolean(localStorage.getItem("token"));

  const ownReview = useMemo(
    () => reviews.find((review) => getReviewUserId(review) === currentUserId),
    [reviews, currentUserId],
  );

  const sortedReviews = useMemo(() => {
    const result = [...reviews];
    if (sortBy === "highest") {
      return result.sort((a, b) => Number(b.rating) - Number(a.rating));
    }
    if (sortBy === "lowest") {
      return result.sort((a, b) => Number(a.rating) - Number(b.rating));
    }
    if (sortBy === "oldest") {
      return result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }
    return result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [reviews, sortBy]);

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

  const openReviewForm = () => {
    if (!isAuthenticated) {
      toast.error("Sign in to write a review.");
      navigate("/login");
      return;
    }
    setEditingReview(ownReview || null);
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
    <section className="border-t border-slate-200 bg-slate-50/70 px-5 py-8 sm:px-7 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Customer assurance
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
              Ratings &amp; reviews
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
              Independent feedback from customers who purchased {productName} through Kartify.
            </p>
          </div>

          {!formOpen && (
            <button
              type="button"
              onClick={openReviewForm}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/10"
            >
              {ownReview ? <Pencil className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}
              {ownReview ? "Manage your review" : "Write a review"}
            </button>
          )}
        </div>

        {!loading && !error && <ReviewSummary rating={rating} reviews={reviews} />}

        {formOpen && (
          <ReviewForm
            mode={editingReview ? "edit" : "create"}
            initialReview={editingReview}
            productId={productId}
            onCancel={closeForm}
            onSuccess={handleFormSuccess}
          />
        )}

        <div className="mt-7">
          {!loading && !error && reviews.length > 0 && (
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-950">Customer reviews</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Showing {reviews.length} published {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="h-9 appearance-none rounded-lg border border-slate-300 bg-white py-0 pl-3 pr-9 text-xs font-semibold text-slate-700 shadow-sm outline-none transition focus:border-slate-900 focus:ring-4 focus:ring-slate-900/10"
                  aria-label="Sort reviews"
                >
                  <option value="newest">Most recent</option>
                  <option value="oldest">Oldest first</option>
                  <option value="highest">Highest rating</option>
                  <option value="lowest">Lowest rating</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          )}

          {loading && <ReviewsSkeleton />}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-white px-6 py-10 text-center shadow-sm">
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
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center shadow-sm">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-slate-50 text-slate-400 ring-1 ring-inset ring-slate-200">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-950">No customer reviews yet</p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">
                Verified customers can publish feedback after their order has been delivered.
              </p>
              {!formOpen && (
                <button
                  type="button"
                  onClick={openReviewForm}
                  className="mt-5 h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                >
                  Write the first review
                </button>
              )}
            </div>
          )}

          {!loading && !error && sortedReviews.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              {sortedReviews.map((review) => (
                <ReviewCard
                  key={review._id}
                  review={review}
                  isOwner={getReviewUserId(review) === currentUserId}
                  onEdit={openEditForm}
                  onRequestDelete={setReviewToDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <DeleteReviewDialog
        review={reviewToDelete}
        onClose={() => setReviewToDelete(null)}
        onConfirm={handleDelete}
      />
    </section>
  );
}
