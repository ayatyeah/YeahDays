/** SQAT, лекция 2 (слайды 35–51): что автоматизировать, пирамида, квадранты, соты, выбор стратегии. */

import type { Part, Question, Term } from "../../types";

export const PARTS: Part[] = [
  {
    block: { ru: "Стратегии", en: "Strategies" },
    title: { ru: "Автоматизировать или проверять руками", en: "Automate or keep manual" },
    notes: {
      ru: `STLC говорит, **в каком порядке** работать. Стратегия говорит, **какие** тесты писать, сколько каждого вида и что автоматизировать.
## Семь сигналов «пора автоматизировать»
::cards
- @repeat Повторяется :: Много раз, в каждом цикле регрессии
- @timer Экономит время :: В сумме, а не один раз
- @shield-check Стабильно :: Функция низкого риска и вряд ли изменится
- @user Человек ошибается :: Например, сверяя длинные таблицы
- @hourglass-medium Долго :: Или много ожидания между шагами
- @database Много данных :: Форма с полусотней сочетаний
- @lightning На каждом билде :: Smoke и sanity
::
>* Автоматизация — вложение: скрипт стоит времени и на написание, и на поддержку. Автоматизируй, когда оно окупится.
## Кому что
::vs
# Обычно автоматизируют
- Unit-тесты
- Регрессию
- Smoke на каждом билде
- API-тесты
- Data-driven: много сочетаний данных
- Performance и load
# Обычно оставляют людям
- Exploratory testing
- Usability и впечатление от продукта
- Разовые проверки
- То, что меняется каждый спринт
- «Красиво ли это выглядит?»
::
> Нагрузку руками не проверить: пятьсот коллег не нажмут кнопку одновременно. А машина не скажет, что экран сбивает с толку.
## Порядок
::flow
- Unit :: первым делом
- Integration :: затем
- Functional / UI :: в последнюю очередь
::
Хорошая автоматизация помогает тестировщикам, а не заменяет их.
## Вопрос на экзамене
::ask
? When is a test worth automating? Name at least four signals.
= It is repeated many times, saves time overall, covers a stable feature, is prone to human error, is time-consuming, needs many data combinations, or must run on every build.
? Which tests should stay manual?
= Exploratory and usability testing, one-off tests, features that change every sprint, and anything needing visual judgement.
::`,
      en: `The STLC tells us **in what order** to work. A strategy tells us **which** tests to write, how many of each kind and what to automate.
## Seven signals that it is time to automate
::cards
- @repeat Repeated :: Many times, in every regression cycle
- @timer Saves time :: Overall, not just once
- @shield-check Stable :: A low-risk feature unlikely to change
- @user People make mistakes :: For example when comparing long tables
- @hourglass-medium Slow :: Or has long waits between steps
- @database Lots of data :: A form with fifty combinations
- @lightning On every build :: Smoke and sanity
::
>* Automation is an investment: a script costs time to write and to maintain. Automate when it pays back.
## Who does what
::vs
# Usually automate
- Unit tests
- Regression suites
- Smoke tests on every build
- API tests
- Data-driven tests: many input combinations
- Performance and load tests
# Usually keep manual
- Exploratory testing
- Usability and user experience
- One-off tests
- Features that change every sprint
- "Does it look right?"
::
> You cannot check load by hand: five hundred colleagues will not click at the same moment. And a machine will not tell you that a screen is confusing.
## Priority
::flow
- Unit :: first of all
- Integration :: then
- Functional / UI :: last
::
Good automation helps testers do their job. It does not replace them.
## Exam question
::ask
? When is a test worth automating? Name at least four signals.
= It is repeated many times, saves time overall, covers a stable feature, is prone to human error, is time-consuming, needs many data combinations, or must run on every build.
? Which tests should stay manual?
= Exploratory and usability testing, one-off tests, features that change every sprint, and anything needing visual judgement.
::`,
    },
    short: {
      ru: "- Повторяется и стабильно → **автоматизируем**.\n- Нужны любопытство и человеческий взгляд → **вручную**.\n- Приоритет: unit → integration → UI.",
      en: "- Repeated and stable → **automate**.\n- Needs curiosity and human judgement → **manual**.\n- Priority: unit → integration → UI.",
    },
  },
  {
    title: { ru: "Пирамида тестов", en: "The test pyramid" },
    notes: {
      ru: `Самая известная картинка в автоматизации. Её популяризовал **Mike Cohn** в книге «Succeeding with Agile» (2009). Ширина слоя показывает, сколько таких тестов нужно. Нажми на слой.
::fig pyramid
::vs
# Чем выше
- Медленнее, дороже, хрупче
- Зато больше уверенности, что вся система работает
# Чем ниже
- Быстрее, дешевле, изолированнее
- Падение указывает на точное место
::
## Основание: unit
Проверяет один метод или класс. Без базы, сети, интерфейса и файлов. Поэтому тысячи таких тестов запускают на каждый commit. Пишут обычно разработчики, QA читает и смотрит покрытие. Инструменты: JUnit, TestNG, pytest, NUnit.
::code
class CardValidatorTest {
  @Test
  void acceptsValidCardNumber() {
    var v = new CardValidator();
    assertTrue(v.isValid("4111111111111111"));
  }
  @Test
  void rejectsTooShortNumber() {
    var v = new CardValidator();
    assertFalse(v.isValid("4111"));
  }
}
::
## Середина: integration
Проверяет, как компоненты работают вместе. Обращается к коду через его интерфейсы, UI не нужен. База настоящая или в контейнере, внешние сервисы часто заменяют на **mock** или **stub**. Запускает CI на каждый merge.
::fig arrows
Находит то, чего не видит unit: неверный формат данных, неверные предположения о соседе, ошибки настройки.
## Вершина: end-to-end
Проходит систему так, как это делает пользователь.
::flow
- Открыть магазин
- Найти книгу
- В корзину
- Ввести карту
- Оплатить
- Заказ принят
::
::vs
# + Сильные стороны
- Настоящий путь пользователя
- Самая высокая уверенность
- Сразу UI, backend, база и сервисы
# - Слабые стороны
- Медленно и зависит от всего
- Падает и без бага: такие тесты зовут **flaky**
- Трудно найти причину
::
>* E2E-тестов мало: только критические сценарии. Детали проверяют на нижних уровнях.
## Уровни рядом
::table
 | Unit | Integration | End-to-end
Что проверяет | Один метод или класс | Несколько компонентов | Всю систему, как пользователь
Скорость | Миллисекунды | Секунды | Минуты
Цена | Низкая | Средняя | Высокая
Падение говорит | Какой код сломан | Какая связь сломана | «Что-то в сценарии сломалось»
Кто пишет | Разработчики | Разработчики и QA | QA automation
Доля | ~70% | ~20% | ~10%
::
>! 70 / 20 / 10 — ориентир, а не закон. Важна форма: много быстрых тестов внизу, мало медленных наверху.
## Вопрос на экзамене
::ask
? Why should there be many unit tests and few end-to-end tests?
= Unit tests are fast, cheap and isolated, and a failure points to the exact code. End-to-end tests are slow, expensive and brittle, so they should cover only critical user journeys.
::`,
      en: `The most famous picture in test automation, popularised by **Mike Cohn** in "Succeeding with Agile" (2009). The width of a layer shows how many such tests you need. Tap a layer.
::fig pyramid
::vs
# Higher up
- Slower, more expensive, more brittle
- But more confidence that the whole system works
# Lower down
- Faster, cheaper, isolated
- A failure points to the exact place
::
## The base: unit
Checks one method or class. No database, network, UI or files. That is why thousands of them run on every commit. Usually written by developers, reviewed by QA. Tools: JUnit, TestNG, pytest, NUnit.
::code
class CardValidatorTest {
  @Test
  void acceptsValidCardNumber() {
    var v = new CardValidator();
    assertTrue(v.isValid("4111111111111111"));
  }
  @Test
  void rejectsTooShortNumber() {
    var v = new CardValidator();
    assertFalse(v.isValid("4111"));
  }
}
::
## The middle: integration
Checks how components work together. Calls code at its interfaces, no UI needed. The database is real or containerised, external services are often replaced with a **mock** or **stub**. CI triggers it on every merge.
::fig arrows
It finds what unit tests cannot see: wrong data formats, wrong assumptions about a neighbour, configuration errors.
## The top: end-to-end
Goes through the system the way a user does.
::flow
- Open shop
- Search a book
- Add to cart
- Enter card
- Pay
- Order confirmed
::
::vs
# + Strengths
- The real user journey
- The highest confidence
- UI, backend, database and services at once
# - Weaknesses
- Slow and depends on everything
- Breaks without a bug: such tests are called **flaky**
- Hard to locate the cause
::
>* Keep E2E tests few: critical journeys only. Details are tested at lower levels.
## Levels side by side
::table
 | Unit | Integration | End-to-end
Scope | One method or class | Several components | Whole system, like a user
Speed | Milliseconds | Seconds | Minutes
Cost | Low | Medium | High
A failure tells you | Which code is broken | Which connection is broken | "Something in the journey is broken"
Written by | Developers | Developers and QA | QA automation engineers
Share | ~70% | ~20% | ~10%
::
>! 70 / 20 / 10 is a guideline, not a law. The shape matters: many fast tests at the bottom, few slow ones at the top.
## Exam question
::ask
? Why should there be many unit tests and few end-to-end tests?
= Unit tests are fast, cheap and isolated, and a failure points to the exact code. End-to-end tests are slow, expensive and brittle, so they should cover only critical user journeys.
::`,
    },
    short: {
      ru: "- Много **unit**, меньше **integration**, мало **E2E** (примерно 70 / 20 / 10).\n- Unit проверяет коробки, integration проверяет стрелки, E2E проверяет весь путь.\n- **Flaky** — тест падает без настоящего бага.",
      en: "- Many **unit**, fewer **integration**, few **E2E** tests (about 70 / 20 / 10).\n- Unit checks the boxes, integration the arrows, E2E the whole journey.\n- **Flaky**: a test that fails without a real bug.",
    },
  },
  {
    title: { ru: "Антипаттерн: рожок мороженого", en: "Anti-pattern: the ice-cream cone" },
    notes: {
      ru: `Переверни пирамиду и получишь **ice-cream cone**. Название придумал **Alister Scott** (2012). Сверху шарик из ручных тестов, внизу почти нет unit.
::fig cone
## Симптомы и лечение
::vs
# - Симптомы
- Регрессия занимает дни ручной работы, релизы медленные
- UI-тесты медленные и flaky, им никто не верит
- Причину каждого падения ищут часами
- Команда перегружена перед каждым релизом
# + Лечение
- Каждая новая функция и каждый фикс приходят с unit-тестами
- **Push checks down**: логику проверяем ниже UI
- На уровне UI остаются только критические сценарии
::
> UI-тест на самом деле проверяет, правильно ли посчитана скидка. Перенеси проверку в unit-тест функции calculateDiscount(): он быстрее и точнее.
## Откуда он берётся
Рожок никто не выбирает. Проект стартует без unit-тестов, QA автоматизирует то, что видит, то есть интерфейс, и рожок растёт сам.
## Вопрос на экзамене
::ask
? 200 manual tests, 50 Selenium tests, almost no unit tests. What pattern is this and what would you do?
= This is the ice-cream cone anti-pattern. Require unit tests for every new feature and bug fix, push existing checks down to unit and integration level, and keep only critical journeys in the UI suite.
::`,
      en: `Turn the pyramid upside down and you get the **ice-cream cone**, a name coined by **Alister Scott** (2012). A scoop of manual tests on top, almost no unit tests below.
::fig cone
## Symptoms and cure
::vs
# - Symptoms
- Regression takes days of manual work, releases are slow
- The UI suite is slow and flaky, nobody trusts it
- Hours to find the cause of each failure
- The team is stretched thin before every release
# + How to fix it
- Every new feature and bug fix comes with unit tests
- **Push checks down**: test logic below the UI
- Keep only critical journeys at the UI level
::
> A UI test is really checking whether a discount is calculated correctly. Move that check to a unit test of calculateDiscount(): faster and more precise.
## Where it comes from
Nobody chooses the cone. A project starts without unit tests, QA automates what they can see, which is the UI, and the cone grows by itself.
## Exam question
::ask
? 200 manual tests, 50 Selenium tests, almost no unit tests. What pattern is this and what would you do?
= This is the ice-cream cone anti-pattern. Require unit tests for every new feature and bug fix, push existing checks down to unit and integration level, and keep only critical journeys in the UI suite.
::`,
    },
    short: {
      ru: "- **Ice-cream cone** = перевёрнутая пирамида, антипаттерн.\n- Признаки: медленные релизы, flaky UI-тесты, долгий поиск причин.\n- Лечение: **push checks down**.",
      en: "- **Ice-cream cone** = the pyramid upside down, an anti-pattern.\n- Signs: slow releases, flaky UI tests, long searches for causes.\n- Cure: **push checks down**.",
    },
  },
  {
    title: { ru: "Agile testing quadrants", en: "Agile testing quadrants" },
    notes: {
      ru: `Пирамида отвечает, **сколько** тестов каждого уровня писать. Квадранты отвечают, **какие** виды тестов вообще нужны и зачем. Модель предложил **Brian Marick** (2003), популяризовали **Lisa Crispin и Janet Gregory** (2009).
## Две оси
- **Business-facing / technology-facing**: тест описан языком заказчика или языком разработчика.
- **Supporting the team / critiquing the product**: тест помогает строить продукт или ищет проблемы в уже построенном.
::matrix
x: Помогают команде | Критикуют продукт
y: Для бизнеса | Для техники
- Q2 :: Functional, story tests, примеры, прототипы :: Авто и вручную. Cucumber, Selenium, Playwright
- Q3 :: Exploratory, usability, UAT, alpha / beta :: Вручную. Заметки, эмуляторы, отзывы
- Q1 :: Unit, component, API :: Автоматически. JUnit, TestNG, CI
- Q4 :: Performance, load, security, «-ility» :: Инструменты. JMeter, k6, OWASP ZAP
::
>! Номера — просто имена. Они **не означают порядок** работы.
## Что важно в каждом
- **Q1**: фундамент. Если он слабый, все остальные квадранты даются труднее. Помогает улучшать дизайн кода и не ломать функции.
- **Q2**: вместе с заказчиком задаём правильные вопросы. Здесь много общения, mind maps и схем.
- **Q3**: критическое мышление, наблюдение, живые отзывы и демо.
- **Q4**: stability, reliability, scalability, maintainability, compatibility. Планируют по приоритету: если скорость — ключевое требование, архитектуру проверяют с самого начала.
## Вопрос на экзамене
::ask
? Which agile quadrant does load testing belong to, and why?
= Q4. It is technology-facing, because it is described in technical terms, and it critiques the product, because it looks for problems in something already built. It is done with tools such as JMeter.
? Магазин готовится к большой распродаже. Какой квадрант становится важнее всего?
= **Q4**: придёт много пользователей сразу, значит, нужны performance- и load-тесты.
::`,
      en: `The pyramid answers **how many** tests of each level to write. The quadrants answer **which** kinds of testing we need and why. The model was proposed by **Brian Marick** (2003) and made popular by **Lisa Crispin and Janet Gregory** (2009).
## Two axes
- **Business-facing / technology-facing**: the test is described in the language of the customer or of the developers.
- **Supporting the team / critiquing the product**: the test helps build the product or looks for problems in what is already built.
::matrix
x: Support the team | Critique the product
y: Business-facing | Technology-facing
- Q2 :: Functional, story tests, examples, prototypes :: Automated and manual. Cucumber, Selenium, Playwright
- Q3 :: Exploratory, usability, UAT, alpha / beta :: Manual. Session notes, emulators, feedback
- Q1 :: Unit, component, API :: Automated. JUnit, TestNG, CI
- Q4 :: Performance, load, security, "-ility" :: Tools. JMeter, k6, OWASP ZAP
::
>! The numbers are just names. They do **not mean the order** of work.
## What matters in each
- **Q1**: the foundation. If it is weak, every other quadrant gets harder. It helps improve the design without breaking functionality.
- **Q2**: ask the right questions together with the customer. Lots of collaboration, mind maps and flow diagrams.
- **Q3**: critical thinking, observation, real user feedback and demos.
- **Q4**: stability, reliability, scalability, maintainability, compatibility. Planned by priority: if performance is a key requirement, the architecture is tested from the start.
## Exam question
::ask
? Which agile quadrant does load testing belong to, and why?
= Q4. It is technology-facing, because it is described in technical terms, and it critiques the product, because it looks for problems in something already built. It is done with tools such as JMeter.
? The shop is preparing for a big sale day. Which quadrant becomes the most important?
= **Q4**: many users will come at once, so performance and load tests matter most.
::`,
    },
    short: {
      ru: "- **Q1** unit, **Q2** functional, **Q3** exploratory и usability, **Q4** нагрузка и безопасность.\n- Q1 и Q2 помогают команде, Q3 и Q4 критикуют продукт.\n- Квадранты говорят «какие тесты», а не «сколько».",
      en: "- **Q1** unit, **Q2** functional, **Q3** exploratory and usability, **Q4** load and security.\n- Q1 and Q2 support the team, Q3 and Q4 critique the product.\n- Quadrants say which tests, not how many.",
    },
  },
  {
    title: { ru: "Соты и выбор стратегии", en: "Honeycomb and choosing a strategy" },
    notes: {
      ru: `## Honeycomb для микросервисов
Микросервис внутри маленький и простой. Сложность в том, как он общается с другими сервисами, базами и очередями. Значит, и главный риск в связях. Форму описали инженеры **Spotify** (Schaffer и Dybeck, 2018).
::fig honeycomb
>! Не путай. **Integrated** зависит от чужой системы, которой мы не управляем. **Integration** проверяет один наш сервис с его зависимостями.
Соты не говорят, что unit-тесты плохие. Они говорят: вкладывай силы туда, где риск.
## Все формы рядом
::table
Стратегия | Идея | Где подходит | Осторожно
Test pyramid | Много unit, меньше integration, мало E2E | Большинство приложений, монолиты с бизнес-логикой | Доли — ориентир, а не закон
Ice-cream cone | Перевёрнутая пирамида | [bad] нигде, это антипаттерн | Медленные релизы, flaky-тесты
Agile quadrants | Четыре вида тестов по двум осям | Планирование: всё ли учли | Говорят «какие», а не «сколько»
Honeycomb | Больше всего integration | Микросервисы | Нужны зависимости в контейнерах и хорошие данные
Testing trophy | В основании static analysis, вес на integration | Фронтенд на JavaScript (Kent C. Dodds) | Другая форма для другой архитектуры
::
>* Единственной верной формы нет. Выбирай по архитектуре и риску и запиши выбор в test plan.
## Упражнение: куда отнести тест?
Для каждого теста магазина назови уровень пирамиды и квадрант.
::ask
? calculateDiscount() возвращает 10% для заказов больше 50 000 ₸
= **Unit, Q1**. Один метод, технический тест, помогает команде.
? OrderRepository сохраняет заказ и читает его обратно из PostgreSQL
= **Integration, Q1**. Проверяем связь кода с базой.
? Пользователь покупает книгу: от поиска до подтверждения оплаты
= **End-to-end, Q2**. Весь путь на языке бизнеса.
? Страница оплаты выдерживает 500 одновременных пользователей
= **Q4**, инструмент вроде JMeter. В пирамиду не попадает: она про функциональные тесты.
? Час свободного изучения новой функции «Избранное»
= **Q3**, ручное exploratory. Это облако над пирамидой.
? Payment API возвращает 402, если карта отклонена
= **Integration**, Q1 или Q2: зависит от того, кто и как написал тест.
::
## Шесть мыслей всей лекции
::steps
- Тестирование — это цикл :: Шесть фаз с критериями и документами
- Начинай рано :: Проверка требований — самый дешёвый тест
- Связывай всё :: RTM покажет дыры раньше, чем их найдут клиенты
- Планируй и измеряй :: План отвечает на вопросы, метрики превращают тестирование в факты
- Автоматизируй с умом :: Повторяется и стабильно — машине, exploratory и usability — людям
- Выбери форму :: Пирамида по умолчанию, квадранты для планирования, соты для микросервисов, рожка избегай
::`,
      en: `## The honeycomb for microservices
A microservice is small and simple inside. The complexity is in how it talks to other services, databases and queues, so the main risk is in the connections. The shape was described by **Spotify** engineers (Schaffer and Dybeck, 2018).
::fig honeycomb
>! Do not mix them up. **Integrated** depends on another system we do not control. **Integration** checks one service of ours with its dependencies.
The honeycomb does not say unit tests are bad. It says: put your effort where the risk is.
## All shapes side by side
::table
Strategy | Idea | Best fit | Watch out
Test pyramid | Many unit, fewer integration, few E2E | Most applications, monoliths with business logic | Ratios are guidelines, not laws
Ice-cream cone | The pyramid upside down | [bad] nowhere, an anti-pattern | Slow releases, flaky suites
Agile quadrants | Four kinds of tests on two axes | Planning: have we covered everything | Says what kinds, not how many
Honeycomb | Most tests at integration level | Microservices | Needs containerised dependencies and good data
Testing trophy | Static analysis at the base, weight on integration | Front-end JavaScript apps (Kent C. Dodds) | A different shape for a different architecture
::
>* There is no single correct shape. Choose by architecture and risk, and write the choice into the test plan.
## Exercise: where does each test belong?
For each shop test name the pyramid level and the quadrant.
::ask
? calculateDiscount() returns 10% for orders over 50 000 ₸
= **Unit, Q1**. One method, a technical test that supports the team.
? OrderRepository saves an order and reads it back from PostgreSQL
= **Integration, Q1**. It checks the connection between code and database.
? A user buys a book: from search to payment confirmation
= **End-to-end, Q2**. The whole journey in business language.
? The checkout page handles 500 concurrent users
= **Q4**, with a tool like JMeter. It is not in the pyramid, which is about functional tests.
? One hour of free exploration of the new wishlist feature
= **Q3**, manual exploratory testing. The cloud above the pyramid.
? Payment API returns 402 when the card is declined
= **Integration**, Q1 or Q2 depending on who wrote it and how.
::
## Six takeaways of the lecture
::steps
- Testing is a cycle :: Six phases with criteria and deliverables
- Start early :: Reviewing requirements is the cheapest test
- Trace everything :: The RTM shows gaps before customers do
- Plan and measure :: A plan answers the questions, metrics turn testing into facts
- Automate wisely :: Repeated and stable goes to machines, exploratory and usability to humans
- Choose a shape :: Pyramid by default, quadrants for planning, honeycomb for microservices, avoid the cone
::`,
    },
    short: {
      ru: "- **Honeycomb**: больше всего integration, потому что риск микросервисов в связях.\n- **Integrated** зависит от чужой системы, **integration** нет.\n- Форму выбирают по архитектуре и риску и пишут в test plan.",
      en: "- **Honeycomb**: mostly integration, because the risk of microservices is in the connections.\n- **Integrated** depends on another system, **integration** does not.\n- Choose the shape by architecture and risk and write it into the test plan.",
    },
  },
];

export const QUESTIONS: Question[] = [
  { q: "Что стоит автоматизировать первым?", options: ["Оценку, удобен ли новый экран", "Регрессию, которую гоняют перед каждым релизом", "Проверку для завтрашнего демо", "Экран, который меняют каждый спринт"], answer: 1,
    why: "Повторяется много раз, поэтому вложение окупится.",
    wrong: ["Удобство оценивает человек.", null, "Разовая проверка не окупит написание скрипта.", "Скрипт придётся переписывать каждый спринт."] },
  { q: "Почему нагрузочное тестирование почти всегда автоматизируют?", options: ["Оно входит в основание пирамиды", "Его результаты не нужно анализировать", "Сотни одновременных пользователей нельзя изобразить вручную", "Оно проверяет удобство интерфейса"], answer: 2,
    why: "Нужен инструмент вроде JMeter или k6, который создаст нагрузку.",
    wrong: ["Пирамида про функциональные тесты, нагрузка в неё не входит.", "Как раз анализ результатов остаётся за человеком.", null, "Удобство проверяет usability testing."] },
  { q: "Упал unit-тест. Что это сообщает по сравнению с упавшим end-to-end?", options: ["Точное место: один метод или класс", "Что сломан весь сценарий пользователя", "Что недоступна база данных", "Что сеть работает медленно"], answer: 0,
    why: "Unit-тест изолирован, поэтому причина в одном маленьком куске кода.",
    wrong: [null, "Это скорее скажет E2E.", "Unit-тест не обращается к базе.", "Сеть unit-тест тоже не использует."] },
  { q: "Тест сохраняет заказ в PostgreSQL и читает его обратно. Какой это уровень?", options: ["Unit", "End-to-end", "Exploratory", "Integration"], answer: 3,
    why: "Проверяется связь кода с базой, без интерфейса.",
    wrong: ["Unit-тест не обращается к базе.", "E2E проходит весь путь пользователя через UI.", "Exploratory — ручное свободное изучение.", null] },
  { q: "UI-тест то проходит, то падает, хотя код не менялся. Как называют такой тест?", options: ["Blocked", "Flaky", "Baseline", "Stub"], answer: 1,
    why: "Flaky-тест падает не из-за бага, а из-за сети, данных или времени.",
    wrong: ["Blocked — тест нельзя запустить из-за другой поломки.", null, "Baseline — утверждённая версия документа.", "Stub — подмена внешнего сервиса."] },
  { q: "Зачем в integration-тестах заменяют чужой платёжный API на mock?", options: ["Чтобы проверить его настоящую скорость", "Чтобы не писать unit-тесты", "Чтобы тест не зависел от системы, которой мы не управляем", "Чтобы тест проходил через интерфейс"], answer: 2,
    why: "Mock отвечает предсказуемо, и мы можем проверить в том числе ошибки.",
    wrong: ["Скорость настоящего API mock не покажет.", "Один уровень другой не заменяет.", null, "Integration-тесту UI не нужен."] },
  { q: "200 ручных тестов, 50 на Selenium, почти нет unit. Что это и что делать?", options: ["Ice-cream cone: добавлять unit-тесты и переносить проверки вниз", "Honeycomb: добавить тестов на Selenium", "Test pyramid: ничего не менять", "Testing trophy: убрать все ручные тесты"], answer: 0,
    why: "Это перевёрнутая пирамида. Проверки двигают на нижние уровни, в UI оставляют критические сценарии.",
    wrong: [null, "В сотах основной вес на integration, а здесь его нет.", "У пирамиды внизу много unit, а здесь почти ноль.", "В основании trophy static analysis, а exploratory вручную нужно всегда."] },
  { q: "К какому квадранту относится нагрузочное тестирование?", options: ["Q1", "Q2", "Q3", "Q4"], answer: 3,
    why: "Technology-facing и critiquing the product: технический тест ищет проблемы в готовом продукте.",
    wrong: ["Q1 — unit и component, они помогают команде.", "Q2 — функциональные тесты на языке бизнеса.", "Q3 — exploratory, usability, UAT, обычно вручную.", null] },
  { q: "Что означают номера квадрантов Q1–Q4?", options: ["Порядок, в котором выполняют тесты", "Ничего, это просто имена", "Приоритет автоматизации", "Долю тестов каждого вида"], answer: 1,
    why: "В лекции это сказано прямо: номера не задают порядок.",
    wrong: ["Часть тестов Q4 может начаться раньше всех.", null, "Приоритет автоматизации: unit → integration → UI, это из пирамиды.", "Квадранты не говорят, сколько тестов писать."] },
  { q: "User acceptance testing. Какой это квадрант?", options: ["Q1: technology-facing, помогает команде", "Q2: business-facing, помогает команде", "Q3: business-facing, критикует продукт", "Q4: technology-facing, критикует продукт"], answer: 2,
    why: "Пользователь на своём языке оценивает уже построенный продукт.",
    wrong: ["Q1 — unit, component, API.", "Q2 помогает строить продукт: story tests, примеры, прототипы.", null, "Q4 — нагрузка, безопасность, «-ility»."] },
  { q: "Почему для микросервисов советуют honeycomb, а не пирамиду?", options: ["Главный риск в связях между сервисами, а не внутри них", "Unit-тесты нельзя написать для микросервисов", "Integration-тесты быстрее unit-тестов", "У микросервисов нет интерфейса пользователя"], answer: 0,
    why: "Сам сервис маленький и простой, поэтому основной вес уходит на integration.",
    wrong: [null, "Можно, их просто нужно меньше.", "Наоборот, unit быстрее.", "Дело в расположении риска, а не в UI."] },
  { q: "Чем integrated-тест отличается от integration-теста в сотах?", options: ["Это два названия одного и того же", "Integrated проверяет один метод, integration проверяет класс", "Integrated выполняют вручную, integration автоматически", "Integrated зависит от чужой системы, которой мы не управляем"], answer: 3,
    why: "Поэтому integrated-тестов должно быть как можно меньше: они медленные и хрупкие.",
    wrong: ["В статье Spotify это разные вещи.", "Методы и классы проверяет unit.", "Разница не в способе запуска.", null] },
  { q: "На что отвечает пирамида, а на что квадранты?", options: ["Пирамида: кто пишет тесты. Квадранты: когда их писать", "Пирамида: на каком уровне и сколько. Квадранты: какие виды и зачем", "Пирамида: какие виды и зачем. Квадранты: на каком уровне и сколько", "Это конкурирующие модели, выбрать нужно одну"], answer: 1,
    why: "Модели не спорят между собой, хорошие команды используют обе.",
    wrong: ["Ни та ни другая не отвечает на эти вопросы напрямую.", null, "Ровно наоборот.", "Их удобно применять вместе."] },
];

export const TERMS: Term[] = [
  { lecture: 1, term: "Пирамида тестов", en: "Test pyramid", def: "Много unit, меньше integration, мало end-to-end. Mike Cohn, 2009." },
  { lecture: 1, term: "Рожок мороженого", en: "Ice-cream cone", def: "Антипаттерн: гора ручных и UI-тестов, почти нет unit." },
  { lecture: 1, term: "Перенос проверок вниз", en: "Push checks down", def: "Проверять логику на самом низком уровне, где это возможно, а не через интерфейс." },
  { lecture: 1, term: "Сквозной тест", en: "End-to-end test", def: "Проходит всю систему так, как это делает пользователь." },
  { lecture: 1, term: "Нестабильный тест", en: "Flaky test", def: "То проходит, то падает без настоящего бага: из-за сети, данных или времени." },
  { lecture: 1, term: "Подмена внешнего сервиса", en: "Mock / stub", def: "Имитация чужой системы, чтобы тест от неё не зависел." },
  { lecture: 1, term: "Исследовательское тестирование", en: "Exploratory testing", def: "Человек свободно изучает продукт и ищет то, на что никто не написал тест." },
  { lecture: 1, term: "Тесты на данных", en: "Data-driven testing", def: "Один сценарий прогоняют на многих наборах входных значений." },
  { lecture: 1, term: "Квадранты Agile-тестирования", en: "Agile testing quadrants", def: "Четыре вида тестов по осям: бизнес или техника, помощь команде или критика продукта." },
  { lecture: 1, term: "Соты", en: "Honeycomb", def: "Стратегия для микросервисов: больше всего integration-тестов. Spotify, 2018." },
  { lecture: 1, term: "Тест, зависящий от чужой системы", en: "Integrated test", def: "Его результат зависит от правильности системы, которой мы не управляем." },
  { lecture: 1, term: "Трофей тестирования", en: "Testing trophy", def: "Форма для фронтенда: в основании static analysis, основной вес на integration. Kent C. Dodds." },
];
