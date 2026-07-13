"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui";

import { usePlaceSuggestions } from "./usePlaceSuggestions";

import type { PlaceSuggestion } from "./types";

type PlaceAutocompleteProps = {
  biasLat?: number;
  biasLon?: number;
  className?: string;
  placeholder?: string;
  value?: string;
  onSelect: (place: PlaceSuggestion) => void;
  onValueChange?: (value: string) => void;
};

export const PlaceAutocomplete = ({
  biasLat,
  biasLon,
  className,
  onSelect,
  onValueChange,
  placeholder = "Search city or place…",
  value = "",
}: PlaceAutocompleteProps) => {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(value);
  const [isFocused, setIsFocused] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputValue = isFocused ? query : value;

  const { error, isLoading, suggestions } = usePlaceSuggestions({
    biasLat,
    biasLon,
    enabled: isOpen,
    query: inputValue,
  });

  const showDropdown = isOpen && inputValue.trim().length >= 3;

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setActiveIndex(-1);
  }, []);

  const handleSelect = useCallback(
    (place: PlaceSuggestion) => {
      setQuery(place.label);
      closeDropdown();
      onSelect(place);
    },
    [closeDropdown, onSelect],
  );

  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
    setIsOpen(true);
    setActiveIndex(-1);
  }, []);

  const handleInputBlur = useCallback(() => {
    setIsFocused(false);
    onValueChange?.(query.trim().slice(0, 100));
  }, [onValueChange, query]);

  const handleInputFocus = useCallback(() => {
    setQuery(value);
    setIsFocused(true);

    if (value.trim().length >= 3) {
      setIsOpen(true);
    }
  }, [value]);

  const handleInputKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (!showDropdown) {
        if (event.key === "ArrowDown" && inputValue.trim().length >= 3) {
          setIsOpen(true);
        }

        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown();

        return;
      }

      if (suggestions.length === 0) {
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((current) => (current + 1) % suggestions.length);

        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((current) => (current <= 0 ? suggestions.length - 1 : current - 1));

        return;
      }

      if (event.key === "Enter" && activeIndex >= 0) {
        event.preventDefault();

        const place = suggestions[activeIndex];

        if (place) {
          handleSelect(place);
        }
      }
    },
    [activeIndex, closeDropdown, handleSelect, inputValue, showDropdown, suggestions],
  );

  const handleSuggestionMouseDown = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  }, []);

  const handleSuggestionClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const index = Number(event.currentTarget.dataset.index);

      if (!Number.isFinite(index)) {
        return;
      }

      const place = suggestions[index];

      if (place) {
        handleSelect(place);
      }
    },
    [handleSelect, suggestions],
  );

  useEffect(() => {
    if (!showDropdown) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        closeDropdown();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [closeDropdown, showDropdown]);

  return (
    <div className={cn("relative w-full min-w-0", className)} ref={rootRef}>
      <Input
        aria-autocomplete="list"
        aria-controls={showDropdown ? listboxId : undefined}
        aria-expanded={showDropdown}
        autoComplete="off"
        onBlur={handleInputBlur}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onKeyDown={handleInputKeyDown}
        placeholder={placeholder}
        role="combobox"
        spellCheck={false}
        value={inputValue}
      />

      {showDropdown ? (
        <div
          className="absolute top-[calc(100%+4px)] z-50 max-h-56 w-full overflow-auto rounded-xl border border-input bg-popover p-1 shadow-md"
          id={listboxId}
          role="listbox"
        >
          {isLoading ? <p className="px-2.5 py-2 text-sm text-muted-foreground">Searching…</p> : null}

          {!isLoading && error ? (
            <p className="px-2.5 py-2 text-sm text-muted-foreground">Could not load places. Try again.</p>
          ) : null}

          {!isLoading && !error && suggestions.length === 0 ? (
            <p className="px-2.5 py-2 text-sm text-muted-foreground">No places found.</p>
          ) : null}

          {!isLoading && !error
            ? suggestions.map((place, index) => (
                <button
                  aria-selected={index === activeIndex}
                  className={cn(
                    "flex w-full rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                    index === activeIndex && "bg-accent text-accent-foreground",
                  )}
                  data-index={index}
                  key={`${place.lat},${place.lon},${place.label}`}
                  onClick={handleSuggestionClick}
                  onMouseDown={handleSuggestionMouseDown}
                  role="option"
                  type="button"
                >
                  {place.label}
                </button>
              ))
            : null}
        </div>
      ) : null}
    </div>
  );
};
