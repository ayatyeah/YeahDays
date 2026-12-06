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
