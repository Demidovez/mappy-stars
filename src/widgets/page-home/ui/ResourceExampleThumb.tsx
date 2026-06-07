import { useCallback } from "react";

type ResourceExampleThumbProps = {
  openLabel: string;
  src: string;
  onOpen: (src: string) => void;
};

export const ResourceExampleThumb = ({ src, onOpen, openLabel }: ResourceExampleThumbProps) => {
  const handleClick = useCallback(() => {
    onOpen(src);
  }, [onOpen, src]);

  return (
    <button
      aria-label={openLabel}
      className="group mx-auto mt-6 w-3/4 cursor-zoom-in rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00373e]"
      onClick={handleClick}
      type="button"
    >
      <span className="block w-full shadow-[0_10px_36px_-4px_rgba(0,55,62,0.22)] transition-shadow duration-300 ease-out group-hover:shadow-[0_14px_44px_-2px_rgba(0,55,62,0.28)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- Figma MCP CDN assets; switch to next/image after hosts are configured */}
        <img
          alt=""
          className="block h-auto w-full object-contain transition duration-300 ease-out group-hover:scale-[1.02]"
          decoding="async"
          src={src}
        />
      </span>
    </button>
  );
};
