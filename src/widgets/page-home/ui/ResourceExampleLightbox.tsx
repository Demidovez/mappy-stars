import { ImagePreviewLightbox } from "@/shared/ui/ImagePreviewLightbox";

type ResourceExampleLightboxProps = {
  closeLabel: string;
  src: null | string;
  onClose: () => void;
};

export const ResourceExampleLightbox = ({ src, onClose, closeLabel }: ResourceExampleLightboxProps) => {
  return <ImagePreviewLightbox alt="Enlarged example poster" closeLabel={closeLabel} onClose={onClose} src={src} />;
};
