import { ICN } from "./icons";

/** Иконка Phosphor. fill=true берёт заливной вариант (для активного пункта). */
export function Icon({ name, fill = false, className, style }: { name: string; fill?: boolean; className?: string; style?: React.CSSProperties }) {
  const d = ICN[fill && ICN[name + "-f"] ? name + "-f" : name] ?? ICN[name + "-f"] ?? "";
  return <svg className={className} style={style} viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d={d} /></svg>;
}

/** Знак YG (public/logo-yg.svg): синяя Y, белая G. */
export function YgMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={Math.round((size * 462) / 990)} viewBox="40 60 990 462" role="img" aria-label="YeahGrind">
      <path fill="#6A7EF6" d="M40 60H215L382.5 227.5L550 60H707L437 330V522H310V330Z" />
      <path fill="#E9E9E9" d="M752 60H1030L925 165H795L590 370V417H808L890 335H743L833 245H1000V382L860 522H485V327Z" />
    </svg>
  );
}
