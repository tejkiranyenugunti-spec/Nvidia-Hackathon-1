export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || "";

export const SJSU_CENTER: [number, number] = [-121.8811, 37.3352];
export const DEFAULT_ZOOM = 16;

export function getMapStyle(): string {
  return "mapbox://styles/mapbox/dark-v11";
}
