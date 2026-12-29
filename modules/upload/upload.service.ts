import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/constants";
import { ServiceError } from "@/lib/errors";

const extensionByType: Record<(typeof ALLOWED_IMAGE_TYPES)[number], string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

function isAllowedImageType(type: string): type is AllowedImageType {
  return ALLOWED_IMAGE_TYPES.some((allowedType) => allowedType === type);
}

function hasMatchingSignature(type: string, bytes: Uint8Array): boolean {
  if (type === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (type === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  return (
    type === "image/webp" &&
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}

export async function saveUploadedImage(file: File): Promise<string> {
  const contentType = file.type;
  if (!isAllowedImageType(contentType)) {
    throw new ServiceError(
      "Unsupported image type. Upload a JPEG, PNG, or WebP image.",
      400,
    );
  }

  if (file.size === 0) {
    throw new ServiceError("The selected image is empty.", 400);
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new ServiceError("Image must be 5 MB or smaller.", 413);
  }

  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!hasMatchingSignature(contentType, header)) {
    throw new ServiceError(
      "The file contents do not match the selected image type.",
      400,
    );
  }

  const originalBaseName = file.name
    .split(/[\\/]/)
    .pop()
    ?.replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 60);
  const safeBaseName = originalBaseName || "campuscare-image";
  const filename = `${randomUUID()}-${safeBaseName}${extensionByType[contentType]}`;
  const imageBuffer = Buffer.from(await file.arrayBuffer());
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createHash("sha1")
      .update(`timestamp=${timestamp}${apiSecret}`)
      .digest("hex");
    const formData = new FormData();
    formData.set(
      "file",
      new Blob([imageBuffer], { type: contentType }),
      filename,
    );
    formData.set("api_key", apiKey);
    formData.set("timestamp", timestamp);
    formData.set("signature", signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: "POST", body: formData },
    );
    const result = (await response.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!response.ok) {
      throw new ServiceError(
        result.error?.message ?? "The image could not be uploaded to Cloudinary.",
        502,
      );
    }
    if (!result.secure_url?.startsWith("https://")) {
      throw new ServiceError(
        "Cloudinary returned an invalid image URL.",
        502,
      );
    }

    return result.secure_url;
  }

  if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    return `data:${contentType};base64,${imageBuffer.toString("base64")}`;
  }

  const uploadDirectory = path.join(process.cwd(), "public", "uploads");
  const destination = path.join(uploadDirectory, filename);

  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(destination, imageBuffer, { flag: "wx" });

  return `/uploads/${filename}`;
}
