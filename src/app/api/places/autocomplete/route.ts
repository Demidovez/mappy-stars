import { NextResponse } from "next/server";

import { withErrorHandling } from "@/server/http/errors";
import { rateLimit } from "@/server/http/rate-limit";
import { parseQuery } from "@/server/http/validate";
import { searchPlaces } from "@/server/modules/places/places-service";
import { placesAutocompleteQuerySchema } from "@/server/modules/places/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (req: Request) => {
  rateLimit(req, { bucket: "places-autocomplete", limit: 60, windowMs: 60_000 });

  const query = parseQuery(req, placesAutocompleteQuerySchema);
  const suggestions = await searchPlaces(query);

  return NextResponse.json({ suggestions });
});
