/** Renders `children` once a section has scrolled into view, else a layout-preserving fallback. */
export const RevealSwap = ({
  children,
  fallback = null,
  visible,
}: {
  children: React.ReactNode;
  visible: boolean;
  fallback?: React.ReactNode;
}) => (visible ? <>{children}</> : <>{fallback}</>);
