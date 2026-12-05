'use client';
import InputFocusGuard from './InputFocusGuard';
import RuntimeDiagnostics from './RuntimeDiagnostics';
import VisitBeacon from './VisitBeacon';

/** Фоновые части приложения без разметки: диагностика ошибок и счётчик посещений для консоли владельца. */
export default function OrdinaryRuntime() {
  return <><InputFocusGuard/><RuntimeDiagnostics/><VisitBeacon/></>;
}
