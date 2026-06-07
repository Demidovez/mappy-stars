import { NextResponse } from "next/server";

import { getAuthUser } from "@/server/http/auth";
import { BadRequestError, withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import {
  createFromUpload,
  listForUser,
  serializeUserImage,
} from "@/server/modules/user-images/user-images-service";
import { USER_IMAGE_MAX_BYTES } from "@/server/modules/user-images/user-images.constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);
  const rows = await listForUser(user.userId);

  return NextResponse.json(rows.map((r) => serializeUserImage(r)));
});

export const POST = withErrorHandling(async (req: Request) => {
  const user = await getAuthUser(req);

  rateLimit(req, { bucket: "user-images-upload", limit: 30, windowMs: 60_000 });

  const form = await req.formData();
  const file = form.get("file");

  if (!(file instanceof File)) {
    throw new BadRequestError("file is required");
  }

  if (file.size > USER_IMAGE_MAX_BYTES) {
    throw new BadRequestError(
      `Image must be at most ${USER_IMAGE_MAX_BYTES / (1024 * 1024)} MB`,
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  const row = await createFromUpload(user.userId, {
    originalname: file.name,
    mimetype: file.type,
    size: buffer.length,
    buffer,
  });

  return NextResponse.json(serializeUserImage(row));
});
