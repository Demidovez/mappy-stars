declare module "opentype.js" {
  export type Path = {
    toPathData: (decimalPlaces?: number) => string;
  };

  export type Font = {
    names?: Record<string, Record<string, string> | undefined>;
    getAdvanceWidth: (text: string, fontSize: number) => number;
    getPath: (text: string, x: number, y: number, fontSize: number) => Path;
  };

  export function parse(buffer: ArrayBuffer): Font;
}
