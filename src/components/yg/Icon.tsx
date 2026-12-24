import Image from "next/image";
import { ICN } from "./icons";

/** Иконка Phosphor. fill=true берёт заливной вариант (для активного пункта). */
export function Icon({ name, fill = false, className, style }: { name: string; fill?: boolean; className?: string; style?: React.CSSProperties }) {
  const d = ICN[fill && ICN[name + "-f"] ? name + "-f" : name] ?? ICN[name + "-f"] ?? "";
  return <svg className={className} style={style} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;
}

export function YgMark({ size = 26, className }: { size?: number; className?: string }) {
  return <Image src="/logo-yg-original-blue-tight.png" alt="YeahGrind" width={size}
    height={Math.round(size * 712 / 955)} className={className} />;
}

/** Скруглённые линейные иконки для нижней панели (обводка с круглыми концами). */
export function SoftIcon({ name }: { name: "plan" | "feed" | "courses" | "spark" | "game" | "music" }) {
  if (name === "spark") return <svg className="soft spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z" transform="translate(0 2)" /><path d="M18.5 3.5v3M17 5h3" /></svg>;
  if (name === "courses") return <svg className="soft" viewBox="0 0 24 24" aria-hidden="true"><path className="fl" d="M12 3.2 20.5 8 12 12.8 3.5 8z" /><path d="M12 3.2 20.5 8 12 12.8 3.5 8z" /><path d="m3.5 12 8.5 4.8 8.5-4.8M3.5 16l8.5 4.8 8.5-4.8" /></svg>;
  if (name === "game") return <svg className="soft" viewBox="0 0 24 24" aria-hidden="true"><path className="fl" d="M7.6 6.5h8.8a4.6 4.6 0 0 1 4.5 3.8l.9 5a3 3 0 0 1-5.2 2.5L14.6 15.5H9.4l-2 2.3a3 3 0 0 1-5.2-2.5l.9-5a4.6 4.6 0 0 1 4.5-3.8z" /><path d="M7.6 6.5h8.8a4.6 4.6 0 0 1 4.5 3.8l.9 5a3 3 0 0 1-5.2 2.5L14.6 15.5H9.4l-2 2.3a3 3 0 0 1-5.2-2.5l.9-5a4.6 4.6 0 0 1 4.5-3.8z" /><path d="M8.2 9.2v3.2M6.6 10.8h3.2M14.4 10.8h.01M17 10.8h.01" /></svg>;
  if (name === "music") return <svg className="soft" viewBox="0 0 24 24" aria-hidden="true"><path className="fl" d="M9 8.6 19.5 6V3.4L9 6z" /><circle className="fl" cx="6.2" cy="17.6" r="2.8" /><circle className="fl" cx="16.7" cy="15.4" r="2.8" /><path d="M9 17.6V6l10.5-2.6v12" /><path d="M9 9.6 19.5 7" /><circle cx="6.2" cy="17.6" r="2.8" /><circle cx="16.7" cy="15.4" r="2.8" /></svg>;
  return name === "plan"
    ? <svg className="soft" viewBox="0 0 24 24" aria-hidden="true"><rect className="fl" x="3.5" y="5" width="17" height="15.5" rx="4" /><rect x="3.5" y="5" width="17" height="15.5" rx="4" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
    : <svg className="soft" viewBox="0 0 24 24" aria-hidden="true"><path className="fl" d="M3.5 11h17v7a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z" /><path d="M3.5 11h17v7a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z" /><path d="M20 6.2 3.6 10.8l-.7-2.3a2.4 2.4 0 0 1 1.6-3l11.6-3.3a2.4 2.4 0 0 1 3 1.6z" /><path d="m7 4.6 3 3.6M12.6 3l3 3.7" /></svg>;
}

/**
 * Логотип ИИ-помощника — SVG из пакета YG_Soft_Blue_SVG (логотип без фона).
 * Цвета — переменные --lg-* в yg.css; по нажатию знак наклоняется и подмигивает.
 */
export function AiLogo({ wink }: { wink: number }) {
  return <svg className={"ym-ai-svg" + (wink ? " wink" : "")} key={wink || 0} viewBox="0 0 256 256" aria-hidden="true">
    <defs>
      <linearGradient id="ygLgBlue" x2="1" y2="1"><stop stopColor="var(--lg-b1)" /><stop offset=".55" stopColor="var(--lg-b2)" /><stop offset="1" stopColor="var(--lg-b3)" /></linearGradient>
      <linearGradient id="ygLgOrbit"><stop stopColor="var(--lg-o1)" /><stop offset="1" stopColor="var(--lg-o2)" /></linearGradient>
    </defs>
    <g className="ym-ai-mark">
      <path d="M77 119 C39 145 37 169 65 171 C104 176 191 127 202 94 C207 79 189 77 174 82" fill="none" stroke="url(#ygLgOrbit)" strokeWidth="5" strokeLinecap="round" />
      <path d="M66 86 Q60 78 70 78 H84 Q91 78 96 85 L115 111 L139 83 Q143 78 150 78 H164 Q174 78 168 87 L106 165 Q102 170 95 170 H80 Q70 170 76 162 L101 130 Z" fill="url(#ygLgBlue)" />
      <path d="M192 119 Q194 124 187 124 H155 Q140 124 140 140 Q140 155 156 155 H169 Q176 155 176 149 H160 Q155 149 155 144 V137 Q155 132 161 132 H190 Q197 132 197 139 V148 Q197 173 169 176 L155 185 Q149 189 150 181 L151 176 Q121 172 121 141 Q121 108 155 105 Q180 103 192 119Z" fill="url(#ygLgBlue)" />
      <rect x="140" y="130" width="48" height="24" rx="12" fill="var(--lg-visor)" />
      <rect x="151" y="136" width="6" height="12" rx="3" fill="var(--lg-eye)" />
      <rect className="ym-ai-eye" x="170" y="136" width="6" height="12" rx="3" fill="var(--lg-eye)" />
      <path className="ym-ai-wink" d="M168 143 Q173 137 178 143" fill="none" stroke="var(--lg-eye)" strokeWidth="3" strokeLinecap="round" />
      <path className="ym-ai-spark" d="M199 63 Q202 74 213 77 Q202 80 199 91 Q196 80 185 77 Q196 74 199 63Z" fill="var(--lg-spark)" />
    </g>
  </svg>;
}
