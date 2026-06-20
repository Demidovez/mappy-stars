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
  const initials = getUserInitials(user.displayName, user.email);
  const backgroundColor = resolveUserAvatarColor(user.avatarColor);

  if (user.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        alt=""
        className={cn("shrink-0 rounded-full object-cover", sizeClass[size], className)}
        src={user.avatarUrl}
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
