/**
 * Корпуса AITU: как подписывать на карточке и куда строить маршрут в 2ГИС.
 * `at` — [долгота, широта], `firm` — id организации в 2ГИС (из ссылок на места).
 */
export interface Building { label: string; at: [number, number]; firm: string }

export const BUILDINGS: Record<string, Building> = {
  "Главный": { label: "Основной", at: [71.418041, 51.090652], firm: "70000001036709805" },
  "Коркем": { label: "Коркем", at: [71.425834, 51.107649], firm: "70000001117497830" },
  "IEC": { label: "IEC", at: [71.421414, 51.092774], firm: "70000001043607340" },
};

export const buildingOf = (room: string): Building | null => BUILDINGS[room.split(" · ")[1] ?? ""] ?? null;

/** Маршрут в 2ГИС: старт пустой — 2ГИС подставит текущее место человека. */
export function routeUrl(b: Building): string {
  return `https://2gis.kz/astana/directions/points/%7C${b.at[0]}%2C${b.at[1]}%3B${b.firm}`;
}
