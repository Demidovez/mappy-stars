export type PlaceSuggestion = {
  label: string;
  lat: number;
  lon: number;
  timezone?: number;
};

export type PlacesAutocompleteResponse = {
  suggestions: PlaceSuggestion[];
};
