"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LoaderCircle,
  MapPin,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  ALLOWED_IMAGE_TYPES,
  COMPLAINT_PRIORITIES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";
import { useToast } from "@/components/ui/ToastProvider";
import { complaintCreationSchema } from "@/lib/validators";
import type { ComplaintPriority } from "@/types";

type CampusMeta = { categories: string[]; locations: string[] };
type ComplaintField = "title" | "description" | "category" | "location";

export function NewComplaintForm() {
  const showToast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState<CampusMeta>({
    categories: [],
    locations: [],
  });
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaAttempt, setMetaAttempt] = useState(0);
  const [metaError, setMetaError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [priority, setPriority] = useState<ComplaintPriority>("Medium");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ComplaintField, string>>
  >({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdComplaintId, setCreatedComplaintId] = useState("");
  const [possibleDuplicate, setPossibleDuplicate] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const response = await fetch("/api/meta", { cache: "no-store" });
        const result = (await response.json()) as CampusMeta & { error?: string };
        if (!response.ok) {
          throw new Error(result.error ?? "Unable to load campus options.");
        }
        if (active) {
          setMeta(result);
          setMetaError("");
        }
      } catch (error) {
        if (active) {
          const message =
            error instanceof Error
              ? error.message
              : "Unable to load campus options.";
          setMetaError(message);
          showToast(message, "error");
        }
      } finally {
        if (active) {
          setMetaLoading(false);
        }
      }
    }

    void loadMeta();
    return () => {
      active = false;
    };
  }, [metaAttempt, showToast]);

  useEffect(
    () => () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    },
    [previewUrl],
  );

  function chooseImage(file?: File) {
    if (!file) {
      return;
    }

    setFileError("");
    if (!ALLOWED_IMAGE_TYPES.some((allowedType) => allowedType === file.type)) {
      setImageFile(null);
      setPreviewUrl("");
      setFileError("Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setImageFile(null);
      setPreviewUrl("");
      setFileError("Images must be 5 MB or smaller.");
      return;
    }
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseImage(event.target.files?.[0]);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    chooseImage(event.dataTransfer.files[0]);
  }

  function resetForm() {
    setCreatedComplaintId("");
    setPossibleDuplicate(false);
    setTitle("");
    setDescription("");
    setCategory("");
    setLocation("");
    setRoomNumber("");
    setPriority("Medium");
    setImageFile(null);
    setPreviewUrl("");
    setFieldErrors({});
    setFormError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const parsed = complaintCreationSchema.safeParse({
      title,
      description,
      category,
      location,
      roomNumber: roomNumber || undefined,
      priority,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<ComplaintField, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "title" ||
            field === "description" ||
            field === "category" ||
            field === "location") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError("Review the highlighted fields and try again.");
      showToast("Review the highlighted fields and try again.", "error");
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      let image: string | undefined;
      if (imageFile) {
        const uploadData = new FormData();
        uploadData.append("file", imageFile);
        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const uploadResult = (await uploadResponse.json()) as {
          url?: string;
          error?: string;
        };
        if (!uploadResponse.ok || !uploadResult.url) {
          const message = uploadResult.error ?? "Image upload failed.";
          setFileError(message);
          showToast(message, "error");
          setIsSubmitting(false);
          return;
        }
        image = uploadResult.url;
      }

      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, image }),
      });
      const result = (await response.json()) as {
        error?: string;
        complaint?: {
          complaintId: string;
          isPossibleDuplicate: boolean;
        };
      };

      if (!response.ok || !result.complaint) {
        const message = result.error ?? "Unable to submit the complaint.";
        setFormError(message);
        showToast(message, "error");
        return;
      }

      setCreatedComplaintId(result.complaint.complaintId);
      setPossibleDuplicate(result.complaint.isPossibleDuplicate);
      showToast(`Complaint ${result.complaint.complaintId} submitted.`);
    } catch {
      const message =
        "Unable to reach CampusCare. Check your connection and retry.";
      setFormError(message);
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (createdComplaintId) {
    return (
      <motion.section
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-7 text-center shadow-xl shadow-emerald-950/5 sm:p-10"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        role="status"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <Check aria-hidden="true" className="size-7" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
          Request received
        </p>
        <h1 className="font-heading mt-2 break-words text-3xl font-bold tracking-tight text-slate-950">
          Thank you for speaking up.
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
          Your request is in the queue. We&apos;ll keep you updated as the right
          campus team takes a look.
        </p>
        <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 font-mono text-sm font-bold text-slate-800">
          Ticket {createdComplaintId}
        </div>
        {possibleDuplicate && (
          <p className="mx-auto mt-4 max-w-lg rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-900">
            A similar recent request was found. Your report is saved separately
            for staff review.
          </p>
        )}
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
            href={`/complaints/${encodeURIComponent(createdComplaintId)}`}
          >
            Track this request <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            onClick={resetForm}
            type="button"
          >
            Submit another
          </button>
        </div>
      </motion.section>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        href="/complaints"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to my complaints
      </Link>

      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_20px_60px_-38px_rgba(15,23,42,0.3)] sm:p-8">
        <div className="mb-7 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            <Sparkles aria-hidden="true" className="size-4" />
            CampusCare support
          </div>
          <h1 className="font-heading mt-3 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Submit a maintenance complaint
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Tell us what needs attention and where. Your campus team will take
            it from here.
          </p>
        </div>

        {metaError && (
          <div
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {metaError}{" "}
            <button
              className="font-semibold underline"
              onClick={() => {
                setMetaLoading(true);
                setMetaAttempt((attempt) => attempt + 1);
              }}
              type="button"
            >
              Retry
            </button>
          </div>
        )}
        {!metaLoading &&
          !metaError &&
          (!meta.categories.length || !meta.locations.length) && (
            <p
              className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              role="status"
            >
              Campus categories and locations are not available yet. Ask an
              administrator to seed or add the campus options.
            </p>
          )}

        <form className="space-y-6" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              error={fieldErrors.category}
              label="Category"
              required
              id="category"
            >
              <select
                className={inputClass}
                disabled={metaLoading || meta.categories.length === 0}
                id="category"
                required
                onChange={(event) => setCategory(event.target.value)}
                value={category}
              >
                <option value="">
                  {metaLoading ? "Loading categories…" : "Choose a category"}
                </option>
                {meta.categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              error={fieldErrors.location}
              label="Campus location"
              required
              id="location"
            >
              <select
                className={inputClass}
                disabled={metaLoading || meta.locations.length === 0}
                id="location"
                required
                onChange={(event) => setLocation(event.target.value)}
                value={location}
              >
                <option value="">
                  {metaLoading ? "Loading locations…" : "Choose a building"}
                </option>
                {meta.locations.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
            <Field label="Room or area" id="roomNumber">
              <div className="relative">
                <MapPin
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  className={`${inputClass} pl-9`}
                  id="roomNumber"
                  maxLength={40}
                  onChange={(event) => setRoomNumber(event.target.value)}
                  placeholder="e.g. Room 204, west entrance"
                  value={roomNumber}
                />
              </div>
            </Field>
            <Field label="Priority" required id="priority">
              <select
                className={inputClass}
                id="priority"
                required
                onChange={(event) =>
                  setPriority(
                    COMPLAINT_PRIORITIES.find((item) => item === event.target.value) ??
                      "Medium",
                  )
                }
                value={priority}
              >
                {COMPLAINT_PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field error={fieldErrors.title} label="Title" required id="title">
            <input
              className={inputClass}
              id="title"
              maxLength={160}
              required
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Summarize the issue in a few words"
              value={title}
            />
          </Field>

          <Field
            error={fieldErrors.description}
            label="Description"
            required
            id="description"
          >
            <textarea
              className={`${inputClass} min-h-32 resize-y py-3`}
              id="description"
              maxLength={5000}
              required
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What happened? When did you notice it? Add any useful details."
              value={description}
            />
            <p className="mt-1 text-right text-[11px] text-slate-400">
              {description.length}/5000
            </p>
          </Field>

          <Field error={fileError} label="Photo (optional)" id="image">
            <div
              className={`rounded-2xl border border-dashed p-4 transition ${
                isDragging
                  ? "border-blue-400 bg-blue-50"
                  : "border-slate-300 bg-slate-50/70 hover:border-slate-400"
              }`}
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setIsDragging(false);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={onDrop}
            >
              <input
                accept={ALLOWED_IMAGE_TYPES.join(",")}
                className="sr-only"
                id="image"
                onChange={onFileChange}
                ref={fileInputRef}
                type="file"
              />
              {imageFile && previewUrl ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Image
                    alt="Preview of selected complaint attachment"
                    className="h-32 w-full rounded-xl object-cover sm:w-44"
                    height={128}
                    src={previewUrl}
                    unoptimized
                    width={176}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {imageFile.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {(imageFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                    <button
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800"
                      onClick={() => {
                        setImageFile(null);
                        setFileError("");
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      type="button"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                      Remove image
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                    <Upload aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <label
                      className="cursor-pointer text-sm font-semibold text-blue-700 hover:text-blue-800"
                      htmlFor="image"
                    >
                      Choose an image
                      <span className="font-normal text-slate-500">
                        {" "}
                        or drag it here
                      </span>
                    </label>
                    <p className="mt-1 text-xs text-slate-500">
                      JPEG, PNG, or WebP · 5 MB maximum
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Field>

          <AnimatePresence initial={false}>
            {formError && (
              <motion.p
                animate={{ opacity: 1, height: "auto" }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                exit={{ opacity: 0, height: 0 }}
                initial={{ opacity: 0, height: 0 }}
                role="alert"
              >
                {formError}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500">
              Fields marked <span className="font-bold text-rose-600">*</span>{" "}
              are required.
            </p>
            <button
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/15 transition hover:-translate-y-0.5 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                isSubmitting ||
                metaLoading ||
                Boolean(metaError) ||
                !meta.categories.length ||
                !meta.locations.length
              }
              type="submit"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                  {imageFile ? "Uploading and submitting…" : "Submitting…"}
                </>
              ) : (
                <>
                  Submit complaint <ArrowRight aria-hidden="true" className="size-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputClass =
  "min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

function Field({
  id,
  label,
  required = false,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        className="mb-1.5 block text-sm font-semibold text-slate-700"
        htmlFor={id}
      >
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-xs font-medium text-rose-700">{error}</p>
      )}
    </div>
  );
}
