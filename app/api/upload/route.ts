import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuth } from "@/modules/auth/auth.service";
import { saveUploadedImage } from "@/modules/upload/upload.service";

export async function POST(request: Request) {
  try {
    await requireAuth();
  } catch (error) {
    return apiErrorResponse(error, "Authorize image upload");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must contain multipart form data." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Select an image file to upload." },
      { status: 400 },
    );
  }

  try {
    const url = await saveUploadedImage(file);
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error, "Upload image");
  }
}
