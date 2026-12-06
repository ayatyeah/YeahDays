"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon as YgIcon } from "@/components/yg/Icon";

function PI({ name, size = 22 }: { name: string; size?: number }) {
  return <YgIcon name={name} style={{ width: size, height: size, flex: "none" }} />;
}

const pages = [
  {
    label: "Читай",
    title: "Место для новой идеи.",
    text: "Начни с ясного объяснения. Сложной части дай больше времени.",
    left: "Понять",
    leftText: "Читай в своём темпе.",
    right: "Своими словами",
    rightText: "Перескажи фразу. Задай вопрос.",
  },
  {
    label: "Практикуй",
    title: "Преврати понимание в практику.",
    text: "Попробуй вопрос, проверь объяснение и вернись к сложному.",
    left: "Испытай себя",
    leftText: "Проверь понимание на вопросе.",
    right: "Разбери ошибку",
    rightText: "По обратной связи найди следующий шаг.",
  },
  {
    label: "Вспоминай",
    title: "Сохрани, что стало яснее.",
    text: "Короткий итог поможет вернуться к идее, не начиная сначала.",
    left: "Оглянись",
    leftText: "Что ты понял сегодня?",
    right: "Вперёд",
    rightText: "Что попробуешь дальше?",
  },
];

export default function PrimeNotebook({ layered = false, compact = false }: { layered?: boolean; compact?: boolean }) {
  const [active, setActive] = useState(0);
  const page = pages[active];
  return (
    <div className={`p-notebook-scene${layered ? " is-layered" : ""}${compact ? " is-compact" : ""}`}>
      {layered && (
        <div className="p-book-covers" aria-hidden="true">
          <div className="p-cover p-cover-plan">
            <PI name="list-checks" size={25} />
            <span>Твой план</span>
            <i />
          </div>
          <div className="p-cover p-cover-practice">
            <PI name="check" size={25} />
            <span>Практика</span>
            <i />
          </div>
        </div>
      )}
      <div className="p-notebook">
        <div className="p-notebook-paper">
          <div className="p-book-header">
            <span>
              <PI name="book-open-text" size={26} />
              {compact ? "Твой конспект" : "Твой блокнот"}
            </span>
            <div className="p-book-tabs" role="group" aria-label="Предпросмотр обучения">
              {pages.map((item, i) => (
                <button type="button" key={item.label} aria-pressed={active === i} onClick={() => setActive(i)}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="p-book-page" key={active}>
            <h2>{page.title}</h2>
            <p>{page.text}</p>
            <div className="p-book-spread">
              <div>
                <PI name={active === 1 ? "check" : "book-open-text"} size={23} />
                <h3>{page.left}</h3>
                <p>{page.leftText}</p>
              </div>
              <div>
                <PI name={active === 2 ? "arrow-right" : "star-four"} size={23} />
                <h3>{page.right}</h3>
                <p>{page.rightText}</p>
              </div>
            </div>
          </div>
          {!compact && (
            <Link className="f-button" href="/register">
              Начать учиться
              <PI name="arrow-right" size={18} />
            </Link>
          )}
        </div>
        <span className="p-bookmark" aria-hidden="true" />
      </div>
    </div>
  );
}
