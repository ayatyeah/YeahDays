"use client";

import { useEffect, useState } from "react";

interface Count {
  name: string;
  count: number;
}

/** Столбики по дням: самый высокий — максимум периода, пустой день — тонкая серая черта. */
function DayBars({ values, label, days }: { values: number[]; label: string; days: string[] }) {
  const peak = Math.max(1, ...values);
  return (
    <div className="rounded-2xl surface px-3 py-3">
      <div role="img" aria-label={label} className="flex h-24 items-end gap-0.5">
        {values.map((value, i) => (
          <div
            key={days[i]}
            title={`${days[i]}: ${value}`}
            className={value ? "flex-1 rounded-sm bg-[var(--color-fg)]" : "flex-1 rounded-sm bg-[var(--color-surface-2)]"}
            style={{ height: `${Math.max(4, (value / peak) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-[var(--color-muted)]">
        <span>{days[0]}</span>
        <span>максимум за день: {values.some(Boolean) ? peak : 0}</span>
        <span>сегодня</span>
      </div>
    </div>
  );
}

interface Analytics {
  generatedAt: string;
  users: {
    total: number;
    banned: number;
    new7: number;
    new30: number;
    registrations: { day: string; count: number }[];
  };
  active: { day: number; week: number; month: number };
  signIn: Count[];
  features: Count[];
  visits: {
    daily: { day: string; visitors: number; signedIn: number; views: number }[];
    today: { visitors: number; signedIn: number; views: number };
    week: { visitors: number; views: number };
    month: { visitors: number; views: number };
    sections: { path: string; name: string; views: number }[];
  };
}

const PROVIDERS: Record<string, string> = {
  google: "Google",
  "microsoft-entra-id": "Microsoft AITU",
};

function Tile({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl surface px-3 py-2.5">
      <p className="text-[12px] text-[var(--color-muted)]">{label}</p>
      <p className="mt-0.5 text-[22px] font-bold leading-tight">{value}</p>
      {hint && <p className="text-[12px] text-[var(--color-muted)]">{hint}</p>}
    </div>
  );
}

/** Строки «название — число» с полоской доли от `total`. */
function Bars({ rows, total }: { rows: Count[]; total: number }) {
  return (
    <div className="space-y-2 rounded-2xl surface px-3 py-3">
      {rows.map((r) => (
        <div key={r.name}>
          <div className="flex justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate">{r.name}</span>
            <span className="shrink-0 text-[var(--color-muted)]">
              {r.count}
              {total > 0 && ` · ${Math.round((r.count / total) * 100)}%`}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
            <div
              className="h-full rounded-full bg-[var(--color-fg)]"
              style={{ width: `${total > 0 ? Math.min(100, (r.count / total) * 100) : 0}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 mt-5 text-[13px] font-semibold uppercase tracking-wide text-[var(--color-muted)]">
      {children}
    </h2>
  );
}

/**
 * Вкладка «Аналитика» владельческой консоли.
 *
 * Здесь только сводные числа — кто именно что делал, отсюда не видно, и так
 * задумано (см. lib/ownerAnalytics.ts). Графики нарисованы блоками, без
 * библиотеки: один столбчатый ряд не стоит лишних килобайт в бандле.
 */
export default function OwnerAnalytics() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/owner/analytics", { cache: "no-store" })
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Не удалось загрузить аналитику");
        setData(json as Analytics);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="text-[15px] text-[var(--color-strength)]">{error}</p>;
  if (!data) return <p className="text-[15px] text-[var(--color-muted)]">Загрузка…</p>;

  const { users, active, visits } = data;
  const peak = Math.max(1, ...users.registrations.map((d) => d.count));
  const guestsToday = visits.today.visitors - visits.today.signedIn;

  return (
    <div>
      <Heading>Посещения</Heading>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <Tile label="Посетителей сегодня" value={visits.today.visitors} hint={`вошедших: ${visits.today.signedIn} · гостей: ${guestsToday}`} />
        <Tile label="Просмотров сегодня" value={visits.today.views} />
        <Tile label="За 7 дней" value={visits.week.visitors} hint={`просмотров: ${visits.week.views}`} />
        <Tile label="За 30 дней" value={visits.month.visitors} hint={`просмотров: ${visits.month.views}`} />
      </div>
      <div className="mt-1.5">
        <DayBars values={visits.daily.map((d) => d.visitors)} days={visits.daily.map((d) => d.day)} label="Посетители по дням за 30 дней" />
      </div>
      <p className="mt-2 text-[12px] leading-snug text-[var(--color-muted)]">
        Посетитель — устройство за день, без cookie и без хранения IP. Сумма за неделю и месяц складывает дни: человек, заходивший три дня, посчитан трижды. Счёт идёт с момента выкатки.
      </p>
      {visits.sections.length > 0 && (
        <div className="mt-1.5">
          <Bars rows={visits.sections.slice(0, 12).map((x) => ({ name: x.name, count: x.views }))} total={visits.month.views} />
        </div>
      )}

      <Heading>Аккаунты</Heading>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <Tile label="Аккаунтов" value={users.total} hint={users.banned ? `заблокировано: ${users.banned}` : undefined} />
        <Tile label="Новых за 7 дней" value={users.new7} hint={`за 30 дней: ${users.new30}`} />
        <Tile label="Активны за сутки" value={active.day} hint={`за 7 дней: ${active.week}`} />
        <Tile label="Активны за 30 дней" value={active.month} hint={users.total ? `${Math.round((active.month / users.total) * 100)}% аккаунтов` : undefined} />
      </div>
      <p className="mt-2 text-[12px] leading-snug text-[var(--color-muted)]">
        Активный — аккаунт, который за это время менял свой план (была синхронизация).
      </p>

      <Heading>Регистрации за 30 дней</Heading>
      <div className="rounded-2xl surface px-3 py-3">
        <div role="img" aria-label="Регистрации по дням за 30 дней" className="flex h-24 items-end gap-0.5">
          {users.registrations.map((d) => (
            <div
              key={d.day}
              title={`${d.day}: ${d.count}`}
              className={d.count ? "flex-1 rounded-sm bg-[var(--color-fg)]" : "flex-1 rounded-sm bg-[var(--color-surface-2)]"}
              style={{ height: `${Math.max(4, (d.count / peak) * 100)}%` }}
            />
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[12px] text-[var(--color-muted)]">
          <span>{users.registrations[0]?.day}</span>
          <span>максимум за день: {peak === 1 && users.new30 === 0 ? 0 : peak}</span>
          <span>сегодня</span>
        </div>
      </div>

      <Heading>Чем пользуются</Heading>
      <Bars rows={data.features} total={users.total} />

      <Heading>Как входят</Heading>
      <Bars rows={data.signIn.map((s) => ({ ...s, name: PROVIDERS[s.name] ?? s.name }))} total={users.total} />

      <p className="mt-4 text-[12px] text-[var(--color-muted)]">
        Собрано {new Date(data.generatedAt).toLocaleString("ru-RU")} · только сводные числа, без личных данных.
      </p>
    </div>
  );
}
