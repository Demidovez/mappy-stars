import { useSyncExternalStore } from "react";

import { CarouselPlaceholder } from "./CarouselPlaceholder";
import { ResourceExamplesCarouselLoaded, type ResourceExamplesCarouselProps } from "./ResourceExamplesCarouselLoaded";

const subscribeNoop = () => () => {};

export const ResourceExamplesCarousel = (props: ResourceExamplesCarouselProps) => {
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  if (!isClient) {
    return <CarouselPlaceholder />;
  }

  return <ResourceExamplesCarouselLoaded {...props} />;
};
