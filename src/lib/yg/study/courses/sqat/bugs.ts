import type { Part, Question, Term } from "../../types";

export const PARTS: Part[] = [
  {
    block: { ru: "Билды и регрессия", en: "Builds and regression" },
    title: { ru: "Build, Smoke Testing и Sanity Testing", en: "Build, Smoke Testing and Sanity Testing" },
    notes: {
      ru: `## Что такое build
Программу из одного файла достаточно скомпилировать и слинковать. В настоящем проекте сотни и тысячи файлов, поэтому их собирает специальный инструмент. Процесс называется **Software Build**, а его результат (конкретная собранная версия) тоже обычно зовут билдом: «build 31».
Тестировщик получает билд за билдом. Прежде чем тратить на очередной часы, нужно быстро понять, стоит ли он этого. Для этого есть две короткие проверки.
## Smoke Testing
**Smoke Testing** (дымовое тестирование) выполняют сразу после сборки: работают ли критически важные функции. Идёт до подробного функционального и регрессионного тестирования.
Цель: отклонить сломанный билд, чтобы QA не тратили на него время. Проверяют самое главное, а не всё подряд.
> Интернет-магазин: приложение запускается, интерфейс откликается, вход работает, товар кладётся в корзину, заказ оформляется.
>* Включили прибор и смотрим, не пошёл ли дым. Если пошёл, дальше проверять нечего.
## Sanity Testing
**Sanity Testing** (проверка здравого смысла) выполняют, когда пришёл билд с небольшими изменениями: исправили ли баги, работает ли новая функция примерно как ожидалось и не появилось ли рядом новых проблем. Если проверка провалена, билд отклоняют.
Это не тщательная проверка новой функции, а ответ на вопрос «разумно ли то, что нам отдали».
> Научный калькулятор отвечает, что 2 + 2 = 5. Проверять после этого sin 30 + cos 50 бессмысленно.
## Когда какой
::vs
# Smoke
- Ранние билды: 1, 2, 3…
- Продукт ещё нестабилен
# Sanity
- Поздние билды: 30, 31, 32…
- Продукт уже довольно стабилен после нескольких кругов regression
::
Билд прошёл проверку: дальше идут system и/или regression testing. Не прошёл: его возвращают разработчикам.
## Вопрос на экзамене
::ask
? What is the purpose of smoke testing?
= To quickly verify that the critical functions of a new build work, and to reject a broken build before the QA team spends time on detailed testing.
::`,
      en: `## What a build is
A one-file program only needs to be compiled and linked. A real project has hundreds or thousands of files, so a dedicated tool assembles them. The process is called a **Software Build**, and the resulting version is usually called a build too: "build 31".
A tester receives build after build. Before spending hours on one, you need to know quickly whether it deserves them. Two short checks do that.
## Smoke Testing
**Smoke Testing** is run right after the build: do the critical functions work? It comes before detailed functional and regression testing.
The goal is to reject a broken build so that QA does not waste time on it. You check what matters most, not everything.
> Online shop: the app launches, the interface responds, login works, an item goes into the cart, an order can be placed.
>* You switch a device on and watch for smoke. If there is smoke, there is nothing else to check.
## Sanity Testing
**Sanity Testing** is run on a build with minor changes: are the bugs fixed, does the new function work roughly as expected, and did new problems appear nearby? If it fails, the build is rejected.
It is not a thorough check of the new function. It answers "is what we were given reasonable?".
> A scientific calculator says 2 + 2 = 5. There is no point testing sin 30 + cos 50 after that.
## Which one when
::vs
# Smoke
- Early builds: 1, 2, 3…
- The product is still unstable
# Sanity
- Later builds: 30, 31, 32…
- Fairly stable after several rounds of regression
::
The build passed: system and/or regression testing follows. It failed: it goes back to developers.
## Exam question
::ask
? What is the purpose of smoke testing?
= To quickly verify that the critical functions of a new build work, and to reject a broken build before the QA team spends time on detailed testing.
::`,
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
::table
 | Smoke | Sanity
Что проверяет | Критические функции системы | Новую функциональность и исправления багов
Цель | **Stability**: стабильность | **Rationality**: разумность
Кто делает | Разработчики или тестировщики | Обычно тестировщики
Сценарии | Обычно есть (documented, scripted) | Обычно нет (unscripted)
Часть чего | **Acceptance testing** | **Regression testing**
Охват | Вся система из конца в конец | Только конкретный компонент
Аналогия | Общий медосмотр | Приём у узкого специалиста
::
Обе решают, идти ли к более глубокому тестированию.
## Как запомнить
::fig smoke
«Из конца в конец» у smoke не значит «подробно»: он проходит по всем главным путям, но по одной простой проверке на каждый.
## Что их объединяет и что ещё знать
- Обе экономят время: быстро показывают, что приложение слишком дырявое для серьёзного тестирования.
- Smoke называют также **tester acceptance testing**, а smoke конкретного билда называют **Build Verification Test** (BVT).
- Хорошая практика в индустрии: **daily build and smoke test**, то есть собирать и проверять каждый день.
- Обе можно делать вручную или автоматически. Автотесты часто запускает тот же процесс, который собирает билд.
- Если нужны обе, сначала **smoke**, потом **sanity**.
- На практике их тест-кейсы нередко объединяют ради скорости, поэтому термины часто путают. На экзамене различай их.
## Вопрос на экзамене
::ask
? Name three differences between smoke and sanity testing.
= Smoke verifies stability, sanity verifies rationality. Smoke covers the whole system end to end, sanity only a particular component. Smoke is usually scripted and is a subset of acceptance testing, sanity is usually unscripted and is a subset of regression testing.
::`,
      en: `## Point by point
::table
 | Smoke | Sanity
What it checks | Critical functions of the system | New functionality and bug fixes
Goal | **Stability** | **Rationality**
Who does it | Developers or testers | Usually testers
Scripts | Usually documented or scripted | Usually unscripted
Subset of | **Acceptance testing** | **Regression testing**
Coverage | The whole system end to end | Only a particular component
Analogy | A general health check-up | A specialised check-up
::
Both decide whether to go on to deeper testing.
## How to remember
::fig smoke
"End to end" does not mean "in detail": smoke walks through all main paths with one simple check on each.
## What they share and what else to know
- Both save time by quickly showing that an application is too flawed for rigorous testing.
- Smoke is also called **tester acceptance testing**, and a smoke test of a particular build is a **Build Verification Test** (BVT).
- Good industry practice: **daily build and smoke test**.
- Both can be manual or automated. Automated tests are often started by the same process that creates the build.
- If you need both, run **smoke** first, then **sanity**.
- In practice their test cases are often combined for speed, so the terms get mixed up. Keep them apart in the exam.
## Exam question
::ask
? Name three differences between smoke and sanity testing.
= Smoke verifies stability, sanity verifies rationality. Smoke covers the whole system end to end, sanity only a particular component. Smoke is usually scripted and is a subset of acceptance testing, sanity is usually unscripted and is a subset of regression testing.
::`,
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
::cards
- @warning Рискованное :: Кейсы, где часто находят дефекты; модули с частыми и недавними изменениями.
- @user Важное для пользователя :: Самые заметные функции; ядро продукта.
- @stack Сложное :: Все integration test cases; все complex test cases; boundary value (граничные значения).
- @shuffle Выборка по прошлым результатам :: Часть успешных и часть упавших кейсов.
::
## Retesting
**Retesting** (повторное тестирование) проверяет, что конкретный баг действительно исправлен. Тестировщик нашёл баг и отдал разработчику, тот исправил и вернул, тестировщик снова выполняет **упавший** тест-кейс на новом билде.
## Чем отличаются
::table
 | Retesting | Regression
Вопрос | Исправлена ли исходная ошибка? | Не появились ли побочные эффекты?
Какие кейсы | Только **failed** | В основном ранее **passed**
Проверка дефекта | Входит (defect verification) | Не входит
Основание | Исправления дефектов | Любое изменение в проекте
Приоритет | Выше, делается **первым** | Ниже; при наличии людей можно параллельно
Тесты заранее | Нельзя, пока не найден дефект | Можно: из спецификации, руководств, отчётов об исправлениях
По слайду | Planned testing | Generic testing
::
## Где слайд неточен
>! «Retesting нельзя автоматизировать»: это слишком категорично. Упавший автотест можно просто запустить снова. Верно другое: автоматизация особенно окупается в regression, потому что один и тот же набор гоняют много раз. Если на экзамене спрашивают по лекции, ожидают ответ «regression automates, retesting does not».
>! В таблице есть фраза «те же данные и окружение с другими входами»: она противоречит сама себе. Retesting повторяет те же шаги с теми же данными в том же окружении, но на новом билде.
## Вопрос на экзамене
::ask
? What is the difference between retesting and regression testing?
= Retesting re-runs failed test cases to confirm that a specific defect is fixed. Regression testing re-runs previously passed test cases to make sure the change did not break existing functionality. Retesting has higher priority and is done first.
::`,
      en: `## Regression Testing
**Regression Testing** confirms that a recent code change has not broken what already worked. All or some previously executed test cases are run again.
> Apple Pay was added, so card payment, the cart and receipts are checked again to see if they were affected.
## Three approaches
- **Retest All**: run the whole suite. Reliable but slow and expensive.
- **Regression Test Selection**: run only the part related to the change and the risks.
- **Prioritization of Test Cases**: rank tests by importance and run the key ones first.
## Which test cases to pick
Remember them as four groups.
::cards
- @warning Risky :: Cases that often find defects; modules with many recent changes.
- @user Important to users :: The most visible functions; core features.
- @stack Difficult :: All integration test cases; all complex test cases; boundary value cases.
- @shuffle A sample of past results :: Some successful and some failed cases.
::
## Retesting
**Retesting** confirms that a specific bug is really fixed. The tester reports it, the developer fixes it and sends it back, and the tester runs the **failed** test case again on the new build.
## The differences
::table
 | Retesting | Regression
Question | Is the original fault corrected? | Are there side effects?
Which cases | **Failed** only | Mainly previously **passed** ones
Defect verification | Included | Not included
Basis | Defect fixes | Any change to an existing project
Priority | Higher, done **first** | Lower; can run in parallel if resources allow
Tests in advance | Impossible until a defect is found | Possible: from the specification, manuals, reports on corrected problems
Per the slide | Planned testing | Generic testing
::
## Where the slide is inaccurate
>! "Retesting cannot be automated" is too strong: a failed automated test can simply be run again. What is true is that automation pays off most in regression, where the same suite runs many times. If the exam follows the lecture, the expected answer is "regression can be automated, retesting cannot".
>! The table says "same data and environment with different inputs", which contradicts itself. Retesting repeats the same steps with the same data in the same environment, on a new build.
## Exam question
::ask
? What is the difference between retesting and regression testing?
= Retesting re-runs failed test cases to confirm that a specific defect is fixed. Regression testing re-runs previously passed test cases to make sure the change did not break existing functionality. Retesting has higher priority and is done first.
::`,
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
    block: { ru: "Дефекты и план", en: "Defects and the plan" },
    title: { ru: "Bug, Defect и жизненный цикл дефекта", en: "Bug, Defect and the defect life cycle" },
    notes: {
      ru: `## Bug и Defect
::vs
# Bug
- Последствие (результат) ошибки в коде
# Defect
- Отклонение программы от требований пользователя или бизнеса
- Виден, когда фактический результат тест-кейса расходится с ожидаемым
::
Грань очень тонкая: и то и другое нужно исправить, и многие команды используют слова как синонимы. В разных компаниях это ещё называют issue, problem или incident.
>! Слайд называет defect также «ошибкой в коде», но причина может быть и в требованиях или дизайне: код работает как написан, а пользователю нужно другое.
## Путь дефекта
::steps
- New :: Тестировщик нашёл дефект. Менеджер проекта анализирует его и решает, что делать
- Assigned :: Дефект принят и назначен разработчику
- Open :: Разработчик взял в работу (в тексте слайда **In Progress**)
- Fixed :: Код исправлен
- Pending Retest :: Ждёт проверки
- Retest :: Тестировщик проверяет на новом билде. Упал снова: **Reopened**, и дефект возвращается разработчику
- Verified :: Тест прошёл
- Closed :: Работа закончена
::
## Боковые статусы
::cards
- @x-circle Rejected :: Дефект признан недействительным.
- @calendar-blank Deferred (Postponed) :: Дефект настоящий, но не входит в текущий релиз. Например, проблема в email-функции, которую сейчас не выпускают. На схеме опечатка «Deffered».
- @copy Duplicate :: Такой дефект уже заведён.
- @check-circle Not a Bug :: Это ожидаемое поведение.
::
Закрытый дефект тоже может стать **Reopened**: в первом релизе системы бронирования авиабилетов исправили и закрыли ошибку факс-заказа, а после обновления она вернулась.
## Как запомнить
>* **New → Assigned → Open → Fixed → Pending Retest → Retest → Verified → Closed**. Названия статусов в разных инструментах отличаются.
## Вопрос на экзамене
::ask
? Describe the defect life cycle. When is a defect reopened or deferred?
= New, Assigned, Open, Fixed, Pending Retest, Retest, Verified, Closed. It is reopened if the retest fails or the defect appears again after closing. It is deferred if it is valid but will not be fixed in the current release.
::`,
      en: `## Bug and Defect
::vs
# Bug
- The consequence (outcome) of a coding fault
# Defect
- A deviation of the software from user or business requirements
- Visible when the actual result of a test case differs from the expected one
::
The line is very thin: both must be fixed, and many teams use the words as synonyms. Companies also say issue, problem or incident.
>! The slide also calls a defect "an error in coding", but the cause can be in requirements or design: the code does what was written while the user needs something else.
## The path of a defect
::steps
- New :: The tester found it. The project manager analyses it and decides what to do
- Assigned :: Accepted and assigned to a developer
- Open :: The developer starts work (**In Progress** in the slide text)
- Fixed :: The code is fixed
- Pending Retest :: Waiting for a check
- Retest :: The tester checks it on a new build. Fails again: **Reopened**, and it goes back to the developer
- Verified :: The test passes
- Closed :: The work is finished
::
## Side statuses
::cards
- @x-circle Rejected :: The defect is not valid.
- @calendar-blank Deferred (Postponed) :: A real defect that is not part of the current release, for example a problem in an email function that is not being shipped now. The diagram misspells it "Deffered".
- @copy Duplicate :: Already reported.
- @check-circle Not a Bug :: This is expected behaviour.
::
A closed defect can also be **Reopened**: in release 1 of a flight reservation system a fax order defect was fixed and closed, and it resurfaced after an upgrade.
## How to remember
>* **New → Assigned → Open → Fixed → Pending Retest → Retest → Verified → Closed**. Status names differ between tools.
## Exam question
::ask
? Describe the defect life cycle. When is a defect reopened or deferred?
= New, Assigned, Open, Fixed, Pending Retest, Retest, Verified, Closed. It is reopened if the retest fails or the defect appears again after closing. It is deferred if it is valid but will not be fixed in the current release.
::`,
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
::table
Поле | Пример
Defect_ID | BUG-142
Description | В модуле Cart сумма не пересчитывается после удаления товара
Version | 2.3.1
Steps | 1) добавить два товара 2) удалить один 3) посмотреть Total
Severity | [bad] High
Priority | [bad] High
::
## Severity и Priority
::vs
# Severity
- Насколько **сильно** дефект влияет на приложение
- Техническая оценка
# Priority
- Насколько **срочно** его исправлять
- Решение с точки зрения бизнеса
::
Обе бывают High / Medium / Low и не обязаны совпадать.
::matrix
x: Low priority | High priority
y: High severity | Low severity
- Подождёт :: Приложение падает при выгрузке отчёта, который нужен раз в год и не скоро
- Чинить сейчас :: Не проходит оплата
- Когда-нибудь :: Кнопка на редкой странице смещена на пару пикселей
- Быстро, хоть и мелочь :: Опечатка в названии компании на главной странице
::
>! Фраза про это на слайде склеена с опечаткой: имеется в виду, что Severity зависит от влияния, а Priority от срочности.
## Test Plan
**Test Plan** (план тестирования) охватывает все виды и фазы тестирования и направляет весь процесс. Он отвечает на вопросы **who, why, when, what**.
Его пишут параллельно с требованиями, функциональной спецификацией и high-level design и должны закончить до начала реализации.
Что входит:
::cards
- @target Test objectives :: Цели
- @calendar-blank Schedule and logistics :: Сроки и организация
- @path Test strategies :: Стратегии
- @list-checks Test cases :: Procedure (шаги), data (данные), expected result (ожидаемый результат)
- @warning Procedures for handling problems :: Что делать при проблемах
::
## Вопрос на экзамене
::ask
? Explain severity vs priority and give an example of low severity but high priority.
= Severity is the impact of a defect on the application, priority is the urgency of fixing it. A misspelled company name on the home page breaks nothing but must be fixed immediately.
? What does a test plan include?
= Test objectives, schedule and logistics, test strategies, test cases (procedure, data, expected result) and procedures for handling problems.
::`,
      en: `## Bug Report
A **Bug Report** lets a developer understand and reproduce a problem without talking to the tester.
- What the defect is: **Defect_ID** (unique number), **Defect Description** (detailed, naming the module), **Version** (of the application).
- How to repeat it: **Steps** (with screenshots), **Reference** (requirements, design, architecture, screenshots of the error).
- Who and when: **Detected By**, **Date Raised**, **Fixed By**, **Date Closed**.
- State and rating: **Status**, **Severity**, **Priority**.
::table
Field | Example
Defect_ID | BUG-142
Description | In the Cart module the total is not recalculated after removing an item
Version | 2.3.1
Steps | 1) add two items 2) remove one 3) check Total
Severity | [bad] High
Priority | [bad] High
::
## Severity and Priority
::vs
# Severity
- How **strongly** the defect affects the application
- A technical rating
# Priority
- How **urgently** it must be fixed
- A business decision
::
Both can be High / Medium / Low and need not match.
::matrix
x: Low priority | High priority
y: High severity | Low severity
- It can wait :: The app crashes while exporting a report needed once a year, not soon
- Fix it now :: Payment fails
- Some day :: A button on a rare page is a couple of pixels off
- Small but urgent :: The company name is misspelled on the home page
::
>! The sentence on the slide is garbled: it means that Severity depends on impact and Priority on urgency.
## Test Plan
A **Test Plan** covers all types and phases of testing and guides the whole process. It answers **who, why, when, what**.
It is developed alongside the requirements, functional specification and high-level design, and should be done before implementation starts.
It includes:
::cards
- @target Test objectives :: What we want to find out
- @calendar-blank Schedule and logistics :: Dates and organisation
- @path Test strategies :: How we will test
- @list-checks Test cases :: Each with a procedure, data and expected result
- @warning Procedures for handling problems :: What to do when something goes wrong
::
## Exam question
::ask
? Explain severity vs priority and give an example of low severity but high priority.
= Severity is the impact of a defect on the application, priority is the urgency of fixing it. A misspelled company name on the home page breaks nothing but must be fixed immediately.
? What does a test plan include?
= Test objectives, schedule and logistics, test strategies, test cases (procedure, data, expected result) and procedures for handling problems.
::`,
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
