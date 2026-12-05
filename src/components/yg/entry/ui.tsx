"use client";

/** Элементы окон входа: поля с плавающей подписью, шапка карточки, ошибки. */

import { useId, useState } from "react";
import { Icon, YgMark } from "../Icon";

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "placeholder"> & { label: string; icon: string; invalid?: boolean; ok?: boolean };

/** Поле: иконка слева, подпись внутри, уезжает вверх при фокусе или вводе. */
export function Field({ label, icon, invalid, ok, className, ...rest }: InputProps) {
  const id = useId();
  return (
    <div className={"yg-f" + (invalid ? " err" : "") + (className ? " " + className : "")}>
      <Icon name={icon} />
      <input id={id} placeholder=" " aria-invalid={invalid || undefined} {...rest} />
      <label htmlFor={id}>{label}</label>
      {ok && <span className="yg-f-ok" role="img" aria-label="OK"><Icon name="check-circle" fill /></span>}
    </div>
  );
}

/** Пароль с кнопкой «показать». */
export function PasswordField({ label, icon = "lock-simple", invalid, showLabel = "Show password", hideLabel = "Hide password", ok, ...rest }: Omit<InputProps, "icon" | "type"> & { icon?: string; showLabel?: string; hideLabel?: string }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div className={"yg-f has-btn" + (invalid ? " err" : "")}>
      <Icon name={icon} />
      <input id={id} type={show ? "text" : "password"} placeholder=" " aria-invalid={invalid || undefined} {...rest} />
      <label htmlFor={id}>{label}</label>
      {ok && <span className="yg-f-ok in-btn" role="img" aria-label="OK"><Icon name="check-circle" fill /></span>}
      <button type="button" className="yg-eye" onClick={() => setShow(!show)} aria-label={show ? hideLabel : showLabel} aria-pressed={show}>
        <Icon name={show ? "eye-slash" : "eye"} />
      </button>
    </div>
  );
}

/** Шапка карточки: «назад» слева, знак или свой элемент справа. */
export function CardTop({ onBack, backLabel = "Back", right }: { onBack?: () => void; backLabel?: string; right?: React.ReactNode }) {
  return (
    <div className="yg-ec-top">
      {onBack ? <button type="button" className="yg-eback" onClick={onBack} aria-label={backLabel}><Icon name="caret-left" /></button> : <span />}
      {right ?? <span className="yg-elogo"><YgMark size={34} /><span>YeahGrind</span></span>}
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return <div className="yg-eerr" role="alert"><Icon name="warning-circle" fill />{children}</div>;
}

export function Spinner() {
  return <span className="yg-spin" aria-hidden="true" />;
}

/** Квадратики Microsoft (без цветов бренда — в тон кнопке). */
export function MsMark() {
  return <span className="yg-ms" aria-hidden="true"><i /><i /><i /><i /></span>;
}

/** Надёжность пароля: 0 — пусто, 1–4 — от слабого до надёжного. */
export function passwordScore(p: string): number {
  if (!p) return 0;
  if (p.length < 8) return 1;
  return Math.min(4, 1 + (/[a-z]/.test(p) && /[A-Z]/.test(p) ? 1 : 0) + (/\d/.test(p) ? 1 : 0) + (/[^A-Za-z0-9]/.test(p) ? 1 : 0) + (p.length >= 12 ? 1 : 0));
}

const MC = ["#55555D", "#FF5A5F", "#FFB86B", "#7088FF", "#4ADE80"];
const ML = ["", "Weak", "Fair", "Good", "Strong"];

export function StrengthMeter({ value }: { value: string }) {
  const s = passwordScore(value);
  return (
    <div style={{ ["--mc" as string]: MC[s] }}>
      <div className="yg-meter" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= s ? "on" : ""} />)}</div>
      <div className="yg-meterl"><span>8+ characters</span><b aria-live="polite">{ML[s]}</b></div>
    </div>
  );
}
