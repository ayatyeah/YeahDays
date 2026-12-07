import type { Part, Question, Term } from "../../types";

export const PARTS: Part[] = [
  {
    title: { ru: "Build, Smoke Testing и Sanity Testing", en: "Build, Smoke Testing and Sanity Testing" },
    notes: {
      ru: `## Что такое build
Программу из одного файла достаточно скомпилировать и слинковать. В настоящем проекте сотни и тысячи файлов, поэтому их собирает специальный инструмент. Процесс называется **Software Build**, а его результат (конкретная собранная версия) тоже обычно зовут билдом: «build 31».
Тестировщик получает билд за билдом. Прежде чем тратить на очередной часы, нужно быстро понять, стоит ли он этого. Для этого есть две короткие проверки.
## Smoke Testing
**Smoke Testing** (дымовое тестирование) выполняют сразу после сборки: работают ли критически важные функции. Идёт до подробного функционального и регрессионного тестирования.
Цель: отклонить сломанный билд, чтобы QA не тратили на него время. Проверяют самое главное, а не всё подряд.
> Интернет-магазин: приложение запускается, интерфейс откликается, вход работает, товар кладётся в корзину, заказ оформляется.
Как запомнить название: включили прибор и смотрим, не пошёл ли дым. Если пошёл, дальше проверять нечего.
## Sanity Testing
**Sanity Testing** (проверка здравого смысла) выполняют, когда пришёл билд с небольшими изменениями: исправили ли баги, работает ли новая функция примерно как ожидалось и не появилось ли рядом новых проблем. Если проверка провалена, билд отклоняют.
Это не тщательная проверка новой функции, а ответ на вопрос «разумно ли то, что нам отдали».
> Научный калькулятор отвечает, что 2 + 2 = 5. Проверять после этого sin 30 + cos 50 бессмысленно.
## Когда какой
- Ранние билды (1, 2, 3…), продукт ещё нестабилен: **Smoke**.
- Поздние, уже довольно стабильные билды (30, 31, 32…) после нескольких кругов regression: **Sanity**.
- Прошёл проверку: дальше идут system и/или regression testing. Не прошёл: билд возвращают разработчикам.
## Вопрос на экзамене
- What is the purpose of smoke testing?
> To quickly verify that the critical functions of a new build work, and to reject a broken build before the QA team spends time on detailed testing.`,
      en: `## What a build is
A one-file program only needs to be compiled and linked. A real project has hundreds or thousands of files, so a dedicated tool assembles them. The process is called a **Software Build**, and the resulting version is usually called a build too: "build 31".
A tester receives build after build. Before spending hours on one, you need to know quickly whether it deserves them. Two short checks do that.
## Smoke Testing
**Smoke Testing** is run right after the build: do the critical functions work? It comes before detailed functional and regression testing.
The goal is to reject a broken build so that QA does not waste time on it. You check what matters most, not everything.
> Online shop: the app launches, the interface responds, login works, an item goes into the cart, an order can be placed.
How to remember the name: you switch a device on and watch for smoke. If there is smoke, there is nothing else to check.
## Sanity Testing
**Sanity Testing** is run on a build with minor changes: are the bugs fixed, does the new function work roughly as expected, and did new problems appear nearby? If it fails, the build is rejected.
It is not a thorough check of the new function. It answers "is what we were given reasonable?".
> A scientific calculator says 2 + 2 = 5. There is no point testing sin 30 + cos 50 after that.
## Which one when
- Early builds (1, 2, 3…), the product is still unstable: **Smoke**.
- Later, fairly stable builds (30, 31, 32…) after several rounds of regression: **Sanity**.
- Passed: system and/or regression testing follows. Failed: the build goes back to developers.
## Exam question
- What is the purpose of smoke testing?
> To quickly verify that the critical functions of a new build work, and to reject a broken build before the QA team spends time on detailed testing.`,
    },
    short: {
      ru: `- Smoke: после сборки проверяет критические функции, сломанный билд отклоняется.
- Sanity: после мелких правок проверяет исправления и новую функцию, неглубоко.`,
      en: `- Smoke: checks critical functions after a build and rejects a broken one.
- Sanity: after small changes, a shallow check of fixes and new functionality.`,
    },
  },
  {
    title: { ru: "Smoke vs Sanity: различия", en: "Smoke vs Sanity: the differences" },
    notes: {
      ru: `## Сравнение по пунктам
Формат каждой строки: сначала Smoke, потом Sanity.
- Что проверяет: критические функции системы / новую функциональность и исправления багов.
- Цель: **stability** (стабильность) / **rationality** (разумность). Обе решают, идти ли к более глубокому тестированию.
- Кто делает: разработчики или тестировщики / обычно тестировщики.
- Документация: обычно есть сценарии (documented, scripted) / обычно нет (unscripted).
- Частью чего считается: **acceptance testing** / **regression testing**.
- Охват: вся система из конца в конец / только конкретный компонент.
- Аналогия: общий медосмотр / приём у узкого специалиста.
## Как запомнить
**Smoke = широко и неглубоко. Sanity = узко и чуть глубже.**
«Из конца в конец» у smoke не значит «подробно»: он проходит по всем главным путям, но по одной простой проверке на каждый.
## Что их объединяет и что ещё знать
- Обе экономят время: быстро показывают, что приложение слишком дырявое для серьёзного тестирования.
- Smoke называют также **tester acceptance testing**, а smoke конкретного билда называют **Build Verification Test** (BVT).
- Хорошая практика в индустрии: **daily build and smoke test**, то есть собирать и проверять каждый день.
- Обе можно делать вручную или автоматически. Автотесты часто запускает тот же процесс, который собирает билд.
- Если нужны обе, сначала **smoke**, потом **sanity**.
- На практике их тест-кейсы нередко объединяют ради скорости, поэтому термины часто путают. На экзамене различай их.
## Вопрос на экзамене
- Name three differences between smoke and sanity testing.
> Smoke verifies stability, sanity verifies rationality. Smoke covers the whole system end to end, sanity only a particular component. Smoke is usually scripted and is a subset of acceptance testing, sanity is usually unscripted and is a subset of regression testing.`,
      en: `## Point by point
In each line Smoke comes first, then Sanity.
- What it checks: critical functions of the system / new functionality and bug fixes.
- Goal: **stability** / **rationality**. Both decide whether to go on to deeper testing.
- Who does it: developers or testers / usually testers.
- Documentation: usually documented or scripted / usually unscripted.
- Subset of: **acceptance testing** / **regression testing**.
- Coverage: the whole system end to end / only a particular component.
- Analogy: a general health check-up / a specialised check-up.
## How to remember
**Smoke = wide and shallow. Sanity = narrow and a bit deeper.**
"End to end" does not mean "in detail": smoke walks through all main paths with one simple check on each.
## What they share and what else to know
- Both save time by quickly showing that an application is too flawed for rigorous testing.
- Smoke is also called **tester acceptance testing**, and a smoke test of a particular build is a **Build Verification Test** (BVT).
- Good industry practice: **daily build and smoke test**.
- Both can be manual or automated. Automated tests are often started by the same process that creates the build.
- If you need both, run **smoke** first, then **sanity**.
- In practice their test cases are often combined for speed, so the terms get mixed up. Keep them apart in the exam.
## Exam question
- Name three differences between smoke and sanity testing.
> Smoke verifies stability, sanity verifies rationality. Smoke covers the whole system end to end, sanity only a particular component. Smoke is usually scripted and is a subset of acceptance testing, sanity is usually unscripted and is a subset of regression testing.`,
    },
    short: {
      ru: `- Smoke: стабильность, вся система, со сценариями, часть acceptance.
- Sanity: разумность, один компонент, без сценариев, часть regression.
- Сначала smoke, потом sanity.`,
      en: `- Smoke: stability, whole system, scripted, subset of acceptance.
- Sanity: rationality, one component, unscripted, subset of regression.
- Smoke first, then sanity.`,
    },
  },
  {
    title: { ru: "Regression Testing и Retesting", en: "Regression Testing and Retesting" },
    notes: {
      ru: `## Regression Testing
**Regression Testing** (регрессионное тестирование) проверяет, что недавнее изменение кода не сломало то, что уже работало. Берут все или часть ранее выполненных тест-кейсов и прогоняют заново.
> Добавили оплату через Apple Pay и заново проверяют оплату картой, корзину и чеки: не задело ли их.
## Три подхода
- **Retest All**: прогнать весь набор. Надёжно, но долго и дорого.
- **Regression Test Selection**: выбрать только часть, связанную с изменением и рисками.
- **Prioritization of Test Cases**: расставить тесты по важности и выполнять сначала главные.
## Какие тест-кейсы брать
Удобно запомнить четырьмя группами.
- Рискованное: кейсы, где часто находят дефекты; модули с частыми и недавними изменениями.
- Важное для пользователя: самые заметные функции; ядро продукта.
- Сложное: все integration test cases; все complex test cases; boundary value (граничные значения).
- Выборка по прошлым результатам: часть успешных и часть упавших кейсов.
## Retesting
**Retesting** (повторное тестирование) проверяет, что конкретный баг действительно исправлен. Тестировщик нашёл баг и отдал разработчику, тот исправил и вернул, тестировщик снова выполняет **упавший** тест-кейс на новом билде.
## Чем отличаются
Сначала Retesting, потом Regression.
- Вопрос: «исправлена ли исходная ошибка?» / «не появились ли побочные эффекты?»
- Какие кейсы: только failed / в основном ранее passed.
- Проверка дефекта (defect verification): входит / не входит.
- Основание: исправления дефектов / любое изменение в существующем проекте.
- Приоритет: выше, делается первым / ниже; при наличии людей можно вести параллельно.
- Тесты заранее: нельзя, пока не найден дефект / можно взять из спецификации, руководств пользователя и отчётов об исправленных проблемах.
- По слайду: retesting это planned testing, regression это generic testing.
## Где слайд неточен
- «Retesting нельзя автоматизировать»: это слишком категорично. Упавший автотест можно просто запустить снова. Верно другое: автоматизация особенно окупается в regression, потому что один и тот же набор гоняют много раз. Если на экзамене спрашивают по лекции, ожидают ответ «regression automates, retesting does not».
- В таблице есть фраза «те же данные и окружение с другими входами»: она противоречит сама себе. Retesting повторяет те же шаги с теми же данными в том же окружении, но на новом билде.
## Вопрос на экзамене
- What is the difference between retesting and regression testing?
> Retesting re-runs failed test cases to confirm that a specific defect is fixed. Regression testing re-runs previously passed test cases to make sure the change did not break existing functionality. Retesting has higher priority and is done first.`,
      en: `## Regression Testing
**Regression Testing** confirms that a recent code change has not broken what already worked. All or some previously executed test cases are run again.
> Apple Pay was added, so card payment, the cart and receipts are checked again to see if they were affected.
## Three approaches
- **Retest All**: run the whole suite. Reliable but slow and expensive.
- **Regression Test Selection**: run only the part related to the change and the risks.
- **Prioritization of Test Cases**: rank tests by importance and run the key ones first.
## Which test cases to pick
Remember them as four groups.
- Risky: cases that often find defects; modules with many recent changes.
- Important to users: the most visible functions; core features.
- Difficult: all integration test cases; all complex test cases; boundary value cases.
- A sample of past results: some successful and some failed cases.
## Retesting
**Retesting** confirms that a specific bug is really fixed. The tester reports it, the developer fixes it and sends it back, and the tester runs the **failed** test case again on the new build.
## The differences
Retesting first, then Regression.
- Question: "is the original fault corrected?" / "are there side effects?"
- Which cases: failed only / mainly previously passed ones.
- Defect verification: included / not included.
- Basis: defect fixes / any change to an existing project.
- Priority: higher, done first / lower; can run in parallel if resources allow.
- Tests in advance: impossible until a defect is found / can come from the functional specification, user manuals and reports on corrected problems.
- Per the slide: retesting is planned testing, regression is generic testing.
## Where the slide is inaccurate
- "Retesting cannot be automated" is too strong: a failed automated test can simply be run again. What is true is that automation pays off most in regression, where the same suite runs many times. If the exam follows the lecture, the expected answer is "regression can be automated, retesting cannot".
- The table says "same data and environment with different inputs", which contradicts itself. Retesting repeats the same steps with the same data in the same environment, on a new build.
## Exam question
- What is the difference between retesting and regression testing?
> Retesting re-runs failed test cases to confirm that a specific defect is fixed. Regression testing re-runs previously passed test cases to make sure the change did not break existing functionality. Retesting has higher priority and is done first.`,
    },
    short: {
      ru: `- Retesting: упавшие кейсы, баг исправлен? Делается первым.
- Regression: прежние кейсы, не сломалось ли остальное?
- Подходы: Retest All, Selection, Prioritization.`,
      en: `- Retesting: failed cases, is the bug fixed? Done first.
- Regression: earlier cases, did anything else break?
- Approaches: Retest All, Selection, Prioritization.`,
    },
  },
  {
    title: { ru: "Bug, Defect и жизненный цикл дефекта", en: "Bug, Defect and the defect life cycle" },
    notes: {
      ru: `## Bug и Defect
- **Bug**: последствие (результат) ошибки в коде.
- **Defect**: отклонение программы от требований пользователя или бизнеса. Тестировщик замечает его, когда фактический результат тест-кейса расходится с ожидаемым.
Грань очень тонкая: и то и другое нужно исправить, и многие команды используют слова как синонимы. В разных компаниях это ещё называют issue, problem или incident.
Слайд называет defect также «ошибкой в коде», но причина может быть и в требованиях или дизайне: код работает как написан, а пользователю нужно другое.
## Путь дефекта
- Тестировщик находит дефект, статус **New**.
- Дефект уходит на анализ менеджеру проекта, который решает, что с ним делать.
- Принят: назначается разработчику (**Assigned**), тот берёт в работу (**Open**, в тексте слайда **In Progress**).
- Код исправлен: **Fixed**.
- Ждёт проверки: **Pending Retest**, затем тестировщик проверяет: **Retest**.
- Тест прошёл: **Verified**, затем **Closed**.
- Тест снова упал: **Reopened**, и дефект возвращается разработчику.
## Боковые статусы
- **Rejected**: дефект признан недействительным.
- **Deferred** (Postponed): дефект настоящий, но не входит в текущий релиз. Например, проблема в email-функции, которую сейчас не выпускают. На схеме опечатка «Deffered».
- **Duplicate**: такой дефект уже заведён.
- **Not a Bug**: это ожидаемое поведение.
Закрытый дефект тоже может стать **Reopened**: в первом релизе системы бронирования авиабилетов исправили и закрыли ошибку факс-заказа, а после обновления она вернулась.
## Как запомнить
**New → Assigned → Open → Fixed → Pending Retest → Retest → Verified → Closed**. Названия статусов в разных инструментах отличаются.
## Вопрос на экзамене
- Describe the defect life cycle. When is a defect reopened or deferred?
> New, Assigned, Open, Fixed, Pending Retest, Retest, Verified, Closed. It is reopened if the retest fails or the defect appears again after closing. It is deferred if it is valid but will not be fixed in the current release.`,
      en: `## Bug and Defect
- **Bug**: the consequence (outcome) of a coding fault.
- **Defect**: a deviation of the software from user or business requirements. The tester notices it when the actual result of a test case differs from the expected one.
The line is very thin: both must be fixed, and many teams use the words as synonyms. Companies also say issue, problem or incident.
The slide also calls a defect "an error in coding", but the cause can be in requirements or design: the code does what was written while the user needs something else.
## The path of a defect
- The tester finds it, status **New**.
- It goes to the project manager for analysis and a decision.
- Accepted: assigned to a developer (**Assigned**), who starts work (**Open**, called **In Progress** in the slide text).
- Code fixed: **Fixed**.
- Waiting for a check: **Pending Retest**, then the tester checks it: **Retest**.
- Test passes: **Verified**, then **Closed**.
- Test fails again: **Reopened**, and it goes back to the developer.
## Side statuses
- **Rejected**: the defect is not valid.
- **Deferred** (Postponed): a real defect that is not part of the current release, for example a problem in an email function that is not being shipped now. The diagram misspells it "Deffered".
- **Duplicate**: already reported.
- **Not a Bug**: this is expected behaviour.
A closed defect can also be **Reopened**: in release 1 of a flight reservation system a fax order defect was fixed and closed, and it resurfaced after an upgrade.
## How to remember
**New → Assigned → Open → Fixed → Pending Retest → Retest → Verified → Closed**. Status names differ between tools.
## Exam question
- Describe the defect life cycle. When is a defect reopened or deferred?
> New, Assigned, Open, Fixed, Pending Retest, Retest, Verified, Closed. It is reopened if the retest fails or the defect appears again after closing. It is deferred if it is valid but will not be fixed in the current release.`,
    },
    short: {
      ru: `- New → Assigned → Open → Fixed → Pending Retest → Retest → Verified → Closed.
- Боковые: Rejected, Deferred, Duplicate, Not a Bug; Reopened после неудачной проверки.`,
      en: `- New → Assigned → Open → Fixed → Pending Retest → Retest → Verified → Closed.
- Side: Rejected, Deferred, Duplicate, Not a Bug; Reopened after a failed check.`,
    },
  },
  {
    title: { ru: "Bug Report, Severity, Priority и Test Plan", en: "Bug Report, Severity, Priority and Test Plan" },
    notes: {
      ru: `## Bug Report
**Bug Report** (отчёт о дефекте) нужен, чтобы разработчик понял и воспроизвёл проблему без разговоров с тестировщиком.
- Что за дефект: **Defect_ID** (уникальный номер), **Defect Description** (подробно, с указанием модуля), **Version** (версия приложения).
- Как повторить: **Steps** (шаги и скриншоты), **Reference** (требования, дизайн, архитектура, скриншоты ошибки).
- Кто и когда: **Detected By**, **Date Raised**, **Fixed By**, **Date Closed**.
- Состояние и оценка: **Status**, **Severity**, **Priority**.
> Defect_ID: BUG-142. Description: в модуле Cart сумма не пересчитывается после удаления товара. Version: 2.3.1. Steps: добавить два товара, удалить один, посмотреть Total. Severity: High. Priority: High.
## Severity и Priority
- **Severity**: насколько сильно дефект влияет на приложение. Это техническая оценка.
- **Priority**: насколько срочно его исправлять. Это решение с точки зрения бизнеса.
Обе бывают High / Medium / Low и не обязаны совпадать. Фраза про это на слайде склеена с опечаткой: имеется в виду, что Severity зависит от влияния, а Priority от срочности.
- High severity, High priority: не проходит оплата.
- High severity, Low priority: приложение падает при выгрузке отчёта, который нужен раз в год и не скоро.
- Low severity, High priority: опечатка в названии компании на главной странице.
- Low severity, Low priority: кнопка на редкой странице смещена на пару пикселей.
## Test Plan
**Test Plan** (план тестирования) охватывает все виды и фазы тестирования и направляет весь процесс. Он отвечает на вопросы **who, why, when, what**.
Его пишут параллельно с требованиями, функциональной спецификацией и high-level design и должны закончить до начала реализации.
Что входит:
- **test objectives**: цели;
- **schedule and logistics**: сроки и организация;
- **test strategies**: стратегии;
- **test cases**: у каждого procedure (шаги), data (данные), expected result (ожидаемый результат);
- **procedures for handling problems**: что делать при проблемах.
## Вопрос на экзамене
- Explain severity vs priority and give an example of low severity but high priority.
> Severity is the impact of a defect on the application, priority is the urgency of fixing it. A misspelled company name on the home page breaks nothing but must be fixed immediately.
- What does a test plan include?
> Test objectives, schedule and logistics, test strategies, test cases (procedure, data, expected result) and procedures for handling problems.`,
      en: `## Bug Report
A **Bug Report** lets a developer understand and reproduce a problem without talking to the tester.
- What the defect is: **Defect_ID** (unique number), **Defect Description** (detailed, naming the module), **Version** (of the application).
- How to repeat it: **Steps** (with screenshots), **Reference** (requirements, design, architecture, screenshots of the error).
- Who and when: **Detected By**, **Date Raised**, **Fixed By**, **Date Closed**.
- State and rating: **Status**, **Severity**, **Priority**.
> Defect_ID: BUG-142. Description: in the Cart module the total is not recalculated after removing an item. Version: 2.3.1. Steps: add two items, remove one, check Total. Severity: High. Priority: High.
## Severity and Priority
- **Severity**: how strongly the defect affects the application. A technical rating.
- **Priority**: how urgently it must be fixed. A business decision.
Both can be High / Medium / Low and need not match. The sentence on the slide is garbled: it means that Severity depends on impact and Priority on urgency.
- High severity, High priority: payment fails.
- High severity, Low priority: the app crashes while exporting a report needed once a year, not soon.
- Low severity, High priority: the company name is misspelled on the home page.
- Low severity, Low priority: a button on a rare page is a couple of pixels off.
## Test Plan
A **Test Plan** covers all types and phases of testing and guides the whole process. It answers **who, why, when, what**.
It is developed alongside the requirements, functional specification and high-level design, and should be done before implementation starts.
It includes:
- **test objectives**;
- **schedule and logistics**;
- **test strategies**;
- **test cases**: each with a procedure, data and expected result;
- **procedures for handling problems**.
## Exam question
- Explain severity vs priority and give an example of low severity but high priority.
> Severity is the impact of a defect on the application, priority is the urgency of fixing it. A misspelled company name on the home page breaks nothing but must be fixed immediately.
- What does a test plan include?
> Test objectives, schedule and logistics, test strategies, test cases (procedure, data, expected result) and procedures for handling problems.`,
    },
    short: {
      ru: `- Bug report: ID, описание, версия, шаги, кто и когда, статус, severity, priority.
- Severity: влияние; Priority: срочность.
- Test plan пишется до реализации: цели, сроки, стратегии, кейсы, действия при проблемах.`,
      en: `- Bug report: ID, description, version, steps, who and when, status, severity, priority.
- Severity is impact; Priority is urgency.
- A test plan precedes implementation: objectives, schedule, strategies, cases, problem handling.`,
    },
  },
];

export const QUESTIONS: Question[] = [
  {
    q: "Пришёл самый первый билд нового приложения, он ещё нестабилен. Что выполнить в первую очередь?",
    options: ["Sanity testing одного исправления", "Smoke testing критических функций", "Полный regression набора тестов", "Retesting всех найденных дефектов"],
    answer: 1,
    why: "Smoke быстро показывает, стоит ли вообще тестировать билд.",
    wrong: ["Sanity применяют к относительно стабильным билдам после небольших правок.", null, "Тратить на это время до проверки стабильности рано.", "Дефектов по этому билду ещё не находили."],
  },
  {
    q: "Какова главная цель smoke testing?",
    options: ["Проверить все возможные входные данные", "Подробно проверить новую функцию", "Найти первопричину каждого дефекта", "Отсеять сломанный билд до подробного тестирования"],
    answer: 3,
    why: "Так QA не тратят время на заведомо нерабочее приложение.",
    wrong: ["Это exhaustive testing, smoke к нему не стремится.", "Smoke проверяет критические функции неглубоко.", "Анализ причин не входит в задачу smoke.", null],
  },
  {
    q: "В стабильном билде 31 поправили расчёт скидки. Тестировщик без сценария быстро проверяет только модуль скидок. Что это?",
    options: ["Sanity testing", "Smoke testing", "Acceptance testing", "Retest All"],
    answer: 0,
    why: "Узкая неглубокая проверка одного компонента без сценария после мелкого изменения.",
    wrong: [null, "Smoke проходит по критическим функциям всей системы и обычно по сценарию.", "Приёмку проводят относительно требований заказчика, а не после мелкой правки.", "Retest All означает прогон всего набора тестов."],
  },
  {
    q: "Как по лекции соотносятся smoke и sanity с другими видами тестирования?",
    options: ["Smoke — часть regression, sanity — часть acceptance", "Обе проверки — часть unit testing", "Smoke — часть acceptance, sanity — часть regression", "Smoke — часть retesting, sanity — часть smoke"],
    answer: 2,
    why: "Это одно из прямых различий из сравнительной таблицы.",
    wrong: ["Здесь виды переставлены местами.", "Они выполняются на собранном билде, а не на отдельном модуле кода.", null, "Такого деления в лекции нет."],
  },
  {
    q: "Что такое Build Verification Test?",
    options: ["Проверка исправления конкретного дефекта", "Прогон всех тестов перед релизом", "Smoke-тест, выполненный на конкретном билде", "Проверка скорости компиляции проекта"],
    answer: 2,
    why: "BVT — другое название smoke-теста билда.",
    wrong: ["Это retesting.", "Это ближе к retest all, а BVT короткий.", null, "BVT проверяет работу программы, а не скорость сборки."],
  },
  {
    q: "Разработчик исправил баг в форме входа. Тестировщик повторяет тот самый упавший тест-кейс с теми же данными. Что он делает?",
    options: ["Retesting", "Regression testing", "Smoke testing", "Test planning"],
    answer: 0,
    why: "Повтор упавшего кейса после исправления подтверждает, что дефект устранён.",
    wrong: [null, "Regression ищет побочные эффекты в том, что раньше работало.", "Smoke проверяет критические функции всей системы.", "Это составление плана, а не выполнение теста."],
  },
  {
    q: "После добавления нового способа оплаты заново прогоняют ранее пройденные тесты корзины и заказов. Зачем?",
    options: ["Подтвердить исправление найденного дефекта", "Подготовить тестовые данные для нового плана", "Проверить, что новый билд вообще компилируется", "Убедиться, что изменение не сломало существующее"],
    answer: 3,
    why: "Это regression testing: поиск побочных эффектов.",
    wrong: ["Это цель retesting, а здесь дефекта не было.", "Прогон тестов не служит подготовкой данных.", "Компиляция проверяется сборкой.", null],
  },
  {
    q: "Какой подход к regression выполняет сначала самые важные тесты, расставив их по значимости?",
    options: ["Retest All", "Prioritization of Test Cases", "Build Verification Test", "Defect verification"],
    answer: 1,
    why: "Приоритизация задаёт порядок выполнения по важности.",
    wrong: ["Retest All прогоняет всё без отбора.", null, "Это smoke-тест билда, а не подход к regression.", "Это проверка исправления дефекта, часть retesting."],
  },
  {
    q: "Набор для regression надо сократить. Какой кейс разумнее оставить?",
    options: ["Проверка модуля, который часто меняли в последнее время", "Проверка модуля, не менявшегося и без дефектов", "Проверка цвета ссылки на редко открываемой странице", "Дубликат уже выбранного кейса с теми же данными"],
    answer: 0,
    why: "Недавно и часто изменённые функции — самые рискованные.",
    wrong: [null, "Риск регрессии там низкий.", "Это не ядро продукта и малозаметно.", "Он не даёт новой информации."],
  },
  {
    q: "Что верно о порядке retesting и regression testing?",
    options: ["Regression всегда завершают до retesting", "Retesting делают только после релиза", "Retesting приоритетнее и обычно идёт первым", "Они означают одно и то же действие"],
    answer: 2,
    why: "Сначала проверяют, исправлен ли дефект; regression при ресурсах можно вести параллельно.",
    wrong: ["Сначала подтверждают сам фикс.", "Он нужен сразу после исправления, до релиза.", null, "У них разные цели и наборы кейсов."],
  },
  {
    q: "Тест-кейс с фактическим результатом, отличным от требуемого, выявил расхождение. Как это называется по лекции?",
    options: ["Build", "Defect", "Test strategy", "Reference"],
    answer: 1,
    why: "Отклонение от требований и ожидаемого результата — дефект.",
    wrong: ["Build — собранная версия программы.", null, "Это подход к тестированию из тест-плана.", "Это поле отчёта со ссылками на документы."],
  },
  {
    q: "Дефект настоящий, но относится к функции, которая не входит в текущий релиз. Какой статус поставить?",
    options: ["Rejected", "Duplicate", "Verified", "Deferred"],
    answer: 3,
    why: "Исправление откладывают на будущий релиз.",
    wrong: ["Rejected ставят недействительному дефекту.", "Duplicate — когда такой дефект уже заведён.", "Verified ставят после успешной проверки исправления.", null],
  },
  {
    q: "Дефект в статусе Fixed прошёл на retest неудачно. Что происходит дальше?",
    options: ["Он получает Closed с пометкой о неудаче", "Он получает Rejected и удаляется из учёта", "Он получает Reopened и возвращается разработчику", "Он получает Duplicate и заводится заново"],
    answer: 2,
    why: "Неудачная проверка переоткрывает дефект.",
    wrong: ["Closed ставят только исправленному и проверенному дефекту.", "Дефект действителен, отклонять его нельзя.", null, "Это тот же самый дефект, а не копия другого."],
  },
  {
    q: "Какой статус получает дефект сразу после того, как тестировщик его завёл?",
    options: ["New", "Assigned", "Open", "Pending Retest"],
    answer: 0,
    why: "С New начинается жизненный цикл.",
    wrong: [null, "Назначение разработчику происходит после анализа.", "Open — работа над дефектом уже начата.", "Это ожидание проверки после исправления."],
  },
  {
    q: "Какое поле bug report помогает разработчику воспроизвести дефект?",
    options: ["Date Closed", "Detected By", "Defect_ID", "Steps"],
    answer: 3,
    why: "Steps содержит подробные шаги и скриншоты.",
    wrong: ["Дата закрытия заполняется в конце и ничего не воспроизводит.", "Говорит только, кто нашёл дефект.", "Номер лишь идентифицирует запись.", null],
  },
  {
    q: "На главной странице банка опечатка в названии самого банка, всё работает. Как оценить дефект?",
    options: ["High severity, Low priority", "Low severity, High priority", "High severity, High priority", "Low severity, Low priority"],
    answer: 1,
    why: "Влияние на работу мало, но срочность высокая.",
    wrong: ["Функции не нарушены, а исправить нужно срочно: всё наоборот.", null, "Высокой severity нет: ничего не сломано.", "Ошибка в названии бьёт по репутации и не может ждать."],
  },
  {
    q: "Чем severity отличается от priority?",
    options: ["Severity — влияние дефекта, priority — срочность исправления", "Severity — срочность исправления, priority — влияние", "Severity ставят закрытым дефектам, priority открытым", "Severity — номер дефекта, priority — версия программы"],
    answer: 0,
    why: "Одно про масштаб вреда, другое про очерёдность.",
    wrong: [null, "Определения переставлены.", "Оба поля описывают дефект независимо от статуса.", "Для этого есть Defect_ID и Version."],
  },
  {
    q: "Когда должен быть готов test plan?",
    options: ["После первого regression", "После выпуска релиза", "До начала реализации", "После закрытия всех дефектов"],
    answer: 2,
    why: "Его разрабатывают вместе с требованиями и дизайном, до кодирования.",
    wrong: ["К этому моменту тестирование уже идёт без плана.", "План не может направлять уже прошедший процесс.", null, "Дефекты находят при выполнении самого плана."],
  },
  {
    q: "Что по лекции входит в описание каждого test case в тест-плане?",
    options: ["Severity, priority, status", "Procedure, data, expected result", "Detected by, fixed by, date closed", "Who, why, when"],
    answer: 1,
    why: "Шаги, данные и ожидаемый результат делают кейс выполнимым и проверяемым.",
    wrong: ["Это поля bug report.", null, "Это тоже поля отчёта о дефекте.", "Это вопросы, на которые отвечает план в целом."],
  },
  {
    q: "Приложение падает при редкой выгрузке архива, которой никто не воспользуется ещё полгода. Какая оценка подходит?",
    options: ["Low severity, High priority", "Low severity, Low priority", "High severity, High priority", "High severity, Low priority"],
    answer: 3,
    why: "Вред большой, но исправление может подождать.",
    wrong: ["Падение — серьёзное влияние, а срочности нет.", "Падение приложения нельзя считать мелочью.", "Срочности нет: функция понадобится нескоро.", null],
  },
];

export const TERMS: Term[] = [
  { term: "Сборка", en: "Software Build", def: "Процесс получения исполняемой программы из исходных файлов, а также получившаяся версия.", lecture: 0 },
  { term: "Дымовое тестирование", en: "Smoke Testing", def: "Быстрая проверка критических функций нового билда перед подробным тестированием.", lecture: 0 },
  { term: "Проверка здравого смысла", en: "Sanity Testing", def: "Узкая неглубокая проверка исправлений и новой функциональности после небольших изменений.", lecture: 0 },
  { term: "Проверка сборки", en: "Build Verification Test", def: "Smoke-тест, выполненный на конкретном билде.", lecture: 0 },
  { term: "Регрессионное тестирование", en: "Regression Testing", def: "Повторный прогон тестов, чтобы убедиться, что изменения не сломали существующие функции.", lecture: 0 },
  { term: "Повторное тестирование", en: "Retesting", def: "Повторное выполнение упавших тест-кейсов для подтверждения, что дефект исправлен.", lecture: 0 },
  { term: "Баг", en: "Bug", def: "Последствие ошибки в коде.", lecture: 0 },
  { term: "Дефект", en: "Defect", def: "Отклонение программы от требований пользователя или бизнеса.", lecture: 0 },
  { term: "Жизненный цикл дефекта", en: "Defect Life Cycle", def: "Последовательность статусов дефекта от обнаружения до закрытия.", lecture: 0 },
  { term: "Отложенный дефект", en: "Deferred", def: "Действительный дефект, исправление которого перенесено за пределы текущего релиза.", lecture: 0 },
  { term: "Переоткрытый дефект", en: "Reopened", def: "Дефект, вернувшийся в работу после неудачной проверки или повторного появления.", lecture: 0 },
  { term: "Отчёт о дефекте", en: "Bug Report", def: "Документ с описанием дефекта, шагами воспроизведения, статусом и оценками.", lecture: 0 },
  { term: "Серьёзность", en: "Severity", def: "Степень влияния дефекта на приложение.", lecture: 0 },
  { term: "Приоритет", en: "Priority", def: "Срочность исправления дефекта.", lecture: 0 },
  { term: "План тестирования", en: "Test Plan", def: "Документ, охватывающий виды и фазы тестирования и направляющий весь процесс.", lecture: 0 },
];
