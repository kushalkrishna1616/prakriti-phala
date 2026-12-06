import manifestJson from "../../../public/pour/manifest.json" with { type: "json" };

export interface StreamSpriteConfig {
  url: string;
  frames: number;
  columns: number;
}

export interface PourAssetSet {
  bg: string;
  shadow: string;
  bowlBack: string;
  heap: string;
  stream: string;
  jar: string;
  lid: string;
  bowlFront: string;
  particles: string;
  staticStill: string;
  streamSprite: StreamSpriteConfig | null;
}

export interface PourManifest {
  version: string;
  mode: string;
  sceneDimensions: { width: number; height: number };
  pivotPercent: { x: number; y: number };
  budgetsKB: { desktop: number; tablet: number; mobile: number };
  defaultAssets: PourAssetSet;
}

export const POUR_MANIFEST: PourManifest = manifestJson as PourManifest;

export function resolvePourAssets(
  overrides?: Partial<PourAssetSet> | null
): PourAssetSet {
  if (!overrides) return POUR_MANIFEST.defaultAssets;
  return {
    ...POUR_MANIFEST.defaultAssets,
    ...overrides,
  };
}
