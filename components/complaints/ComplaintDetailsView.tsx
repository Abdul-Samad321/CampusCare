"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  LoaderCircle,
  MapPin,
  MessageSquareText,
  Star,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { useToast } from "@/components/ui/ToastProvider";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/ui";
import { ROLE_DEFINITIONS, STATUS_METADATA } from "@/lib/constants";
import { feedbackSchema } from "@/lib/validators";
import {
  formatCampusDate,
  formatCampusDateTime,
} from "@/lib/format-date";
import type {
  ComplaintDetails,
} from "@/modules/complaint/complaint.service";
import type { ComplaintStatus, UserRole } from "@/types";

const lifecycle: ComplaintStatus[] = [
  "Submitted",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
];

function formatDate(value: string, includeTime = false): string {
  return includeTime
    ? formatCampusDateTime(value)
    : formatCampusDate(value);
}

export function ComplaintDetailsView({
  complaint,
  viewerRole,
}: {
  complaint: ComplaintDetails;
  viewerRole: UserRole;
}) {
  const showToast = useToast();
  const router = useRouter();
  const [currentStatus, setCurrentStatus] = useState(complaint.status);
  const [feedback, setFeedback] = useState(complaint.feedback);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackSuccess, setFeedbackSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const backHref =
    viewerRole === "Student / Faculty / Staff"
      ? "/complaints"
      : ROLE_DEFINITIONS[viewerRole].redirectTo;
  const currentStep = lifecycle.indexOf(currentStatus);

  async function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedbackError("");
    setFeedbackSuccess("");

    const parsed = feedbackSchema.safeParse({
      complaintId: complaint.complaintId,
      rating,
      comment: comment.trim() || undefined,
    });
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Choose a rating from 1 to 5.";
      setFeedbackError(message);
      showToast(message, "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = (await response.json()) as {
        error?: string;
        status?: ComplaintStatus;
        feedback?: { rating: number; comment?: string; date: string };
      };

      if (!response.ok || !result.feedback || !result.status) {
        const message =
          result.error ?? "Unable to submit feedback. Please try again.";
        setFeedbackError(message);
        showToast(message, "error");
        return;
      }

      setFeedback(result.feedback);
      setCurrentStatus(result.status);
      setFeedbackSuccess("Thank you. Your feedback closed this request.");
      showToast("Feedback submitted. Complaint closed.");
      router.refresh();
    } catch {
      const message = "Unable to reach CampusCare. Please retry.";
      setFeedbackError(message);
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        href={backHref}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to {viewerRole === "Student / Faculty / Staff" ? "my complaints" : "workspace"}
      </Link>

      <motion.section
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_16px_50px_-34px_rgba(15,23,42,0.28)] sm:p-8"
        initial={{ opacity: 0, y: 12 }}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="font-mono text-xs font-semibold text-slate-400">
              {complaint.complaintId}
            </p>
            <h1 className="font-heading mt-2 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {complaint.title}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
              <span>{complaint.category}</span>
              <span aria-hidden="true">·</span>
              <MapPin aria-hidden="true" className="size-3.5" />
              <span>{complaint.location}</span>
              {complaint.roomNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{complaint.roomNumber}</span>
                </>
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <StatusBadge value={currentStatus} />
            <StatusBadge value={complaint.priority} />
          </div>
        </div>

        <div className="mt-8 min-w-0 max-w-full overflow-x-auto overscroll-x-contain pb-2">
          <ol
            aria-label="Complaint lifecycle"
            className="flex min-w-[620px] items-start"
          >
            {lifecycle.map((status, index) => {
              const complete = index <= currentStep;
              const active = index === currentStep;
              return (
                <li
                  className="relative flex flex-1 flex-col items-center"
                  key={status}
                >
                  {index < lifecycle.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-1/2 top-4 h-0.5 w-full ${
                        index < currentStep ? "bg-blue-500" : "bg-slate-200"
                      }`}
                    />
                  )}
                  <motion.span
                    animate={{ scale: active ? 1.08 : 1 }}
                    className={`relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-bold ${
                      complete
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-400"
                    } ${active ? "ring-4 ring-blue-100" : ""}`}
                    transition={{ duration: 0.2 }}
                  >
                    {complete ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      index + 1
                    )}
                  </motion.span>
                  <span
                    className={`mt-2 text-center text-[11px] font-semibold ${
                      active ? "text-blue-700" : "text-slate-500"
                    }`}
                  >
                    {STATUS_METADATA[status].label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-7 grid gap-6 border-t border-slate-100 pt-6 lg:grid-cols-[1fr_280px]">
          <div>
            <h2 className="font-heading text-base font-bold text-slate-900">
              About this request
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
              {complaint.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 aria-hidden="true" className="size-3.5" />
                Submitted {formatDate(complaint.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserRound aria-hidden="true" className="size-3.5" />
                Reported by {complaint.createdBy.name}
              </span>
            </div>
            {complaint.image && (
              <ImageLightbox
                alt={`Attached image for ${complaint.title}`}
                className="mt-5 block max-w-lg overflow-hidden rounded-2xl border border-slate-200"
                src={complaint.image}
              >
                <Image
                  alt={`Attached image for ${complaint.title}`}
                  className="max-h-72 w-full object-cover"
                  height={576}
                  src={complaint.image}
                  width={960}
                />
              </ImageLightbox>
            )}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
              Assigned team
            </h2>
            {complaint.assignedTo ? (
              <div className="mt-3 flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-sm font-bold text-violet-800">
                  {complaint.assignedTo.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase())
                    .join("")}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">
                    {complaint.assignedTo.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {complaint.assignedTo.role}
                  </p>
                  <a
                    className="mt-1 block break-all text-xs text-blue-700 hover:underline"
                    href={`mailto:${complaint.assignedTo.email}`}
                  >
                    {complaint.assignedTo.email}
                  </a>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Your request is waiting to be assigned to a campus team.
              </p>
            )}
          </aside>
        </div>
      </motion.section>

      <section className="grid gap-6 lg:grid-cols-[1fr_0.86fr]">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-blue-600">
                Keep track
              </p>
              <h2 className="font-heading mt-1 text-lg font-bold text-slate-900">
                Status history
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {complaint.statusHistory.length} updates
            </span>
          </div>

          {complaint.statusHistory.length > 0 ? (
            <ol className="mt-6 space-y-0">
              {complaint.statusHistory.map((event, index) => (
                <li className="relative flex gap-4 pb-6 last:pb-0" key={`${event.date}-${index}`}>
                  {index < complaint.statusHistory.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-[13px] top-7 w-px bg-slate-200"
                    />
                  )}
                  <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700 ring-4 ring-white">
                    <Check aria-hidden="true" className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {event.oldStatus === "None"
                          ? "Complaint submitted"
                          : `${event.oldStatus} → ${event.newStatus}`}
                      </p>
                      <time
                        className="text-[11px] text-slate-400"
                        dateTime={event.date}
                      >
                        {formatDate(event.date, true)}
                      </time>
                    </div>
                    <p className="mt-1 break-words text-xs leading-5 text-slate-500">
                      {event.note}
                      {event.changedBy
                        ? ` · ${event.changedBy.name} (${event.changedBy.role})`
                        : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-5 text-sm text-slate-500">
              No status updates have been recorded yet.
            </p>
          )}
        </div>

        <FeedbackPanel
          complaint={complaint}
          feedback={feedback}
          isSubmitting={isSubmitting}
          onCommentChange={setComment}
          onRatingChange={setRating}
          onSubmit={submitFeedback}
          rating={rating}
          comment={comment}
          currentStatus={currentStatus}
          viewerRole={viewerRole}
          error={feedbackError}
          success={feedbackSuccess}
        />
      </section>
    </div>
  );
}

function FeedbackPanel({
  complaint,
  feedback,
  currentStatus,
  viewerRole,
  rating,
  comment,
  error,
  success,
  isSubmitting,
  onRatingChange,
  onCommentChange,
  onSubmit,
}: {
  complaint: ComplaintDetails;
  feedback: ComplaintDetails["feedback"];
  currentStatus: ComplaintStatus;
  viewerRole: UserRole;
  rating: number;
  comment: string;
  error: string;
  success: string;
  isSubmitting: boolean;
  onRatingChange: (rating: number) => void;
  onCommentChange: (comment: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  if (
    currentStatus === "Resolved" &&
    viewerRole === "Student / Faculty / Staff"
  ) {
    return (
      <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/80 to-white p-5 sm:p-7">
        <div className="flex size-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <MessageSquareText aria-hidden="true" className="size-5" />
        </div>
        <h2 className="font-heading mt-4 text-lg font-bold text-slate-900">
          How did we do?
        </h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Your feedback closes this request and helps the campus team improve.
        </p>
        <form className="mt-5 space-y-4" onSubmit={onSubmit}>
          <fieldset>
            <legend className="text-xs font-semibold text-slate-700">
              Rate the resolution
            </legend>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  aria-label={`${value} star${value === 1 ? "" : "s"}`}
                  aria-pressed={rating === value}
                  className="rounded-lg p-1.5 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-600"
                  key={value}
                  onClick={() => onRatingChange(value)}
                  type="button"
                >
                  <Star
                    aria-hidden="true"
                    className={`size-6 ${
                      value <= rating
                        ? "fill-amber-400 text-amber-500"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-xs font-semibold text-slate-700" htmlFor="feedback-comment">
            Optional comment
            <textarea
              className="mt-1.5 min-h-24 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-100"
              id="feedback-comment"
              maxLength={2000}
              onChange={(event) => onCommentChange(event.target.value)}
              placeholder="Share a few words about the resolution"
              value={comment}
            />
          </label>
          <AnimatePresence initial={false}>
            {(error || success) && (
              <motion.p
                animate={{ opacity: 1, height: "auto" }}
                className={`rounded-xl px-3 py-2 text-xs ${
                  error
                    ? "bg-rose-50 text-rose-800"
                    : "bg-emerald-50 text-emerald-800"
                }`}
                exit={{ opacity: 0, height: 0 }}
                initial={{ opacity: 0, height: 0 }}
                role={error ? "alert" : "status"}
              >
                {error || success}
              </motion.p>
            )}
          </AnimatePresence>
          <button
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <>
                Submit feedback & close
                <ArrowRight aria-hidden="true" className="size-4" />
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  if (feedback) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white p-5 sm:p-7">
        <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <Check aria-hidden="true" className="size-5" />
        </div>
        <h2 className="font-heading mt-4 text-lg font-bold text-slate-900">
          Your submitted feedback
        </h2>
        <div
          aria-label={`${feedback.rating} out of 5 stars`}
          className="mt-3 flex gap-1"
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <Star
              aria-hidden="true"
              className={`size-5 ${
                value <= feedback.rating
                  ? "fill-amber-400 text-amber-500"
                  : "text-slate-300"
              }`}
              key={value}
            />
          ))}
        </div>
        {feedback.comment && (
          <blockquote className="mt-4 border-l-2 border-emerald-300 pl-3 text-sm leading-6 text-slate-600">
            {feedback.comment}
          </blockquote>
        )}
        <p className="mt-4 text-xs text-slate-500">
          Submitted {formatDate(feedback.date)}
        </p>
        {success && (
          <p className="mt-3 text-xs font-medium text-emerald-700" role="status">
            {success}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7">
      <div className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        <MessageSquareText aria-hidden="true" className="size-5" />
      </div>
      <h2 className="font-heading mt-4 text-lg font-bold text-slate-900">
        {currentStatus === "Closed" ? "Request closed" : "Feedback"}
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {viewerRole === "Student / Faculty / Staff"
          ? currentStatus === "Closed"
            ? "This request is closed. Thanks for helping improve campus care."
            : "You can leave feedback once the request has been resolved."
          : "Feedback from the request owner will appear here when submitted."}
      </p>
      <p className="mt-4 text-xs text-slate-400">
        {complaint.complaintId}
      </p>
    </div>
  );
}
