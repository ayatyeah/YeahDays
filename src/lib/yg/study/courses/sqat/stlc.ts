/** SQAT, лекция 2 (слайды 4–34): жизненный цикл тестирования, требования, план, выполнение, отчёт. */

import type { Part, Question, Term } from "../../types";

export const PARTS: Part[] = [
  {
    block: { ru: "Жизненный цикл", en: "The life cycle" },
    title: { ru: "Тестирование как процесс: STLC и SDLC", en: "Testing as a process: STLC and SDLC" },
    notes: {
      ru: `Лекция 1 была про то, **что** тестировать и как придумать один тест. Лекция 2 про то, как из тестов складывается работа: когда начинать, в каком порядке идти, кто за что отвечает и чем это подтвердить.
## Что такое STLC
**Software Testing Life Cycle** — последовательность определённых действий в процессе тестирования, которая обеспечивает достижение целей по качеству.
- **Sequence**: фазы идут по порядку, и результат одной становится входом для следующей.
- **Specific**: у каждой фазы свои действия и свои документы (deliverables).
- **Quality goals**: продукт проверяют по целям, о которых договорились заранее, а не «просто пробуют».
::vs
# Verification
- Are we building the product **right**?
- Соответствует ли продукт спецификации
# Validation
- Are we building the **right** product?
- Решает ли он настоящую проблему пользователя
::
STLC включает и то и другое.
>! Популярный миф: «тестирование = запуск тестов». Запуск — только **одна фаза из шести**.
## STLC внутри SDLC
**SDLC** (Software Development Life Cycle) описывает, как продукт создают. STLC описывает, как его проверяют.
::fig sdlc
## Shift-left
Если нарисовать проект на оси времени, действия по тестированию сдвигают влево, ближе к началу. Тестирование начинается, **как только появились требования**, а не когда готов код.
::fig cost
> Ошибка в требовании, найденная при анализе, стоит одного разговора с аналитиком. Та же ошибка на проде — это новый дизайн, код, тесты, релиз и недовольные клиенты.
>* Прочитать и проверить требование — самый дешёвый тест из всех.
## Вопрос на экзамене
::ask
? When should testing start on a project?
= As soon as requirements exist, not when the code is ready. This is called shift-left: the cost of fixing a defect grows with every stage it survives, so reviewing a requirement is the cheapest test.
? How are STLC and SDLC related?
= SDLC describes how software is built, STLC describes how it is tested. They run in parallel: requirements are analysed for testability while they are written, tests are planned during design, and executed when a build exists.
::`,
      en: `Lecture 1 was about **what** to test and how to design a single test. Lecture 2 is about how tests become organised work: when to start, in what order to go, who is responsible and which documents prove it.
## What the STLC is
The **Software Testing Life Cycle** is a sequence of specific activities conducted during the testing process to ensure that software quality goals are met.
- **Sequence**: phases go in order, and the output of one is the input of the next.
- **Specific**: every phase has its own activities and deliverables.
- **Quality goals**: the product is checked against goals agreed in advance, not just "tried out".
::vs
# Verification
- Are we building the product **right**?
- Does it match the specification
# Validation
- Are we building the **right** product?
- Does it solve the user's real problem
::
The STLC includes both.
>! A common myth: "testing = running tests". Execution is only **one phase of six**.
## The STLC inside the SDLC
The **SDLC** (Software Development Life Cycle) describes how the product is built. The STLC describes how it is tested.
::fig sdlc
## Shift-left
Draw the project on a timeline and move testing activities to the left, closer to the start. Testing begins **as soon as requirements exist**, not when the code is ready.
::fig cost
> A wrong requirement found during analysis costs one conversation with the analyst. The same mistake in production means redesign, new code, new tests, another release and unhappy customers.
>* Reviewing a requirement is the cheapest test there is.
## Exam question
::ask
? When should testing start on a project?
= As soon as requirements exist, not when the code is ready. This is called shift-left: the cost of fixing a defect grows with every stage it survives, so reviewing a requirement is the cheapest test.
? How are STLC and SDLC related?
= SDLC describes how software is built, STLC describes how it is tested. They run in parallel: requirements are analysed for testability while they are written, tests are planned during design, and executed when a build exists.
::`,
    },
    short: {
      ru: "- **STLC** — шесть фаз тестирования, запуск тестов лишь одна из них.\n- STLC идёт **параллельно** с SDLC, а не после него.\n- **Shift-left**: начинаем, как только есть требования.",
      en: "- The **STLC** has six phases; running tests is only one of them.\n- It runs **in parallel** with the SDLC, not after it.\n- **Shift-left**: start as soon as requirements exist.",
    },
  },
  {
    title: { ru: "Шесть фаз STLC", en: "The six phases of the STLC" },
    notes: {
      ru: `## Фазы по порядку
::steps
- Requirement analysis :: Читаем требования глазами тестировщика :: Результат: RTM, отчёт о возможности автоматизации
- Test planning :: Выбираем стратегию, оцениваем трудозатраты, распределяем роли :: Результат: test plan, оценка трудозатрат
- Test case development :: Пишем тест-кейсы и скрипты, готовим данные :: Результат: test cases, scripts, test data
- Environment setup :: Готовим железо, софт и данные, проверяем smoke-тестом :: Результат: готовое окружение, результаты smoke
- Test execution :: Запускаем тесты, заводим дефекты, перепроверяем исправления :: Результат: результаты тестов, defect reports, обновлённая RTM
- Test cycle closure :: Считаем метрики, разбираем уроки, пишем отчёт :: Результат: closure report, метрики
::
>* Требования → план → тест-кейсы → окружение → выполнение → закрытие.
## Что идёт параллельно
Фазы **3 и 4** обычно идут одновременно: пока тестировщики пишут тест-кейсы, другие люди готовят окружение.
## Запуск тестов — не вся работа
Тестировщик, который умеет только выполнять готовые тесты, делает одну шестую работы. Остальные пять фаз — это анализ, планирование, проектирование, подготовка и выводы.
## Вопрос на экзамене
::ask
? Name the six STLC phases in order.
= Requirement analysis, test planning, test case development, test environment setup, test execution, test cycle closure.
? Which two phases usually run in parallel, and why?
= Test case development and environment setup, because different people do them: testers write test cases while developers or DevOps prepare the environment.
::`,
      en: `## The phases in order
::steps
- Requirement analysis :: Read the requirements with a tester's eyes :: Deliverables: RTM, automation feasibility report
- Test planning :: Choose the strategy, estimate effort, assign roles :: Deliverables: test plan, effort estimation
- Test case development :: Write test cases and scripts, prepare data :: Deliverables: test cases, scripts, test data
- Environment setup :: Prepare hardware, software and data, check with a smoke test :: Deliverables: ready environment, smoke test results
- Test execution :: Run tests, log defects, retest fixes :: Deliverables: test results, defect reports, updated RTM
- Test cycle closure :: Calculate metrics, collect lessons, write the report :: Deliverables: closure report, metrics
::
>* Requirements → plan → test cases → environment → execution → closure.
## What runs in parallel
Phases **3 and 4** usually run at the same time: while testers write test cases, other people prepare the environment.
## Executing is not the whole job
A tester who can only execute ready-made tests does one sixth of the job. The other five phases are analysis, planning, design, preparation and conclusions.
## Exam question
::ask
? Name the six STLC phases in order.
= Requirement analysis, test planning, test case development, test environment setup, test execution, test cycle closure.
? Which two phases usually run in parallel, and why?
= Test case development and environment setup, because different people do them: testers write test cases while developers or DevOps prepare the environment.
::`,
    },
    short: {
      ru: "- Requirement analysis → Test planning → Test case development → Environment setup → Test execution → Test cycle closure.\n- Фазы **3 и 4** идут параллельно.\n- У каждой фазы есть свои deliverables.",
      en: "- Requirement analysis → Test planning → Test case development → Environment setup → Test execution → Test cycle closure.\n- Phases **3 and 4** run in parallel.\n- Every phase has its own deliverables.",
    },
  },
  {
    title: { ru: "Entry и exit criteria", en: "Entry and exit criteria" },
    notes: {
      ru: `Фаза — это комната. **Entry criteria** — дверь внутрь, **exit criteria** — дверь наружу.
::flow
- Entry criteria :: Что должно быть готово, чтобы фаза началась
- Фаза STLC :: Действия и их результаты
- Exit criteria :: Что должно быть верно, чтобы фаза считалась законченной
::
## Пример: фаза выполнения тестов
::vs
# + Entry: можно начинать, когда…
- Test plan и test cases утверждены (baselined)
- Окружение готово, smoke test пройден
- Тестовые данные загружены
- Билд пришёл вместе с release notes
- Есть отчёт разработчиков по unit- и integration-тестам
# ~ Exit: можно остановиться, когда…
- Выполнено 100% запланированных тестов
- Pass rate не ниже 95% (цель согласуют для каждого проекта)
- Нет открытых дефектов Critical и High
- Все исправления перепроверены, regression пройдена
- Открытые Medium и Low записаны
::
## Хороший критерий можно измерить
::table
Формулировка | Что это
«Нет открытых дефектов Critical» | [ok] критерий: любой проверит в баг-трекере
«Система стабильна» | [bad] мнение: у каждого своё
::
>* Спроси себя: два разных человека проверят это и получат один ответ?
## В идеале и на практике
В идеале следующую фазу не начинают, пока не выполнены exit criteria предыдущей. На практике из-за сроков фазы накладываются друг на друга. Это допустимо только как **осознанное решение, когда риск записан**.
> «Начинаем выполнение, хотя два тест-кейса ещё не прошли ревью. Риск записали». Плохо, если ворота проскочили и никто этого не заметил.
## Вопрос на экзамене
::ask
? Entry vs exit criteria: give one example of each.
= Entry criteria are conditions that must be met before a phase starts, e.g. the environment is ready and the smoke test has passed. Exit criteria must be true before the phase is finished, e.g. all planned tests are executed and there are no open Critical defects.
::`,
      en: `A phase is a room. **Entry criteria** are the door in, **exit criteria** are the door out.
::flow
- Entry criteria :: What must be ready before the phase can start
- STLC phase :: Activities and their deliverables
- Exit criteria :: What must be true before the phase is finished
::
## Example: the test execution phase
::vs
# + Entry: we can start when…
- The test plan and test cases are baselined
- The environment is ready and the smoke test passed
- Test data is loaded
- The build is delivered with release notes
- The developers' unit and integration test report is available
# ~ Exit: we can stop when…
- 100% of planned tests are executed
- Pass rate is at least 95% (the target is agreed per project)
- There are no open Critical or High defects
- All fixes are retested and regression passed
- Open Medium and Low defects are documented
::
## A good criterion is measurable
::table
Wording | What it is
"No open Critical defects" | [ok] a criterion: anyone can check the tracker
"The system is stable" | [bad] an opinion: everyone has their own
::
>* Ask yourself: could two different people check this and get the same answer?
## In theory and in practice
Ideally you never enter the next phase until the exit criteria of the previous one are met. In practice phases overlap because of deadlines. That is acceptable only as a **conscious decision with the risk written down**.
> "We start execution although two test cases are not reviewed yet. The risk is recorded." What is not fine is skipping the gates without noticing.
## Exam question
::ask
? Entry vs exit criteria: give one example of each.
= Entry criteria are conditions that must be met before a phase starts, e.g. the environment is ready and the smoke test has passed. Exit criteria must be true before the phase is finished, e.g. all planned tests are executed and there are no open Critical defects.
::`,
    },
    short: {
      ru: "- **Entry** — что готово до старта, **exit** — что верно в конце.\n- Критерий должен быть **измеримым**, иначе это мнение.\n- Нарушать порядок можно осознанно и с записанным риском.",
      en: "- **Entry**: what is ready before the start. **Exit**: what is true at the end.\n- A criterion must be **measurable**, otherwise it is an opinion.\n- Gates may be skipped only consciously, with the risk written down.",
    },
  },
  {
    title: { ru: "STLC в Agile: цикл за один спринт", en: "STLC in Agile: a cycle in one sprint" },
    notes: {
      ru: `Может показаться, что STLC — это про большой «водопад» на полгода. На самом деле в Scrum каждый спринт содержит все шесть фаз в уменьшенном виде.
## Спринт как маленький STLC
::steps
- Refinement :: Разбираем user stories и acceptance criteria :: Это requirement analysis
- Sprint planning :: Договариваемся, как проверим каждую story :: Это test planning
- Development :: Пишем тест-кейсы и скрипты; окружение поднимает CI :: Это test case development и environment setup
- Story done :: Сразу выполняем тесты, исправляем, перепроверяем :: Это test execution
- Review и retro :: Что нашли и что сделаем иначе :: Это test cycle closure
::
## Что меняется, а что нет
::vs
# Меняется
- Документы легче: стратегия на одну страницу и acceptance criteria в каждой story
- RTM живёт в трекере как связи story ↔ test
- **Definition of Done** работает как exit criteria для story
# Остаётся
- Понять → спланировать → спроектировать → подготовить → выполнить → сделать выводы
- Короче только цикл: две недели вместо месяцев
::
>* Story не готова, пока не прошли её тесты.
## Вопрос на экзамене
::ask
? Does the STLC still apply in Agile teams?
= Yes, but it is compressed. Every sprint contains all six phases in a small form: refinement is requirement analysis, sprint planning is test planning, and the review and retrospective are a mini closure. Documents become lighter and the Definition of Done acts as exit criteria.
::`,
      en: `The STLC may sound like a big waterfall project. In fact every Scrum sprint contains all six phases in a small form.
## A sprint as a small STLC
::steps
- Refinement :: Analyse user stories and acceptance criteria :: This is requirement analysis
- Sprint planning :: Agree how each story will be tested :: This is test planning
- Development :: Write test cases and scripts; CI provides the environment :: This is test case development and environment setup
- Story done :: Execute tests at once, fix and retest :: This is test execution
- Review and retro :: What did we find, what will we do differently :: This is test cycle closure
::
## What changes and what stays
::vs
# Changes
- Lighter documents: a one-page strategy and acceptance criteria in each story
- The RTM lives in the tracker as story ↔ test links
- The **Definition of Done** works as exit criteria for a story
# Stays the same
- Understand → plan → design → prepare → execute → learn
- Only the cycle is shorter: two weeks instead of months
::
>* A story is not done until its tests pass.
## Exam question
::ask
? Does the STLC still apply in Agile teams?
= Yes, but it is compressed. Every sprint contains all six phases in a small form: refinement is requirement analysis, sprint planning is test planning, and the review and retrospective are a mini closure. Documents become lighter and the Definition of Done acts as exit criteria.
::`,
    },
    short: {
      ru: "- Каждый спринт — маленький STLC.\n- **Definition of Done** = exit criteria для story.\n- Документы легче, логика та же.",
      en: "- Every sprint is a small STLC.\n- **Definition of Done** = exit criteria for a story.\n- Lighter documents, same logic.",
    },
  },
  {
    block: { ru: "Требования", en: "Requirements" },
    title: { ru: "Фаза 1: анализ требований", en: "Phase 1: requirement analysis" },
    notes: {
      ru: `Команда изучает требования с точки зрения тестирования: что здесь можно проверить и как. Проверять нужно и **functional** («можно оплатить картой»), и **non-functional** («страница оплаты открывается быстрее 2 секунд»).
## Шесть действий
::cards
- @flask Виды тестов :: Functional, performance, security и другие
- @target Приоритеты :: Что важнее для бизнеса и где больше риск
- @users Вопросы к stakeholders :: Аналитику, разработчикам, клиенту
- @database Окружение :: Где и на чём придётся проверять
- @robot Автоматизация :: Возможна ли она и стоит ли того
- @link RTM :: Готовим матрицу трассируемости
::
Результаты фазы: **RTM**, **automation feasibility report** (если планируется автоматизация) и список вопросов к аналитику.
>* Каждое неясное требование, найденное сейчас, — это баг, который не попадёт в код.
## Можно ли это проверить?
Требование **testable**, если по нему можно написать ожидаемый результат, который два разных тестировщика проверят одинаково.
::table
Требование | Так проверить нельзя | А так можно
Скорость | «Страница должна грузиться быстро» | Главная загружается за ≤ 2 с для 95% запросов при 500 одновременных пользователях
Удобство | «Система должна быть удобной» | Новый пользователь регистрируется за ≤ 3 минуты без помощи (usability test, 10 человек)
Безопасность | «Пароль должен быть надёжным» | 8–64 символа, минимум одна буква и одна цифра; 5 неверных попыток блокируют вход на 15 минут
::
> Третий вариант сразу даёт граничные значения из лекции 1: 7, 8, 64 и 65 символов, 4 и 5 неверных попыток.
## Попробуй сам
::ask
? «Поиск должен возвращать релевантные результаты». Как сделать это требование проверяемым?
= Нужны число и условие. Например: «При поиске по точному названию книги она стоит среди первых трёх результатов в 95% из 100 контрольных запросов».
? Make "the app should be fast" testable.
= For example: "The home screen opens in 2 seconds or less for 95% of launches on a 4G network with 500 concurrent users."
::`,
      en: `The team studies the requirements from a testing point of view: what can be tested here and how. Both kinds need tests: **functional** ("the user can pay with a card") and **non-functional** ("the payment page opens in under 2 seconds").
## Six activities
::cards
- @flask Types of tests :: Functional, performance, security and others
- @target Priorities :: What matters most to the business and where the risk is
- @users Questions to stakeholders :: Analyst, developers, client
- @database Environment :: Where and on what we will test
- @robot Automation :: Is it feasible and worth it
- @link RTM :: Prepare the traceability matrix
::
Deliverables: the **RTM**, an **automation feasibility report** (if automation is planned) and a list of questions to the analyst.
>* Every unclear requirement found now is a bug that never gets written into the code.
## Is it testable?
A requirement is **testable** if you can write an expected result that two different testers would check the same way.
::table
Requirement | Untestable | Testable
Speed | "The page should load fast" | The home page loads in ≤ 2 s for 95% of requests with 500 concurrent users
Usability | "The system should be user-friendly" | A new user completes registration in ≤ 3 minutes without help (usability test, 10 users)
Security | "The password must be secure" | 8–64 characters, at least one letter and one digit; 5 wrong attempts lock the account for 15 minutes
::
> The third version immediately gives boundary values from Lecture 1: 7, 8, 64 and 65 characters, 4 and 5 wrong attempts.
## Try it yourself
::ask
? "The search should return relevant results." How would you make it testable?
= Add a number and a condition. For example: "When searching by exact book title, the book is among the first three results in 95% of 100 control queries."
? Make "the app should be fast" testable.
= For example: "The home screen opens in 2 seconds or less for 95% of launches on a 4G network with 500 concurrent users."
::`,
    },
    short: {
      ru: "- Смотрим на требования глазами тестировщика и задаём вопросы.\n- **Testable** = два человека проверят одинаково.\n- Результат: RTM, automation feasibility report, список вопросов.",
      en: "- Read requirements with a tester's eyes and ask questions.\n- **Testable** = two people would check it the same way.\n- Deliverables: RTM, automation feasibility report, list of questions.",
    },
  },
  {
    title: { ru: "RTM: матрица трассируемости", en: "RTM: the traceability matrix" },
    notes: {
      ru: `**Requirement Traceability Matrix** связывает каждое требование с тест-кейсами, которые его проверяют. Цель: ни одно требование не осталось без теста.
## Три направления
::cards
- @arrow-right Forward :: Requirement → test cases :: Каждое ли требование проверено?
- @caret-left Backward :: Test case → requirement :: Есть ли у каждого теста причина существовать?
- @arrows-down-up Bidirectional :: В обе стороны :: Полное покрытие, нет лишних тестов, видно влияние изменений
::
## Пример: интернет-магазин
::table
Требование | Описание | Тест-кейсы | Статус
REQ-01 | Вход по почте и паролю | TC-01, TC-02, TC-03 | [ok] 3 passed
REQ-02 | Поиск товара по названию | TC-04, TC-05 | [bad] 1 failed, BUG-17
REQ-03 | Оплата банковской картой | TC-06 … TC-09 | [warn] 2 не запускали
REQ-04 | Каталог загружается за ≤ 2 с | TC-10 | [ok] passed
REQ-05 | Письмо с подтверждением заказа | нет | [bad] не покрыто
::
::stats
- 80% :: requirement coverage :: 4 требования из 5
::
Дыра с REQ-05 видна сразу. Без матрицы её первым заметил бы покупатель, который не получил письмо. А REQ-02 показывает, какое требование под угрозой: у него есть открытый баг.
## RTM живёт весь цикл
::flow
- Фаза 1 :: Создаём, вписываем требования
- Фаза 3 :: Добавляем ID тест-кейсов
- Фаза 5 :: Добавляем статусы и ID дефектов
- Фаза 6 :: Кладём в итоговый отчёт
::
## Упражнение
::table
ID | Требование или тест
REQ-A | Студент может записаться на курс
REQ-B | В записи отказывают, если курс заполнен
REQ-C | Нельзя записаться больше чем на 30 кредитов в семестр
TC-1 | Записаться на курс со свободными местами
TC-2 | Курс появился в расписании
TC-3 | Попробовать записаться на заполненный курс
TC-4 | Отменить запись
TC-5 | Сменить фото профиля
::
::ask
? У какого требования нет тестов?
= У **REQ-C**, лимит в 30 кредитов никто не проверяет. Это находка forward traceability. REQ-A закрывают TC-1 и TC-2, REQ-B закрывает TC-3.
? У каких тестов нет требования?
= У **TC-5**: фото профиля не связано ни с одним требованием. Строго говоря, и у **TC-4**: про отмену записи в списке тоже ничего нет. Это находка backward traceability: либо пропущено требование, либо тест здесь лишний.
? What is forward traceability, and what does it detect?
= It maps each requirement to the test cases that check it, and detects requirements that have no tests, i.e. coverage gaps.
::`,
      en: `The **Requirement Traceability Matrix** links every requirement to the test cases that check it. The goal: no requirement is left untested.
## Three directions
::cards
- @arrow-right Forward :: Requirement → test cases :: Is every requirement tested?
- @caret-left Backward :: Test case → requirement :: Does every test have a reason to exist?
- @arrows-down-up Bidirectional :: Both directions :: Full coverage, no extra tests, impact analysis when something changes
::
## Example: an online shop
::table
Requirement | Description | Test cases | Status
REQ-01 | Log in with e-mail and password | TC-01, TC-02, TC-03 | [ok] 3 passed
REQ-02 | Search products by name | TC-04, TC-05 | [bad] 1 failed, BUG-17
REQ-03 | Checkout with a bank card | TC-06 … TC-09 | [warn] 2 not run
REQ-04 | Catalogue loads in ≤ 2 s | TC-10 | [ok] passed
REQ-05 | Order confirmation e-mail | none | [bad] not covered
::
::stats
- 80% :: requirement coverage :: 4 of 5 requirements
::
The REQ-05 gap is visible at once. Without the matrix, the first to notice would be a customer who never got an e-mail. REQ-02 shows which requirement is at risk: it has an open bug.
## The RTM lives through the whole cycle
::flow
- Phase 1 :: Create it, list the requirements
- Phase 3 :: Add test case IDs
- Phase 5 :: Add statuses and defect IDs
- Phase 6 :: Include it in the final report
::
## Exercise
::table
ID | Requirement or test
REQ-A | A student can register for a course
REQ-B | Registration is refused when the course is full
REQ-C | No more than 30 credits per semester
TC-1 | Register for a course with free seats
TC-2 | The registered course appears in the schedule
TC-3 | Try to register for a full course
TC-4 | Cancel a registration
TC-5 | Change the profile photo
::
::ask
? Which requirement has no tests?
= **REQ-C**: nobody checks the 30-credit limit. This is a forward traceability finding. REQ-A is covered by TC-1 and TC-2, REQ-B by TC-3.
? Which tests have no requirement?
= **TC-5**: the profile photo does not trace to any requirement. Strictly, neither does **TC-4**: the list says nothing about cancelling. This is a backward traceability finding: either a requirement is missing or the test does not belong here.
? What is forward traceability, and what does it detect?
= It maps each requirement to the test cases that check it, and detects requirements that have no tests, i.e. coverage gaps.
::`,
    },
    short: {
      ru: "- **RTM** связывает требования и тесты.\n- **Forward** ищет требования без тестов, **backward** ищет тесты без требований.\n- Requirement coverage = требования с тестами / все требования.",
      en: "- The **RTM** links requirements and tests.\n- **Forward** finds requirements without tests, **backward** finds tests without requirements.\n- Requirement coverage = requirements with tests / all requirements.",
    },
  },
  {
    block: { ru: "План и подготовка", en: "Planning and preparation" },
    title: { ru: "Фаза 2: test plan", en: "Phase 2: the test plan" },
    notes: {
      ru: `Планирует senior QA или test lead сразу после анализа требований. Он решает, какой будет стратегия, сколько это займёт и сколько стоит, где тестировать, какие есть ограничения и сроки.
## Пять действий
- Подготовить **test plan** или strategy document.
- Выбрать инструменты: для тест-кейсов, автоматизации, багов.
- Оценить трудозатраты (**effort estimation**).
- Распределить людей, роли и ответственность.
- Понять, чему команду нужно **обучить**. Никто не делал нагрузочных тестов? Значит, кто-то сначала учит JMeter.
Результаты фазы: утверждённый **test plan** и **effort estimation**.
## Что внутри test plan
::cards
- @crosshair Scope :: Что входит и что **не входит**
- @path Approach :: Уровни, виды, техники, автоматизация
- @sign-out Entry / exit criteria :: Когда начинаем и когда останавливаемся
- @users Resources & roles :: Кто что делает
- @wrench Environment & tools :: Где и чем проверяем
- @calendar-blank Schedule :: Этапы и сроки
- @warning Risks :: Что может пойти не так и что делать
- @file-text Deliverables :: Какие документы выпустим
::
Структура взята из **IEEE 829**, сейчас его заменил **ISO/IEC/IEEE 29119-3**. Шаблоны у компаний разные, а содержание почти всегда такое.
>* Test plan отвечает на вопросы: что, как, кто, когда, чем и что может пойти не так.
## Зачем писать «out of scope»
Это защищает команду. Если что-то явно вынесли за рамки и оно сломалось на проде, никто не скажет «тестировщики пропустили»: это было осознанное записанное решение.
> Риск: тестовый сервер платёжного провайдера может быть недоступен. Мера: используем mock.
## Вопрос на экзамене
::ask
? What does a test plan contain?
= Scope (in and out), approach, entry and exit criteria, resources and roles, environment and tools, schedule, risks with mitigation, and deliverables.
? Why is the "out of scope" section important?
= It documents a conscious decision about what will not be tested, so everyone knows the limits and the team is protected if something outside the scope fails.
::`,
      en: `A senior QA or test lead does the planning right after requirement analysis. They decide on the strategy, effort, cost, environment, limitations and schedule.
## Five activities
- Prepare the **test plan** or strategy document.
- Select tools: test management, automation, bug tracking.
- Estimate the effort (**effort estimation**).
- Plan people, roles and responsibilities.
- Identify **training needs**. Nobody has done load testing? Then someone learns JMeter first.
Deliverables: an approved **test plan** and an **effort estimation**.
## What goes into a test plan
::cards
- @crosshair Scope :: What is in and what is **out**
- @path Approach :: Levels, types, techniques, automation
- @sign-out Entry / exit criteria :: When we start and when we stop
- @users Resources & roles :: Who does what
- @wrench Environment & tools :: Where and with what we test
- @calendar-blank Schedule :: Milestones and deadlines
- @warning Risks :: What can go wrong, and mitigation
- @file-text Deliverables :: Documents the team will produce
::
The structure comes from **IEEE 829**, now replaced by **ISO/IEC/IEEE 29119-3**. Company templates differ, the content is nearly always this.
>* A test plan answers: what, how, who, when, with what, and what can go wrong.
## Why write "out of scope"
It protects the team. If something was explicitly out of scope and it breaks in production, nobody can say "the testers missed it": it was a conscious, documented decision.
> Risk: the payment provider's test server may be unavailable. Mitigation: use a mock.
## Exam question
::ask
? What does a test plan contain?
= Scope (in and out), approach, entry and exit criteria, resources and roles, environment and tools, schedule, risks with mitigation, and deliverables.
? Why is the "out of scope" section important?
= It documents a conscious decision about what will not be tested, so everyone knows the limits and the team is protected if something outside the scope fails.
::`,
    },
    short: {
      ru: "- Планирует senior QA / test lead.\n- Восемь разделов: scope, approach, criteria, roles, environment, schedule, risks, deliverables.\n- **Out of scope** пишут обязательно.",
      en: "- Done by a senior QA / test lead.\n- Eight sections: scope, approach, criteria, roles, environment, schedule, risks, deliverables.\n- Always write what is **out of scope**.",
    },
  },
  {
    title: { ru: "Риск и оценка трудозатрат", en: "Risk and effort estimation" },
    notes: {
      ru: `## Risk-based testing: что проверять первым
Проверить всё невозможно, а время всегда заканчивается. Поэтому порядок задаёт риск.
>* **Risk = likelihood × impact**: вероятность сбоя, умноженная на последствия.
::vs
# Likelihood растёт, если
- Код новый или сложный
- Новая команда или технология
- Много изменений
# Impact растёт, если
- Речь о деньгах
- Есть юридические последствия или угроза безопасности людей
- Пострадает много пользователей
::
::fig risk
- **Высокий риск**: тестируем первым и глубже всего, regression автоматизируем.
- **Низкий риск**: лёгкая проверка, первый кандидат на вычёркивание.
Оплата в углу, потому что провайдер новый и это деньги. Вход — стандартная библиотека, сломается вряд ли, но последствия тяжёлые.
## Как оценить, сколько займёт тестирование
- **Work breakdown structure**: дробим работу на мелкие задачи и оцениваем каждую.
- **Three-point (PERT)**: три оценки вместо одной и взвешенное среднее.
- **Expert judgement / Wideband Delphi**: эксперты оценивают независимо, обсуждают расхождения и повторяют.
- **Historical data**: берём соотношения прошлых проектов, например тестирование занимало 40% от разработки.
## Three-point estimate
::code
E  = (O + 4M + P) / 6      оценка
SD = (P - O) / 6           разброс
::
Модуль оплаты со слайда: O = 4, M = 6, P = 14 дней. Подвигай числа.
::fig pert
Ответ **7**, а не «вероятные» 6: пессимистичный риск тянет оценку вверх. Обещать стоит примерно **9 дней**, то есть E + 1 SD.
## Вопрос на экзамене
::ask
? Three-point estimate: O = 3, M = 5, P = 13 days. E = ?
= E = (3 + 4 × 5 + 13) / 6 = 36 / 6 = 6 days.
? How does risk-based testing decide what to test first?
= Risk is the likelihood of failure multiplied by its impact. High-risk features are tested first and deepest and their regression is automated; low-risk ones get light checks and are the first to be dropped when time runs out.
::`,
      en: `## Risk-based testing: what to test first
You cannot test everything, and time always runs out. So risk sets the order.
>* **Risk = likelihood × impact**: how probable a failure is, multiplied by how bad it would be.
::vs
# Likelihood grows with
- New or complex code
- A new team or technology
- Many changes
# Impact grows with
- Money involved
- Legal or safety issues
- Many affected users
::
::fig risk
- **High risk**: test first and deepest, automate regression.
- **Low risk**: light checks, first to drop.
Payment is in the corner because the provider is new and it is money. Login is a standard library: unlikely to fail, but the consequences are serious.
## How to estimate testing effort
- **Work breakdown structure**: split testing into small tasks and estimate each one.
- **Three-point (PERT)**: three estimates instead of one and a weighted average.
- **Expert judgement / Wideband Delphi**: experts estimate independently, discuss the differences and repeat.
- **Historical data**: use ratios from past projects, e.g. testing took 40% of development effort.
## Three-point estimate
::code
E  = (O + 4M + P) / 6      estimate
SD = (P - O) / 6           spread
::
The checkout module from the slide: O = 4, M = 6, P = 14 days. Try other numbers.
::fig pert
The answer is **7**, not the "most likely" 6: the pessimistic risk pulls it up. A safe commitment is about **9 days**, that is E + 1 SD.
## Exam question
::ask
? Three-point estimate: O = 3, M = 5, P = 13 days. E = ?
= E = (3 + 4 × 5 + 13) / 6 = 36 / 6 = 6 days.
? How does risk-based testing decide what to test first?
= Risk is the likelihood of failure multiplied by its impact. High-risk features are tested first and deepest and their regression is automated; low-risk ones get light checks and are the first to be dropped when time runs out.
::`,
    },
    short: {
      ru: "- **Risk = likelihood × impact**.\n- **E = (O + 4M + P) / 6**, **SD = (P − O) / 6**.\n- Обещаем E + 1 SD, а не самое вероятное число.",
      en: "- **Risk = likelihood × impact**.\n- **E = (O + 4M + P) / 6**, **SD = (P − O) / 6**.\n- Commit to E + 1 SD, not to the most likely number.",
    },
  },
  {
    title: { ru: "Фазы 3 и 4: тест-кейсы и окружение", en: "Phases 3 and 4: test cases and environment" },
    notes: {
      ru: `## Фаза 3: test case development
::flow
- Данные :: Какие значения понадобятся
- Тест-кейсы и скрипты :: Пишем
- Review :: Смотрит другой человек
- Baseline :: Утверждаем и замораживаем
::
После **baseline** тест-кейс становится официальной версией, и менять его можно только через контролируемую процедуру. В RTM вписывают ID тест-кейсов.
>* Зачем ревью? В тест-кейсе тоже бывает баг: неверный ожидаемый результат пропустит сломанную функцию.
## Хороший тест-кейс
::table
Поле | Значение
ID и название | TC-06 · Оплата действующей картой
Требование | REQ-03 Оплата банковской картой
Preconditions | Пользователь вошёл; в корзине 1 книга за 4 500 ₸
Test data | Тестовая карта 4111 1111 1111 1111, срок 12/30, CVV 123
Steps | 1) открыть корзину 2) нажать Checkout 3) ввести данные карты 4) нажать Pay
Expected result | Страница «Payment successful» с номером заказа; в истории у заказа статус Paid
Priority | High
::
>! Плохая версия: «Проверить, что оплата работает». Нет данных, шагов и ожидаемого результата, поэтому нельзя договориться, пройден тест или нет.
Такой тест-кейс почти построчно превращается в автотест: на лекции 3 это пригодится для Selenium.
## Фаза 4: test environment setup
**Test environment** — это софт, железо, сеть и данные, на которых проверяют продукт. Тест хорош ровно настолько, насколько хорошо окружение.
::flow
- Development :: Работают разработчики
- Test / QA :: Здесь проходит большинство тестов
- Staging :: Копия прода для последних проверок
- Production :: Настоящие пользователи
::
- Окружение часто готовят разработчики или DevOps, но **QA всегда проверяет готовность smoke-тестом** и принимает или отклоняет билд.
- Staging нужен, потому что многие баги видны только с настройками, объёмом данных и инфраструктурой как на проде.
## Вопрос на экзамене
::ask
? What fields does a well-written test case have?
= A unique ID and title, a link to the requirement, preconditions, test data, numbered steps, a concrete expected result and a priority.
? Why do we need staging if we already have a test environment?
= Staging is as close to production as possible. Many defects appear only with production-like configuration, data volume or infrastructure.
::`,
      en: `## Phase 3: test case development
::flow
- Test data :: Which values are needed
- Test cases and scripts :: Write them
- Review :: Another person looks
- Baseline :: Approve and freeze
::
After the **baseline** a test case is the official version and can change only through a controlled process. Test case IDs go into the RTM.
>* Why review? A test case can have bugs too: a wrong expected result lets a broken feature pass.
## A well-written test case
::table
Field | Value
ID and title | TC-06 · Checkout with a valid bank card
Requirement | REQ-03 Checkout with a bank card
Preconditions | The user is logged in; the cart contains 1 book, 4 500 ₸
Test data | Sandbox card 4111 1111 1111 1111, expiry 12/30, CVV 123
Steps | 1) open the cart 2) click Checkout 3) enter the card data 4) click Pay
Expected result | "Payment successful" page with an order number; the order is Paid in the history
Priority | High
::
>! The bad version: "Check that payment works". No data, no steps, no expected result, so there is no way to agree on pass or fail.
A test case like this converts almost line by line into an automated test, which will help with Selenium in Lecture 3.
## Phase 4: test environment setup
The **test environment** is the software, hardware, network and data under which the product is tested. A test is only as good as its environment.
::flow
- Development :: Developers work here
- Test / QA :: Most testing happens here
- Staging :: A copy of production for final checks
- Production :: Real users
::
- The environment is often provided by developers or DevOps, but **QA always checks readiness with a smoke test** and accepts or rejects the build.
- Staging is needed because many bugs appear only with production-like configuration, data volume or infrastructure.
## Exam question
::ask
? What fields does a well-written test case have?
= A unique ID and title, a link to the requirement, preconditions, test data, numbered steps, a concrete expected result and a priority.
? Why do we need staging if we already have a test environment?
= Staging is as close to production as possible. Many defects appear only with production-like configuration, data volume or infrastructure.
::`,
    },
    short: {
      ru: "- Данные → тест-кейсы → review → **baseline**.\n- Главное в тест-кейсе — конкретный expected result.\n- Окружение QA принимает **smoke-тестом**.",
      en: "- Data → test cases → review → **baseline**.\n- The key part of a test case is a concrete expected result.\n- QA accepts the environment with a **smoke test**.",
    },
  },
  {
    block: { ru: "Выполнение и отчёт", en: "Execution and reporting" },
    title: { ru: "Фаза 5: выполнение тестов", en: "Phase 5: test execution" },
    notes: {
      ru: `## Цикл выполнения
::steps
- Execute test :: Запускаем тест по плану. Прошёл: ставим Passed и берём следующий
- Log defect :: Не прошёл: заводим баг-репорт и связываем его с тест-кейсом в RTM
- Developer fixes :: Разработчик исправляет, приходит новый билд
- Retest the fix :: Повторяем упавший тест: исправлен ли **этот** баг?
- Regression :: Проверяем соседнее: не сломал ли фикс **что-то ещё**? Дальше снова первый шаг
::
Каждый дефект ведут до закрытия. Результаты фазы: RTM со статусами, тест-кейсы с результатами, defect reports.
## Пять статусов
::table
Статус | Что значит
[ok] Passed | Фактический результат совпал с ожидаемым
[bad] Failed | Не совпал; к тесту привязан дефект
[warn] Blocked | Запустить нельзя: сломано что-то другое
Not run | Запланирован, но ещё не запускали
Skipped / N/A | Исключён из этого цикла, причина записана
::
>* **Failed** нашёл проблему в том, что проверяет. **Blocked** ещё ничего не проверил, он ждёт.
> Вход сломан, поэтому оплату проверить нельзя. Тест входа Failed, тест оплаты Blocked.
## Где мы сейчас
::fig status
Выпускать рано: 18 тестов не запускали, 6 заблокированы, а 12 упавших нужно разобрать по severity.
## Вопрос на экзамене
::ask
? Failed vs blocked test: what is the difference?
= A failed test was executed and its actual result differs from the expected one, so a defect is linked to it. A blocked test could not be executed because something else is broken; it has not checked anything yet.
? Retesting vs regression testing?
= Retesting repeats the failed test to confirm that this bug is fixed. Regression testing checks that the fix did not break anything else.
::`,
      en: `## The execution loop
::steps
- Execute test :: Run the test as planned. It passes: mark it Passed and take the next one
- Log defect :: It fails: write a bug report and link it to the test case in the RTM
- Developer fixes :: The developer fixes it and a new build arrives
- Retest the fix :: Repeat the failed test: is **this** bug fixed?
- Regression :: Check the neighbours: did the fix break **anything else**? Then back to step one
::
Every defect is tracked to closure. Deliverables: the RTM with statuses, test cases with results, defect reports.
## Five statuses
::table
Status | Meaning
[ok] Passed | The actual result matches the expected one
[bad] Failed | It does not match; a defect is linked
[warn] Blocked | Cannot run: something else is broken
Not run | Planned but not executed yet
Skipped / N/A | Excluded from this cycle, with a reason
::
>* A **failed** test found a problem in what it checks. A **blocked** test has not checked anything yet, it is waiting.
> Login is broken, so payment cannot be tested. The login test is Failed, the payment test is Blocked.
## Where are we now
::fig status
Too early to release: 18 tests have not been run, 6 are blocked, and the 12 failures must be reviewed by severity.
## Exam question
::ask
? Failed vs blocked test: what is the difference?
= A failed test was executed and its actual result differs from the expected one, so a defect is linked to it. A blocked test could not be executed because something else is broken; it has not checked anything yet.
? Retesting vs regression testing?
= Retesting repeats the failed test to confirm that this bug is fixed. Regression testing checks that the fix did not break anything else.
::`,
    },
    short: {
      ru: "- Execute → log defect → fix → **retest** → **regression**.\n- Статусы: Passed, Failed, Blocked, Not run, Skipped.\n- **Blocked** не равно Failed: тест ещё ничего не проверил.",
      en: "- Execute → log defect → fix → **retest** → **regression**.\n- Statuses: Passed, Failed, Blocked, Not run, Skipped.\n- **Blocked** is not Failed: the test has not checked anything yet.",
    },
  },
  {
    title: { ru: "Фаза 6: закрытие, метрики и отчёт", en: "Phase 6: closure, metrics and report" },
    notes: {
      ru: `Тесты выполнены. Команда оценивает, завершён ли цикл, по времени, покрытию, стоимости, качеству и целям бизнеса, считает метрики, разбирает дефекты и записывает уроки.
>! Чаще всего пропускают **lessons learned**. Команда, которая не оглядывается назад, повторяет те же ошибки каждый цикл.
## Где живут дефекты
::fig defects
- В Payment больше всего дефектов, и половина из них Critical / High. Матрица рисков это предсказала.
- В Search дефектов тоже много, но в основном Low: это косметика.
**Выводы на следующий цикл**: больше unit- и integration-тестов для оплаты, чек-лист для ревью её кода, отдельный просмотр интерфейса поиска.
## Четыре метрики
::table
Метрика | Формула | Пример | На что отвечает
Execution progress | executed / planned | 102 / 120 = **85%** | Далеко ли мы продвинулись
Pass rate | passed / **executed** | 84 / 102 ≈ **82%** | Как выглядит билд
Defect density | defects / KLOC | 30 / 15 = **2 на KLOC** | Какой модуль хуже, если они разного размера
DRE | до релиза / (до + после) | 95 / (95 + 5) = **95%** | Как сработало само тестирование
::
**KLOC** — тысяча строк кода. **DRE** — defect removal efficiency.
>* Одна метрика врёт: 100% pass rate при 10% выполнения ничего не значит. Смотри на все вместе и на динамику по билдам.
>! В примере со слайда 102 «выполненных» — это 84 passed + 12 failed + 6 blocked. Но заблокированный тест ничего не проверил. Если считать только запущенные, выйдет 96 / 120 = 80% и 84 / 96 = 87,5%. На экзамене держись чисел лекции, а в проекте договоритесь о правиле заранее.
## Test summary report
Документ, по которому принимают решение. Часто читают только первую страницу.
::stats
- 120 :: test cases :: Release 2.3
- 98% :: executed
- 94% :: passed
- 0 :: open Critical / High
::
**Recommendation: GO**, известны 2 дефекта Medium, обходные пути описаны в release notes.
- Что проверяли, что нет и почему.
- Результаты, дефекты по severity, метрики и их динамика.
- Оставшиеся риски и ясная рекомендация: **go / no-go**.
>* Решение о релизе принимает бизнес. QA даёт факты и рекомендацию.
## Вопрос на экзамене
::ask
? Critical defects: zero, but only 70% of tests executed. What would you recommend?
= No-go, or go only with an explicitly accepted risk. 30% of the tests have not been run, so "zero critical" describes only the part that was checked. Finish the high-risk tests first.
? What does DRE measure?
= Defect removal efficiency is the share of all defects that were found before release. It measures how effective the testing itself was.
::`,
      en: `The tests are done. The team evaluates completion by time, coverage, cost, quality and business objectives, calculates metrics, analyses defects and records lessons.
>! The most skipped step is **lessons learned**. A team that never looks back repeats the same mistakes every cycle.
## Where the defects live
::fig defects
- Payment has the most defects and half of them are Critical / High. The risk matrix predicted it.
- Search has many defects too, but mostly Low: cosmetic issues.
**Lessons for the next cycle**: more unit and integration tests for payment, a code review checklist for it, a separate UI review of search.
## Four metrics
::table
Metric | Formula | Example | Question it answers
Execution progress | executed / planned | 102 / 120 = **85%** | How far are we
Pass rate | passed / **executed** | 84 / 102 ≈ **82%** | How good does the build look
Defect density | defects / KLOC | 30 / 15 = **2 per KLOC** | Which module is worse when sizes differ
DRE | before release / (before + after) | 95 / (95 + 5) = **95%** | How well testing itself worked
::
**KLOC** is a thousand lines of code. **DRE** is defect removal efficiency.
>* One metric alone lies: a 100% pass rate with 10% execution means nothing. Read them together and watch the trend across builds.
>! In the slide's example the 102 "executed" tests are 84 passed + 12 failed + 6 blocked. But a blocked test has checked nothing. Counting only tests that really ran gives 96 / 120 = 80% and 84 / 96 = 87.5%. In the exam use the lecture's numbers; in a project agree on the rule first.
## The test summary report
The decision document. Often only the first page is read.
::stats
- 120 :: test cases :: Release 2.3
- 98% :: executed
- 94% :: passed
- 0 :: open Critical / High
::
**Recommendation: GO** with 2 known Medium defects, workarounds in the release notes.
- What was tested, what was not, and why.
- Results, defects by severity, metrics and their trend.
- Remaining risks and a clear recommendation: **go / no-go**.
>* The business decides on the release. QA provides facts and a recommendation.
## Exam question
::ask
? Critical defects: zero, but only 70% of tests executed. What would you recommend?
= No-go, or go only with an explicitly accepted risk. 30% of the tests have not been run, so "zero critical" describes only the part that was checked. Finish the high-risk tests first.
? What does DRE measure?
= Defect removal efficiency is the share of all defects that were found before release. It measures how effective the testing itself was.
::`,
    },
    short: {
      ru: "- Progress = executed / planned; **pass rate = passed / executed**.\n- Density = defects / KLOC; **DRE** = до релиза / все дефекты.\n- QA рекомендует go / no-go, решает бизнес.",
      en: "- Progress = executed / planned; **pass rate = passed / executed**.\n- Density = defects / KLOC; **DRE** = before release / all defects.\n- QA recommends go / no-go, the business decides.",
    },
  },
  {
    title: { ru: "Весь STLC в одной таблице", en: "The whole STLC in one table" },
    notes: {
      ru: `Результат одной фазы — это entry criteria следующей. Если звено выпало, следующая фаза стоит на слабом основании.
## Фазы 1–3
::table
Фаза | Entry | Действия | Exit | Deliverables
Requirement analysis | Требования, acceptance criteria, описание архитектуры | Виды тестов, приоритеты, вопросы, окружение, automation feasibility, RTM | RTM и отчёт об автоматизации подписаны | RTM, automation feasibility report
Test planning | Требования, RTM, отчёт об автоматизации | Подход, test plan, инструменты, оценка, роли, обучение | Test plan утверждён, оценка подписана | Test plan, effort estimation
Test case development | Утверждённый test plan, RTM, требования | Тест-кейсы и скрипты, ревью, baseline, данные | Тест-кейсы и данные проверены и утверждены | Test cases, scripts, test data
::
## Фазы 4–6
::table
Фаза | Entry | Действия | Exit | Deliverables
Environment setup | Архитектура системы, план окружения | Список железа и софта, настройка, данные, smoke test | Окружение работает, данные готовы, smoke пройден | Готовое окружение, результаты smoke
Test execution | Утверждённые RTM, план и тест-кейсы; окружение; отчёт о unit- и integration-тестах | Запуск, дефекты, связь с RTM, retest, regression | Все запланированные тесты выполнены, дефекты доведены до закрытия | RTM со статусами, тест-кейсы с результатами, defect reports
Test cycle closure | Тестирование завершено, есть результаты и журнал дефектов | Метрики, распределение дефектов, уроки, отчёт | Closure report подписан клиентом | Closure report, метрики
::
>* Не зубри дословно. Держи в голове цепочку: RTM нужна плану, план нужен тест-кейсам, smoke нужен выполнению, журнал дефектов нужен закрытию.
## Проверь себя
::ask
? Какой документ первой фазы нужен, чтобы начать планирование?
= **RTM**, вместе с требованиями и отчётом о возможности автоматизации.
? Что формально завершает цикл тестирования?
= **Test closure report**, подписанный клиентом.
::`,
      en: `The deliverables of one phase are the entry criteria of the next. If a link is missing, the next phase starts on a weak foundation.
## Phases 1–3
::table
Phase | Entry | Activities | Exit | Deliverables
Requirement analysis | Requirements, acceptance criteria, architecture document | Test types, priorities, questions, environment, automation feasibility, RTM | RTM and feasibility report signed off | RTM, automation feasibility report
Test planning | Requirements, RTM, feasibility report | Approach, test plan, tools, estimation, roles, training | Test plan approved, estimation signed off | Test plan, effort estimation
Test case development | Approved test plan, RTM, requirements | Test cases and scripts, review, baseline, data | Test cases and data reviewed and baselined | Test cases, scripts, test data
::
## Phases 4–6
::table
Phase | Entry | Activities | Exit | Deliverables
Environment setup | System architecture, environment set-up plan | Hardware and software list, set-up, data, smoke test | Environment works, data ready, smoke test passed | Ready environment, smoke test results
Test execution | Baselined RTM, plan and test cases; environment; unit and integration report | Run tests, log defects, map to RTM, retest, regression | All planned tests executed, defects tracked to closure | RTM with statuses, updated test cases, defect reports
Test cycle closure | Testing completed, results and defect logs available | Metrics, defect distribution, lessons, report | Closure report signed off by the client | Closure report, metrics
::
>* Do not memorise it word by word. Keep the chain in mind: the plan needs the RTM, test cases need the plan, execution needs the smoke test, closure needs the defect logs.
## Check yourself
::ask
? Which phase 1 document is needed to start planning?
= The **RTM**, together with the requirements and the automation feasibility report.
? What formally ends the test cycle?
= The **test closure report** signed off by the client.
::`,
    },
    short: {
      ru: "- Deliverables одной фазы = entry criteria следующей.\n- Цепочка: RTM → test plan → test cases → smoke → результаты → closure report.",
      en: "- Deliverables of one phase = entry criteria of the next.\n- The chain: RTM → test plan → test cases → smoke → results → closure report.",
    },
  },
];

export const QUESTIONS: Question[] = [
  { q: "Команда говорит: «Кода ещё нет, тестировать нечего». Что ответить по лекции?", options: ["Верно, STLC начинается вместе с первым билдом", "Тестирование начинается, как только есть требования: их уже можно проверять", "Можно начинать, но только с автоматизации", "Начинать стоит после утверждения дизайна"], answer: 1,
    why: "Это shift-left: проверка требований и есть первая и самая дешёвая работа тестировщика.",
    wrong: ["С билдом начинается только пятая фаза, выполнение тестов.", null, "Автоматизировать без требований и тест-кейсов ещё нечего.", "Анализ требований идёт раньше дизайна, параллельно с их написанием."] },
  { q: "Какой порядок фаз STLC верный?", options: ["Planning → Requirement analysis → Environment setup → Test cases → Execution → Closure", "Requirement analysis → Test cases → Planning → Execution → Environment setup → Closure", "Requirement analysis → Planning → Test case development → Environment setup → Execution → Closure", "Requirement analysis → Planning → Environment setup → Execution → Test case development → Closure"], answer: 2,
    why: "Сначала понимаем требования, затем планируем, пишем тест-кейсы, готовим окружение, выполняем и закрываем цикл.",
    wrong: ["План строят на требованиях и RTM, поэтому анализ идёт первым.", "Тест-кейсы пишут по утверждённому плану, а окружение нужно до выполнения.", null, "Нельзя выполнять тест-кейсы, которые ещё не написаны."] },
  { q: "Какие две фазы STLC обычно идут одновременно?", options: ["Test case development и environment setup", "Requirement analysis и test execution", "Test planning и test cycle closure", "Test execution и test cycle closure"], answer: 0,
    why: "Ими заняты разные люди: одни пишут тест-кейсы, другие готовят окружение.",
    wrong: [null, "Между ними три фазы, которые дают всё нужное для запуска.", "План открывает работу, закрытие подводит её итог.", "Закрытию нужны результаты уже завершённого выполнения."] },
  { q: "Какой из критериев сформулирован правильно?", options: ["Система достаточно стабильна для релиза", "Тестировщики уверены в качестве билда", "Основные функции работают хорошо", "Нет открытых дефектов Critical и High"], answer: 3,
    why: "Его можно измерить: любой откроет баг-трекер и получит тот же ответ.",
    wrong: ["«Достаточно стабильна» каждый понимает по-своему.", "Уверенность нельзя проверить.", "Неясно, какие функции основные и что значит «хорошо».", null] },
  { q: "«Smoke test нового билда пройден». Для фазы test execution это…", options: ["Exit criterion", "Entry criterion", "Deliverable", "Метрика"], answer: 1,
    why: "Это условие, без которого начинать выполнение нельзя.",
    wrong: ["Exit criteria говорят о конце фазы, например «все тесты выполнены».", null, "Результаты smoke — deliverable предыдущей фазы, environment setup.", "Метрика — это число, например pass rate."] },
  { q: "Дедлайн горит, и команда начинает выполнение, хотя два тест-кейса не прошли ревью. Когда это допустимо?", options: ["Никогда: порядок фаз нарушать нельзя", "Всегда: в реальных проектах критерии формальны", "Если решение осознанное и риск записан", "Если тест-кейсы писал опытный тестировщик"], answer: 2,
    why: "Фазы могут накладываться, но это должно быть решение, а не случайность.",
    wrong: ["В идеальном мире да, но на практике фазы накладываются.", "Тогда критерии теряют смысл, и риск никто не видит.", null, "Опыт автора не заменяет ревью: ошибка в ожидаемом результате бывает у всех."] },
  { q: "Что в Scrum играет роль exit criteria для отдельной story?", options: ["Definition of Done", "Product backlog", "Sprint planning", "Burndown chart"], answer: 0,
    why: "Story не готова, пока не выполнено всё из Definition of Done, включая её тесты.",
    wrong: [null, "Это список будущей работы.", "Это встреча, на которой планируют спринт, в том числе проверку.", "График показывает остаток работы, а не готовность story."] },
  { q: "Какое требование можно проверить без уточнений?", options: ["Интерфейс должен быть интуитивно понятным", "Поиск должен возвращать релевантные результаты", "Отчёт должен формироваться достаточно быстро", "Отчёт за месяц формируется за ≤ 5 с для 95% запросов при 100 пользователях"], answer: 3,
    why: "Есть число, условие и доля запросов: два тестировщика получат один вердикт.",
    wrong: ["«Интуитивно» — мнение. Нужна измеримая задача, как «регистрация за 3 минуты без помощи».", "Не сказано, что считать релевантным.", "«Достаточно» каждый понимает по-своему.", null] },
  { q: "В RTM у требования REQ-05 пустая колонка с тест-кейсами. Какая трассируемость это обнаружила?", options: ["Backward: от теста к требованию", "Forward: от требования к тестам", "Ни одна: RTM показывает только дефекты", "Backward и forward одновременно"], answer: 1,
    why: "Forward отвечает на вопрос, каждое ли требование проверено.",
    wrong: ["Backward ищет тесты, у которых нет требования.", null, "Связь с дефектами — лишь дополнение, главное в RTM — покрытие требований.", "Здесь идём только от требования к тестам."] },
  { q: "Тест «Сменить фото профиля» не связан ни с одним требованием. Что это значит?", options: ["Тест автоматически получает статус Failed", "Покрытие требований выше 100%", "Либо пропущено требование, либо тест здесь лишний", "Нужно поднять приоритет этого теста"], answer: 2,
    why: "Это находка backward traceability, и её нужно разобрать.",
    wrong: ["Статус зависит от результата запуска, а не от связи с требованием.", "Покрытие считают по требованиям, выше 100% оно не бывает.", null, "Сначала нужно понять, зачем он вообще нужен."] },
  { q: "В проекте 20 требований, тест-кейсы есть у 17. Чему равно requirement coverage?", options: ["85%", "17%", "15%", "118%"], answer: 0,
    why: "17 / 20 = 0,85.",
    wrong: [null, "17 — это число требований, а не доля.", "15% — это доля непокрытых требований: 3 из 20.", "Делить нужно покрытые требования на все, а не наоборот."] },
  { q: "Зачем в test plan пишут раздел out of scope?", options: ["Чтобы сократить объём документа", "Чтобы записать осознанное решение, что не проверяем", "Чтобы перечислить функции с найденными дефектами", "Чтобы передать эти проверки в следующую фазу"], answer: 1,
    why: "Границы видны всем заранее, и никто не скажет, что тестировщики это пропустили.",
    wrong: ["Раздел добавляют ради ясности, а не ради объёма.", null, "Дефекты живут в баг-трекере и отчёте.", "Out of scope не проверяют в этом цикле вообще."] },
  { q: "Новый платёжный провайдер, деньги клиентов. Куда поставить оплату в матрице рисков?", options: ["Низкая вероятность, высокие последствия", "Высокая вероятность, низкие последствия", "Низкая вероятность, низкие последствия", "Высокая вероятность, высокие последствия"], answer: 3,
    why: "Новая технология повышает likelihood, деньги повышают impact. Такое тестируют первым и глубже всего.",
    wrong: ["Так выглядит вход через стандартную библиотеку. Здесь провайдер новый.", "Потеря денег — тяжёлые последствия.", "Так выглядит смена фото профиля.", null] },
  { q: "O = 2, M = 5, P = 14 дней. Чему равно E по three-point?", options: ["5 дней", "7 дней", "6 дней", "21 день"], answer: 2,
    why: "(2 + 4 × 5 + 14) / 6 = 36 / 6 = 6.",
    wrong: ["5 — это most likely, без учёта пессимистичного риска.", "7 — это простое среднее (2 + 5 + 14) / 3, а нужно взвешенное.", null, "21 — это сумма трёх оценок."] },
  { q: "Зачем ревьюировать тест-кейсы?", options: ["Неверный ожидаемый результат пропустит сломанную функцию", "Без ревью тест нельзя автоматизировать", "Ревью заменяет выполнение теста", "Чтобы сократить число требований"], answer: 0,
    why: "В тест-кейсе тоже бывает ошибка, и вторая пара глаз её заметит.",
    wrong: [null, "Технически можно, просто автоматизируется и ошибка.", "Ревью смотрит на текст, а не на поведение программы.", "Ревью тестов требования не меняет."] },
  { q: "Окружение подготовил DevOps. Что всё равно обязана сделать команда QA?", options: ["Настроить окружение заново своими силами", "Выполнить полную регрессию до приёмки", "Подождать отчёта от разработчиков", "Проверить готовность smoke-тестом и принять или отклонить билд"], answer: 3,
    why: "Кто бы ни готовил окружение, его готовность проверяет QA.",
    wrong: ["Дублировать чужую работу не нужно.", "Полная регрессия идёт в фазе выполнения, для приёмки она слишком долгая.", "Отчёт полезен, но собственную проверку не заменяет.", null] },
  { q: "Вход в систему сломан, поэтому тест оплаты запустить нельзя. Какой статус у теста оплаты?", options: ["Failed", "Blocked", "Not run", "Skipped"], answer: 1,
    why: "Тест ничего не проверил: ему мешает другая поломка.",
    wrong: ["Failed ставят, когда тест выполнен и результат не совпал с ожидаемым.", null, "Not run — до теста просто не дошла очередь.", "Skipped — тест намеренно исключили из цикла."] },
  { q: "Запланировано 200 тестов, выполнено 150, прошло 120. Чему равен pass rate?", options: ["60%", "75%", "80%", "125%"], answer: 2,
    why: "Pass rate = passed / executed = 120 / 150 = 80%.",
    wrong: ["60% = 120 / 200: делить нужно на выполненные, а не на запланированные.", "75% = 150 / 200, это execution progress.", null, "Это 150 / 120: числитель и знаменатель перепутаны."] },
  { q: "До релиза нашли 45 дефектов, после релиза пользователи нашли ещё 5. Чему равен DRE?", options: ["90%", "89%", "11%", "95%"], answer: 0,
    why: "45 / (45 + 5) = 90%.",
    wrong: [null, "Около 89% выйдет, если считать 40 / 45. Делить нужно на все дефекты.", "Это 5 / 45, отношение пропущенных к найденным.", "95% было в примере лекции с числами 95 и 5."] },
  { q: "Pass rate 100%, выполнено 10% тестов. Какой вывод верный?", options: ["Билд готов к релизу", "Осталось проверить только критические функции", "Тесты слишком простые", "О качестве билда пока почти ничего не известно"], answer: 3,
    why: "Одна метрика врёт. 90% тестов ещё ничего не сказали.",
    wrong: ["Проверена десятая часть.", "Неизвестно, какие тесты остались.", "Из этих чисел сложность тестов не видна.", null] },
  { q: "Кто принимает окончательное решение о релизе?", options: ["Test lead", "Бизнес, а QA даёт факты и рекомендацию", "Разработчик, исправивший последний баг", "Инструмент CI по результатам автотестов"], answer: 1,
    why: "Отчёт QA помогает решить, но ответственность за релиз несёт бизнес.",
    wrong: ["Test lead рекомендует go или no-go.", null, "Он отвечает за исправление, а не за выпуск.", "CI показывает результаты тестов, но не взвешивает риски бизнеса."] },
];

export const TERMS: Term[] = [
  { lecture: 1, term: "Жизненный цикл тестирования", en: "STLC", def: "Последовательность из шести фаз: от анализа требований до закрытия цикла." },
  { lecture: 1, term: "Сдвиг влево", en: "Shift-left", def: "Начинать проверки как можно раньше, как только появились требования." },
  { lecture: 1, term: "Критерии входа", en: "Entry criteria", def: "Что должно быть готово, чтобы фаза могла начаться." },
  { lecture: 1, term: "Критерии выхода", en: "Exit criteria", def: "Что должно быть верно, чтобы фаза считалась законченной." },
  { lecture: 1, term: "Результаты фазы", en: "Deliverables", def: "Документы и данные, которые фаза передаёт дальше." },
  { lecture: 1, term: "Критерии готовности", en: "Definition of Done", def: "Условия, при которых story в Scrum считается сделанной; работают как exit criteria." },
  { lecture: 1, term: "Проверяемое требование", en: "Testable requirement", def: "Требование с ожидаемым результатом, который два человека проверят одинаково." },
  { lecture: 1, term: "Матрица трассируемости требований", en: "RTM", def: "Таблица, которая связывает каждое требование с проверяющими его тест-кейсами и их статусами." },
  { lecture: 1, term: "Прямая трассируемость", en: "Forward traceability", def: "От требования к тестам: находит требования, которые никто не проверяет." },
  { lecture: 1, term: "Обратная трассируемость", en: "Backward traceability", def: "От теста к требованию: находит тесты, у которых нет причины существовать." },
  { lecture: 1, term: "Отчёт о возможности автоматизации", en: "Automation feasibility report", def: "Документ первой фазы: можно ли автоматизировать проверки и стоит ли." },
  { lecture: 1, term: "Тестирование на основе рисков", en: "Risk-based testing", def: "Порядок и глубину проверок задаёт вероятность сбоя, умноженная на последствия." },
  { lecture: 1, term: "Оценка по трём точкам", en: "Three-point estimate (PERT)", def: "E = (O + 4M + P) / 6: взвешенное среднее оптимистичной, вероятной и пессимистичной оценок." },
  { lecture: 1, term: "Метод Wideband Delphi", en: "Wideband Delphi", def: "Эксперты оценивают независимо, обсуждают расхождения и повторяют, пока не сойдутся." },
  { lecture: 1, term: "Утверждённая версия", en: "Baseline", def: "Одобренный и замороженный документ; изменения только через контролируемую процедуру." },
  { lecture: 1, term: "Тестовое окружение", en: "Test environment", def: "Софт, железо, сеть и данные, на которых проверяют продукт." },
  { lecture: 1, term: "Стейджинг", en: "Staging", def: "Окружение, максимально похожее на продакшен, для последних проверок перед выпуском." },
  { lecture: 1, term: "Заблокированный тест", en: "Blocked", def: "Тест нельзя запустить, потому что сломано что-то другое; он ещё ничего не проверил." },
  { lecture: 1, term: "Доля пройденных тестов", en: "Pass rate", def: "Пройденные тесты, делённые на выполненные (не на запланированные)." },
  { lecture: 1, term: "Плотность дефектов", en: "Defect density", def: "Число дефектов на размер продукта, обычно на тысячу строк кода (KLOC)." },
  { lecture: 1, term: "Эффективность удаления дефектов", en: "DRE", def: "Доля дефектов, найденных до релиза, среди всех найденных; оценивает само тестирование." },
  { lecture: 1, term: "Итоговый отчёт о тестировании", en: "Test summary report", def: "Результаты, метрики, оставшиеся риски и рекомендация go / no-go." },
];
