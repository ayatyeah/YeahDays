/**
 * Словарь двух лекций. Из него собираются бой (определение сверху, термины над врагами),
 * первая фаза боссов, проверка после свитка и разминка перед главой.
 *
 * Определение не должно содержать сам термин: иначе ответ виден в вопросе (это проверяет тест).
 */
export interface Term {
  id: string; ch: number;
  /** id карточки, где термин объяснён */
  card: string;
  en: string; def: string;
  /** что ещё принимаем при вводе с клавиатуры */
  alt: string[];
}
/** [номер карточки в главе, термин, определение, другие написания] */
type Row = [card: number, en: string, def: string, ...alt: string[]];

const ROWS: Record<number, Row[]> = {
  1: [
    [1, "Exhaustive testing", "Проверить все возможные входы и пути. Для нетривиального модуля невозможно"],
    [1, "Halting problem", "Теоретический предел: нельзя для любой программы решить, остановится ли она"],
    [2, "Mistake", "Неверное действие человека: опечатка или ложное допущение", "human mistake"],
    [2, "Fault", "Причина беды, которая лежит в коде или документах", "bug"],
    [2, "Error", "Неверное внутреннее состояние программы. Снаружи его ещё не видно", "erroneous state"],
    [2, "Failure", "Наблюдаемое поведение отклонилось от спецификации"],
    [2, "Reliability", "Насколько наблюдаемое поведение соответствует спецификации"],
    [3, "Interface fault", "Клиент ждёт одно, сервер отдаёт другое", "interface faults"],
    [3, "Algorithmic fault", "Нет инициализации, ветвление не там, забыта проверка на null", "algorithmic faults"],
    [3, "Mechanical fault", "Документация не совпадает с реальными условиями работы", "mechanical faults"],
    [4, "Fault avoidance", "Не дать дефекту появиться: ревью, верификация, управление конфигурациями", "avoidance"],
    [4, "Fault detection", "Найти дефект, который проскочил: тестирование и отладка", "detection"],
    [4, "Fault tolerance", "Работать несмотря на дефект: атомарные транзакции, избыточность", "tolerance"],
    [5, "Quality assurance", "Занимается процессом и предупреждает дефекты: стандарты, аудиты", "qa"],
    [5, "Quality control", "Занимается готовым продуктом и обнаруживает дефекты", "qc"],
  ],
  2: [
    [0, "SQA", "Постоянный процесс: следит, чтобы продукт отвечал принятым спецификациям качества на всём SDLC", "software quality assurance"],
    [1, "SQAP", "План: какими процедурами, техниками и инструментами обеспечим качество", "software quality assurance plan"],
    [1, "SRS", "Документ о том, что должен делать продукт", "software requirements specification"],
    [1, "IEEE 730", "Стандарт с типовыми разделами плана качества", "730"],
    [2, "FAST", "Техника сбора требований, стоит рядом с интервью"],
    [2, "Function points", "Способ оценить размер системы по её возможностям, рядом с WBS и SLOC", "function point"],
    [2, "Formal technical review", "Встреча с техническими людьми по дизайну и прототипу, чтобы найти ошибки рано", "ftr", "formal technical reviews"],
    [2, "Multi-testing", "Стратегия: никогда не полагаться на один вид тестов", "multi testing strategy"],
    [3, "SQA audit", "Сравнить реальный процесс с описанным и найти несоответствия", "audit", "sqa audits"],
    [4, "ISO 9000", "Семейство международных стандартов с семью принципами, первый из них — клиент"],
    [5, "CMMI", "Модель зрелости процессов всей организации, пять уровней", "capability maturity model integration"],
    [5, "Initial", "Первый уровень зрелости: непредсказуемо, реактивно, плохо управляется"],
    [5, "Managed", "Второй уровень зрелости: процессы планируют внутри проекта"],
    [5, "Defined", "Третий уровень зрелости: один стандарт на всю организацию, проактивно"],
    [5, "Quantitatively managed", "Четвёртый уровень CMMI: процессы держат под контролем данными"],
    [5, "Optimizing", "Пятый уровень CMMI: процессы постоянно улучшают", "optimising"],
    [6, "TMMi", "Модель зрелости только для тестирования, четвёртый уровень в ней — Measured"],
  ],
  3: [
    [0, "V-model", "Каждому этапу разработки слева отвечает свой уровень тестов справа", "v model"],
    [1, "Unit test", "Проверяет один класс или функцию, пишут разработчики", "unit testing", "unit"],
    [1, "Integration test", "Проверяет группы подсистем и интерфейсы между ними", "integration testing", "integration"],
    [1, "System test", "Проверяет всё целиком против функциональных и глобальных требований", "system testing", "system"],
    [1, "Acceptance test", "Проводит клиент: готово ли к работе", "acceptance testing", "acceptance"],
    [1, "Alpha test", "Приёмка на площадке разработчика", "alpha", "alpha testing"],
    [1, "Beta test", "Приёмка на площадке клиента, реальными пользователями", "beta", "beta testing"],
    [2, "Installation test", "Проверка в реальном окружении пользователя, результат — usable system", "installation", "installation testing"],
    [3, "Static analysis", "Ищем дефекты, не запуская код"],
    [3, "Dynamic analysis", "Ищем дефекты, запуская код"],
    [3, "Walk-through", "Неформальный показ кода коллегам", "walkthrough", "walk through"],
    [3, "Code inspection", "Формальный показ кода по правилам", "inspection"],
    [4, "Functional testing", "Проверяет, ЧТО делает продукт. Идёт первым", "functional"],
    [5, "Non-functional testing", "Проверяет, НАСКОЛЬКО ХОРОШО работает: скорость, нагрузка, безопасность", "nonfunctional", "non functional"],
    [5, "Operational", "Группа McCall: как продукт работает"],
    [5, "Revision", "Группа McCall: как легко продукт менять"],
    [5, "Transition", "Группа McCall: как легко продукт переносить"],
    [6, "Independent tester", "Изучает систему с нуля, пытается сломать, его ведёт качество, а не срок"],
  ],
  4: [
    [0, "Black-box", "Кода не видим: тесты от требований, смотрим вход и выход", "black box testing", "black box"],
    [0, "White-box", "Код видим: тесты от внутренней структуры, смотрим на покрытие", "white box testing", "white box"],
    [0, "Grey-box", "Сидит посередине: структуру знаем частично", "gray box", "grey box"],
    [0, "Decision table", "Техника от требований: сочетания условий и результат для каждого", "decision tables"],
    [1, "Equivalence class", "Группа входов, с которыми программа обходится одинаково: хватит одного значения", "equivalence partitioning", "equivalence classes"],
    [2, "Boundary values", "Брать значения на самом краю диапазона и рядом с ним", "boundary value", "boundary value analysis"],
    [3, "Statement testing", "Каждая строка выполнена хотя бы раз", "statement", "statement coverage"],
    [3, "Branch testing", "Каждое условие проверено и на true, и на false", "branch", "branch coverage"],
    [3, "Path testing", "Пройдены все независимые маршруты через программу", "path", "path coverage"],
    [3, "Loop testing", "Повторение пропущено, выполнено раз, много раз и на пределе", "loop"],
    [4, "Nested loops", "Начинай с самого внутреннего, внешние держи на минимуме", "nested", "nested loop"],
    [4, "Concatenated loops", "Идут друг за другом. Если независимы, проверяй каждый как простой", "concatenated", "concatenated loop"],
    [5, "Flow graph", "Операторы и решения — узлы, переходы — рёбра"],
    [5, "Cyclomatic complexity", "E − N + 2: минимум тестов, чтобы пройти все независимые пути", "v(g)"],
  ],
  5: [
    [0, "Software build", "Процесс превращения исходников в исполняемую программу и сам результат", "build"],
    [1, "Smoke testing", "Широко и мелко: стабильна ли новая сборка, чтобы её вообще тестировать", "smoke", "smoke test", "build verification test"],
    [2, "Sanity testing", "Узко и глубоко: разумно ли работает небольшое изменение", "sanity", "sanity test"],
    [3, "Stability", "Что проверяет smoke", "стабильность"],
    [3, "Rationality", "Что проверяет sanity", "рациональность", "разумность"],
    [4, "Regression testing", "Повторить тесты, которые раньше проходили: не сломали ли старое", "regression", "regression test"],
    [4, "Retest all", "Прогнать весь набор заново: надёжнее и дороже всего"],
    [4, "Test selection", "Взять из набора только часть, которую затронуло изменение", "selection"],
    [4, "Prioritisation", "Расставить тесты по важности для бизнеса и риску", "prioritization", "test prioritisation"],
    [5, "Re-testing", "Прогнать только упавшие тесты: этот дефект действительно исправлен", "retesting", "retest"],
  ],
  6: [
    [0, "Defect", "Отклонение от требований: actual result разошёлся с expected", "bug"],
    [1, "Rejected", "Статус: посмотрели и решили, что это не дефект"],
    [1, "Duplicate", "Статус: такой же уже описан"],
    [1, "Deferred", "Статус: дефект настоящий, но не для этого релиза"],
    [1, "Reopened", "Статус: фикс не помог или закрытый баг вернулся"],
    [1, "Closed", "Статус: исправлено, и повторная проверка прошла"],
    [2, "Expected result", "Поле баг-репорта: что должно было произойти", "expected"],
    [2, "Actual result", "Поле баг-репорта: что произошло на самом деле", "actual"],
    [3, "Severity", "Насколько сильно дефект вредит продукту, ставит QA"],
    [3, "Priority", "Насколько срочно чинить, решает бизнес"],
    [4, "Test plan", "Кто, зачем, когда и что проверяет. Пишут вместе с требованиями, до реализации"],
  ],
  7: [
    [0, "STLC", "Шесть фаз тестирования, выполнение тестов — лишь одна из них", "software testing life cycle"],
    [0, "Verification", "Правильно ли мы делаем продукт? Сверяем со спецификацией"],
    [0, "Validation", "Тот ли продукт мы делаем? Нужен ли он пользователю"],
    [1, "Shift-left", "Начинать тестирование, как только появились требования", "shift left"],
    [2, "Requirement analysis", "Первая фаза STLC, на выходе RTM", "requirements analysis"],
    [2, "Test planning", "Вторая фаза STLC, на выходе план и оценка трудозатрат"],
    [2, "Test case development", "Третья фаза STLC, на выходе кейсы, скрипты и данные"],
    [2, "Environment setup", "Четвёртая фаза STLC, проверяется smoke-тестом"],
    [2, "Test execution", "Пятая фаза STLC, на выходе результаты и отчёты о дефектах"],
    [2, "Test cycle closure", "Шестая фаза STLC, на выходе метрики и выводы", "test closure"],
    [3, "Entry criteria", "Что должно быть готово, прежде чем начать фазу"],
    [3, "Exit criteria", "Что должно быть верно, чтобы закончить фазу"],
    [4, "Baselined", "Утверждённый: такими должны быть план и кейсы до начала выполнения", "baseline"],
    [5, "Definition of Done", "Критерии выхода для одной истории в Agile", "dod"],
  ],
  8: [
    [0, "Automation feasibility", "Отчёт первой фазы: стоит ли и можно ли отдать тесты роботу", "automation feasibility report", "feasibility report"],
    [1, "Testable requirement", "В нём есть число и условие, поэтому двое вынесут один вердикт", "testable"],
    [2, "RTM", "Таблица, которая связывает каждое требование с его тест-кейсами", "requirement traceability matrix", "requirements traceability matrix"],
    [2, "Forward traceability", "От требования к тестам: всё ли проверено", "forward"],
    [2, "Backward traceability", "От теста к требованию: есть ли у теста смысл", "backward"],
    [2, "Bidirectional", "Обе стороны сразу: полное покрытие и ни одного лишнего теста", "bidirectional traceability"],
    [2, "Impact analysis", "Понять, какие тесты затронет изменение требования"],
    [3, "Requirement coverage", "Требования с тестами, делённые на все требования", "requirements coverage"],
    [3, "Coverage gap", "Требование, для которого не написали ни одного теста", "gap", "forward gap"],
  ],
  9: [
    [1, "Scope", "Раздел плана: что проверяем, а что осознанно нет"],
    [1, "Approach", "Раздел плана: уровни, виды, техники и доля автоматизации"],
    [1, "ISO/IEC/IEEE 29119-3", "Нынешний стандарт на план тестирования вместо IEEE 829", "29119", "29119-3", "iso 29119"],
    [2, "Risk-based testing", "Проверять первым и глубже то, где вероятность × ущерб больше", "risk based"],
    [2, "Likelihood", "Насколько вероятен дефект: новый код, новая технология, много изменений"],
    [2, "Impact", "Насколько плохо, если дефект случится: деньги, закон, безопасность"],
    [3, "Three-point estimate", "E = (O + 4M + P) / 6", "pert", "three point", "three-point estimation"],
    [3, "Wideband Delphi", "Эксперты оценивают независимо, обсуждают расхождения и повторяют", "delphi", "expert judgement"],
    [3, "WBS", "Разбить работу на мелкие задачи и оценить каждую", "work breakdown structure"],
    [3, "Historical data", "Оценка по пропорциям прошлых проектов"],
    [5, "Preconditions", "Поле тест-кейса: состояние системы до первого шага", "precondition"],
    [5, "Test data", "Поле тест-кейса: конкретные значения для ввода"],
    [6, "Staging", "Окружение, которое копирует продакшен"],
    [6, "Production", "Окружение, где работают реальные пользователи", "prod"],
  ],
  10: [
    [1, "Failed", "Статус: actual не равен expected, привязан дефект"],
    [1, "Blocked", "Статус: запустить нельзя, сломано что-то другое"],
    [1, "Not run", "Статус: запланирован, но до него ещё не дошли"],
    [1, "Skipped", "Статус: исключён из цикла, причина записана", "n/a"],
    [2, "Lessons learned", "Шаг закрытия цикла, который пропускают чаще всего"],
    [2, "Test closure report", "Документ шестой фазы, его готовят для заказчика", "closure report"],
    [3, "Execution progress", "Выполненные тесты, делённые на запланированные", "progress"],
    [3, "Pass rate", "Прошедшие тесты, делённые на выполненные"],
    [3, "Defect density", "Количество дефектов на тысячу строк кода", "density"],
    [3, "DRE", "Найдено до релиза, делённое на всё найденное до и после", "defect removal efficiency"],
    [4, "Go / no-go", "Рекомендация в итоговом отчёте: выпускать или нет", "go no go", "go"],
    [4, "Test summary report", "Факты для бизнеса: охват, результаты, дефекты, риски и рекомендация", "summary report"],
  ],
  11: [
    [0, "Exploratory testing", "Человек учится и ищет на ходу, без сценария. Роботу не отдать", "exploratory"],
    [1, "Test pyramid", "Много unit, меньше integration, мало E2E: примерно 70 / 20 / 10", "pyramid"],
    [2, "End-to-end test", "Путь пользователя целиком: самая высокая уверенность, но медленно", "e2e", "end to end"],
    [2, "Mock", "Подделка внешнего сервиса на время теста", "stub"],
    [2, "Flaky test", "То проходит, то падает, хотя бага нет", "flaky"],
    [3, "Ice-cream cone", "Антипаттерн: гора ручных и UI-тестов, почти нет unit", "ice cream cone"],
    [3, "Push checks down", "Лечение антипаттерна: проверять логику ниже UI", "push down"],
    [4, "Q1", "Квадрант: technology-facing, помогает команде. Unit, component, API", "quadrant 1"],
    [4, "Q2", "Квадрант: business-facing, помогает команде. Story tests, прототипы", "quadrant 2"],
    [4, "Q3", "Квадрант: business-facing, критикует продукт. Exploratory, usability, UAT", "quadrant 3"],
    [4, "Q4", "Квадрант: technology-facing, критикует продукт. Нагрузка, безопасность", "quadrant 4"],
    [5, "Honeycomb", "Форма для микросервисов: больше всего integration-тестов", "соты"],
    [6, "Testing trophy", "Форма для фронтенда на JavaScript, в основании static analysis", "trophy"],
  ],
};

export const TERMS: Term[] = Object.entries(ROWS).flatMap(([ch, rows]) => rows.map(([card, en, def, ...alt], i) => ({ id: `t${ch}.${i + 1}`, ch: +ch, card: `${ch}.${card + 1}`, en, def, alt })));
const byId = new Map(TERMS.map((t) => [t.id, t]));
export const termById = (id: string) => byId.get(id);
export const termsOfCard = (card: string) => TERMS.filter((t) => t.card === card);
export const termsOfChapter = (n: number) => TERMS.filter((t) => t.ch === n);

/* ── лесенка запоминания ── */

/** l: 0 не видел, 1 прочитал, 2 узнаю, 3 вспоминаю, 4 закрепил. due — когда спросить снова (мс). */
export interface TermStat { l: number; due: number; w: number }
const MIN = 60_000;
/** Пауза после подъёма на ступень. Сутки не ждём: игра рассчитана на один день. */
export const PAUSE = [0, 0, 3 * MIN, 15 * MIN, 90 * MIN];
export const LEARNED = 4;

/**
 * Ступень растёт, только если пауза прошла: пять ответов подряд за минуту — это кратковременная память.
 * cap — потолок для проверок с подсказкой: выбором из вариантов на последнюю ступень не подняться.
 */
export function grade(old: TermStat | undefined, ok: boolean, now: number, cap = LEARNED): TermStat {
  const o = old ?? { l: 0, due: 0, w: 0 };
  if (!ok) return { l: Math.max(1, o.l - 1), due: now + MIN / 2, w: o.w + 1 };
  if (now < o.due) return o;
  const l = Math.min(LEARNED, Math.max(o.l, Math.min(cap, Math.max(1, o.l) + 1)));
  // упёрлись в потолок: пора остаётся порой, пусть спросит разминка
  return l === o.l && l < LEARNED ? o : { l, due: now + PAUSE[l], w: o.w };
}
export type TermStats = Record<string, TermStat>;
export const dueTerms = (t: TermStats, now: number) => TERMS.filter((x) => t[x.id] && t[x.id].l > 0 && t[x.id].due <= now).sort((a, b) => t[b.id].l - t[a.id].l || t[a.id].due - t[b.id].due).map((x) => x.id);
export const learnedTerms = (t: TermStats, from = LEARNED) => TERMS.filter((x) => (t[x.id]?.l ?? 0) >= from).length;

/** Слабые вперёд: сначала ошибки и низкие ступени, внутри ступени вперемешку. */
export function rankTerms(ids: string[], t: TermStats, now: number): string[] {
  const k = (id: string) => { const s = t[id]; return (!s ? 0.5 : s.l + (s.due > now ? 2 : 0) - Math.min(1, s.w * 0.3)) + Math.random() * 0.5; };
  return ids.map((id) => [id, k(id)] as const).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]/g, "");
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
/** Ввод с клавиатуры: регистр, дефисы и мелкие опечатки прощаем, короткие слова — нет. */
export function typedRight(t: Term, input: string): boolean {
  const v = norm(input); if (!v) return false;
  // опечатка не должна превращать один термин в другой: alpha/beta, forward/backward, Q1/Q2
  if (TERMS.some((x) => x.id !== t.id && norm(x.en) === v && !t.alt.some((a) => norm(a) === v))) return false;
  return [t.en, ...t.alt].some((x) => { const n = norm(x); return n === v || (n.length >= 6 && distance(n, v) <= (n.length >= 12 ? 2 : 1)); });
}
/** Подсказка для ввода: первая буква каждого слова. Q1 и короткие сокращения прячем целиком. */
export const mask = (en: string) => en.split(" ").map((w) => (w.length < 4 ? w.replace(/[a-z0-9]/gi, "·") : w[0] + w.slice(1).replace(/[a-z0-9]/gi, "·"))).join(" ");

/** Варианты ответа: соседи по главе, чтобы путать было с чем. */
export function termOptions(id: string, n = 4, rnd: () => number = Math.random): string[] {
  const t = byId.get(id)!, mix = (a: Term[]) => a.map((x) => [x, rnd()] as const).sort((p, q) => p[1] - q[1]).map((p) => p[0]);
  const near = mix(TERMS.filter((x) => x.card === t.card && x.id !== id)), ch = mix(TERMS.filter((x) => x.ch === t.ch && x.card !== t.card)), far = mix(TERMS.filter((x) => x.ch !== t.ch));
  return mix([t, ...[...near, ...ch, ...far].slice(0, n - 1)]).map((x) => x.id);
}
