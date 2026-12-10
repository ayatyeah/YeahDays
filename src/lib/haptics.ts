/**
 * Тактильная отдача на телефоне. Узор по смыслу, чтобы ощущения были
 * одинаковыми по всему приложению. Нет поддержки (iOS Safari, компьютер) — тишина.
 */
const PATTERNS = {
  /** касание кнопки, выбор */
  tap: 8,
  /** действие завершено: дедлайн сделан, ответ пришёл */
  success: [10, 40, 16],
  /** ошибка, отказ */
  error: [24, 50, 24],
} as const;

export function haptic(kind: keyof typeof PATTERNS = "tap") {
  try { navigator.vibrate?.(PATTERNS[kind] as number | number[]); } catch { /* вибрации нет */ }
}
