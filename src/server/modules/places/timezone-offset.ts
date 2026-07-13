type GeoapifyTimezone = {
  offset_DST_seconds?: number;
  offset_STD_seconds?: number;
};

/** Converts Geoapify timezone metadata to the star-map UTC offset in hours. */
export function timezoneOffsetHoursFromGeoapify(timezone: GeoapifyTimezone | undefined): number | undefined {
  if (!timezone) {
    return undefined;
  }

  const seconds = timezone.offset_DST_seconds ?? timezone.offset_STD_seconds;

  if (seconds === undefined || !Number.isFinite(seconds)) {
    return undefined;
  }

  return seconds / 3600;
}
