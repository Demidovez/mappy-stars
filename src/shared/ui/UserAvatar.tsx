"use client";

import { useEffect, useState } from "react";

import { getUserInitials, resolveUserAvatarColor } from "@/shared/lib/user-avatar";
import { cn } from "@/shared/lib/utils";

import type { ApiUser } from "@/shared/api/types";

type UserAvatarProps = {
  user: Pick<ApiUser, "avatarColor" | "avatarUrl" | "displayName" | "email">;
  className?: string;
  size?: "md" | "sm";
};

const sizeClass: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
};

export const UserAvatar = ({ className, size = "sm", user }: UserAvatarProps) => {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<null | string>(null);
  const [loadedAvatarUrl, setLoadedAvatarUrl] = useState<null | string>(null);
  const initials = getUserInitials(user.displayName, user.email);
  const backgroundColor = resolveUserAvatarColor(user.avatarColor);
  const avatarUrl = user.avatarUrl;

  useEffect(() => {
    if (!avatarUrl || failedAvatarUrl === avatarUrl) {
      return;
    }

    let cancelled = false;

    const image = new Image();

    image.referrerPolicy = "no-referrer";

    image.onload = () => {
      if (!cancelled) {
        setLoadedAvatarUrl(avatarUrl);
      }
    };

    image.onerror = () => {
      if (!cancelled) {
        setFailedAvatarUrl(avatarUrl);
      }
    };

    image.src = avatarUrl;

    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [avatarUrl, failedAvatarUrl]);

  const showImage = Boolean(avatarUrl && loadedAvatarUrl === avatarUrl);

  if (showImage && avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt=""
        className={cn("shrink-0 rounded-full object-cover", sizeClass[size], className)}
        referrerPolicy="no-referrer"
        src={avatarUrl}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[0.5px] text-white",
        sizeClass[size],
        className,
      )}
      style={{ backgroundColor }}
    >
      {initials}
    </span>
  );
};
