import { chapter } from "./types";

/** Финал: своих вопросов нет, страж и босс берут их из всех глав, сначала слабые места. */
export default chapter({
  n: 12, lecture: 0, title: "PRODUCTION", topic: "Всё из двух лекций сразу", src: "Обе лекции",
  color: "#FF5A5F", theme: "prod", plan: "S^F^P^Q>P>F>QvPvF>B", vaults: [[4, "^"], [7, "<"]],
  foes: ["splitter", "ghost", "turret", "wasp", "cube"],
  intro: [
    { who: "mentor", text: "Прод. Сюда попадает всё, что не поймали раньше." },
    { who: "hero", text: "Mistake, fault, error…" },
    { who: "mentor", text: "…и он. Failure. Тот самый, которого видит пользователь. Свитков здесь нет: всё, что нужно, уже у тебя в голове." },
  ],
  cards: [
    { title: "Финальный экзамен", src: "обе лекции", key: "Факты, рекомендация, go или no-go.", body: "Страж и босс спрашивают из всех одиннадцати глав, начиная с того, где ты ошибался." },
  ],
  questions: [],
  puzzles: [
    { kind: "order", card: 0, title: "Весь цикл", ask: "STLC, по порядку, без подсказок", items: ["Requirement analysis", "Test planning", "Test case development", "Environment setup", "Test execution", "Test cycle closure"], why: "Шесть фаз. Выполнение тестов — лишь пятая." },
    { kind: "sort", card: 0, title: "Документы по местам", ask: "Какой документ на какой вопрос отвечает", bins: [
      { name: "SRS", items: ["Что должен делать продукт"] },
      { name: "RTM", items: ["Какое требование без теста"] },
      { name: "Test plan", items: ["Что, как, кто, когда"] },
      { name: "Summary report", items: ["Go или no-go"] },
    ], why: "SRS — требования, RTM — покрытие, test plan — организация, summary report — решение." },
    { kind: "set", card: 0, title: "Последняя проверка", ask: "Зажги верные утверждения и дёрни рычаг", right: ["QC проверяет продукт", "V(G) = decisions + 1", "Priority ставит бизнес", "Blocked ещё не проверен"], wrong: ["Тесты доказывают отсутствие багов", "Pass rate = passed / planned", "Sanity широкий и мелкий"], why: "Тесты показывают наличие багов. Pass rate делят на executed. Широкий и мелкий — smoke, а sanity узкий и глубокий." },
  ],
  boss: { key: "failure", name: "FAILURE", title: "То, что видит пользователь", attacks: ["spiral", "laser", "rain", "charge", "checker", "ring", "homing", "wall"], shields: 12,
    intro: [
      { who: "boss", text: "Ты бил последствия. Я — итог. Каждый пропущенный тест, каждое «и так сойдёт»." },
      { who: "hero", text: "Observed behaviour deviates from specified. Я знаю, что ты такое." },
      { who: "boss", text: "ТОГДА ДОКАЖИ, ЧТО МЕНЯ НЕТ." },
      { who: "hero", text: "Доказать, что тебя нет, нельзя. А найти тебя — можно." },
    ],
    outro: [
      { who: "boss", text: "…found… before… release…" },
      { who: "mentor-cheer", text: "Прод поднялся. Пиши отчёт, тестировщик. Go или no-go — решать теперь есть на чём." },
    ] },
  trials: [
    { kind: "order", ask: "Цепочка беды, от человека до пользователя", items: ["Mistake", "Fault", "Error", "Failure"] },
    { kind: "order", ask: "Шесть фаз STLC одним словом каждая", items: ["Понять", "Спланировать", "Спроектировать", "Подготовить", "Выполнить", "Извлечь урок"] },
    { kind: "set", ask: "Последний удар: возьми только правду", right: ["QC проверяет продукт", "Risk = likelihood × impact", "DRE = до / (до + после)"], wrong: ["QA проверяет продукт", "Pass rate = passed / planned", "Smoke узкий и глубокий"] },
  ],
  artifact: { name: "Сертификат SQAT", desc: "Факты есть, рекомендация есть. Релиз твой.", effect: "none" },
});
