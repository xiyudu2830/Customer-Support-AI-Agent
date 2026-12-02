import { CheckCheck, Copy, Headphones } from "lucide-react";
import type { Action } from "../shared";

export function ActionReceipt({
  action,
  onCopy,
}: {
  action: Action;
  onCopy: () => void;
}) {
  const review = action.type === "handoff";
  return (
    <section
      className={`action-receipt ${review ? "review" : ""}`}
      aria-label={review ? "Review request receipt" : "Action receipt"}
    >
      <div className="receipt-heading">
        {review ? <Headphones size={18} /> : <CheckCheck size={18} />}
        <strong>
          {review
            ? "Ready for specialist review"
            : action.type === "refund"
              ? "Refund request approved"
              : "Renewal canceled"}
        </strong>
        <span>{review ? "Review needed" : "Completed"}</span>
      </div>
      <p>{action.detail}</p>
      <div className="receipt-reference">
        <span>
          Reference <code>{action.id}</code>
        </span>
        <button onClick={onCopy} aria-label="Copy action reference">
          <Copy size={14} />
        </button>
      </div>
      <small>
        {review
          ? "Simulated handoff saved with this conversation. No external ticket was sent."
          : "Simulated account action. No payment or real account was changed."}
      </small>
    </section>
  );
}
