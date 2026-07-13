import { z } from "zod";

export const placesAutocompleteQuerySchema = z.object({
  q: z.string().trim().min(3).max(200),
  biasLat: z.coerce.number().min(-90).max(90).optional(),
  biasLon: z.coerce.number().min(-180).max(180).optional(),
});

export type PlacesAutocompleteQuery = z.infer<typeof placesAutocompleteQuerySchema>;
