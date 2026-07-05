/** Dark/light theme applies only under `/projects` (list + editor). */
export function isWorkspaceRoute(pathname: string): boolean {
  return pathname === "/projects" || pathname.startsWith("/projects/");
}
