"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { StoreProduct } from "@/lib/store-types";
import { useAdmin } from "./AdminProvider";
import { Badge, Button, Empty, Modal, date } from "./AdminUI";

export default function ProductReviewsDialog({ product, onClose }: { product: StoreProduct; onClose: () => void }) {
  const { save, busy } = useAdmin();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const reviews = product.reviews ?? [];

  async function removeReview(reviewId: string) {
    setError("");
    try {
      await save("remove-product-review", { productId: product.id, reviewId });
      setConfirmId(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove this review.");
    }
  }

  return (
    <Modal title={`Reviews for ${product.name}`} onClose={onClose}>
      {reviews.length === 0 ? (
        <Empty title="No reviews yet" description="This product has no saved reviews to remove." />
      ) : (
        <ul className="grid gap-3">
          {reviews.map(review => (
            <li key={review.id} className="admin-panel admin-panel-body grid gap-3 break-words">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{review.title}</h3>
                <Badge>{review.rating} / 5</Badge>
              </div>
              <p className="admin-muted text-xs">
                {review.reviewerName}{Number.isFinite(Date.parse(review.date)) && ` · ${date(review.date)}`}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{review.body}</p>
              {confirmId === review.id ? (
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm review removal">
                  <p className="text-xs">Permanently remove this review?</p>
                  <Button small autoFocus disabled={busy} onClick={() => setConfirmId(null)}>Cancel</Button>
                  <Button small variant="danger" disabled={busy} onClick={() => removeReview(review.id)}>
                    {busy ? "Removing…" : "Remove permanently"}
                  </Button>
                </div>
              ) : (
                <div>
                  <Button small variant="danger" disabled={busy} aria-label={`Remove review by ${review.reviewerName}`} onClick={() => { setError(""); setConfirmId(review.id); }}>
                    <Trash2 size={12} />Remove
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="admin-form-error mt-3" role="alert">{error}</p>}
      <div className="admin-form-actions"><Button onClick={onClose}>Done</Button></div>
    </Modal>
  );
}
