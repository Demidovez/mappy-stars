export interface RenderOptions {
  backgroundColor: string;
  date: string;
  lang: string;
  lat: number;
  lon: number;
  shape: "circle" | "rect";
  showConstellationBoundaries: boolean;
  showConstellationLines: boolean;
  showConstellationNames: boolean;
  showDSONames: boolean;
  showDSOs: boolean;
  showEclipticLine: boolean;
  showEquatorialLine: boolean;
  showGalacticPlane: boolean;
  showGrid: boolean;
  showMilkyWay: boolean;
  showMoon: boolean;
  showPlanetNames: boolean;
  showPlanets: boolean;
  showStarNames: boolean;
  showStars: boolean;
  showSun: boolean;
  showSupergalacticPlane: boolean;
  starColor: string;
  time: string;
  timezone: number;
  useSpectralColors: boolean;
  width: number;
  /** When `skeleton`, output is stripped of CSS theme; caller applies `mapTheme` (bake). */
  renderMode?: "full" | "skeleton";
}
