import type { Part, Question, Term } from "../../types";


export const PARTS: Part[] = [
  {
    block: { ru: "Виды и уровни", en: "Types and levels" },
    title: { ru: "Функциональное и нефункциональное тестирование", en: "Functional and non-functional testing" },
    notes: {
      ru: `## Три большие группы
::cards
- @target Functional testing (функциональное) :: Делает ли система то, что должна. Примеры из лекции: unit, integration, smoke / sanity, user acceptance, localization, globalization, interoperability.
- @gauge Non-functional testing (нефункциональное) :: Насколько хорошо она это делает. Примеры: performance, endurance, load, volume, scalability, usability.
- @arrows-clockwise Maintenance testing (при сопровождении) :: Проверки после изменений уже работающей системы, прежде всего **regression testing**: не сломалось ли старое.
::
> Интернет-банк. «Перевод списывает деньги с одного счёта и зачисляет на другой» — functional. «Перевод проходит за 2 секунды при 10 000 пользователей» — non-functional. «После обновления дизайна переводы всё ещё работают» — regression.
## Functional testing
- Основа — **функциональные требования** (спецификация). Подаём подходящий вход и сравниваем результат с требованием.
- В основном это **black box**: исходный код не нужен.
- Проверяют интерфейс пользователя, API, базу данных, обмен клиент–сервер, функции безопасности. Вручную или автоматически.
## Non-functional testing
Проверяет свойства, которые обычные функциональные тесты не затрагивают. Лекция перечисляет их плитками; по смыслу удобно запомнить группами:
::cards
- @shield-check Защита :: **Security** (защищённость), **Integrity** (целостность: данные нельзя незаметно испортить).
- @heart Устойчивость :: **Reliability** (работает без сбоев), **Availability** (доступна, когда нужна), **Survivability** (переживает сбой и восстанавливается).
- @user Удобство и расход ресурсов :: **Usability** (удобство), **Efficiency** (экономное использование ресурсов).
- @arrow-up Рост и изменения :: **Scalability** (выдерживает рост нагрузки), **Flexibility** (легко приспособить), **Reusability** (части можно использовать повторно).
- @plugs-connected Окружение :: **Interoperability** (взаимодействует с другими системами), **Portability** (переносится на другую платформу).
::
## Тест-кейсы: требование должно быть измеримым
::table
Требование | Вид проверки
Загрузка не дольше 5 секунд при 1000 одновременных пользователей | **performance**
Программа устанавливается на все нужные версии Windows и Mac | **compatibility**
У всех картинок на сайте есть alt-текст | **accessibility**
::
## Functional против non-functional
::table
 | Functional | Non-functional
Вопрос | **Что** делает продукт | **Насколько хорошо** он работает
Вход | Бизнес-требования | Параметры: скорость, масштабируемость
Порядок | Сначала | Потом: нет смысла мерить скорость того, что не работает
Вручную | Легко | Трудно: тысячу пользователей руками не изобразить
Виды | Unit, smoke, sanity, integration, user acceptance, regression | Performance, load, volume, stress, security, penetration, installation, compatibility, migration
::
>! На слайде в список functional включены white box и black box. Строго говоря, это не виды функционального тестирования, а **подходы к составлению тестов**.
## Вопрос на экзамене
::ask
? Чем functional testing отличается от non-functional? Приведите по примеру.
= Functional проверяет, что делает система, по функциональным требованиям (вход с верным паролем открывает кабинет). Non-functional проверяет, насколько хорошо она это делает: скорость, надёжность, удобство (вход занимает не больше 2 секунд при 1000 пользователей).
::`,
      en: `## Three big groups
::cards
- @target Functional testing :: Does the system do what it should. Lecture examples: unit, integration, smoke / sanity, user acceptance, localization, globalization, interoperability.
- @gauge Non-functional testing :: How well it does it. Examples: performance, endurance, load, volume, scalability, usability.
- @arrows-clockwise Maintenance testing :: Checks after changes to a working system, above all **regression testing**: did anything old break.
::
> Online bank. "A transfer debits one account and credits another" is functional. "A transfer completes in 2 seconds with 10,000 users" is non-functional. "Transfers still work after a redesign" is regression.
## Functional testing
- Based on **functional requirements** (the specification). Give a suitable input and compare the result with the requirement.
- Mostly **black box**: the source code is not needed.
- Checks the user interface, APIs, database, client–server communication, security functions. Manual or automated.
## Non-functional testing
Checks qualities that ordinary functional tests do not address. The lecture lists them as tiles; they are easier to remember in groups:
::cards
- @shield-check Protection :: **Security**, **Integrity** (data cannot be silently corrupted).
- @heart Resilience :: **Reliability** (works without failures), **Availability** (up when needed), **Survivability** (survives a failure and recovers).
- @user Use and resources :: **Usability**, **Efficiency**.
- @arrow-up Growth and change :: **Scalability**, **Flexibility**, **Reusability**.
- @plugs-connected Environment :: **Interoperability** (works with other systems), **Portability** (moves to another platform).
::
## Test cases: the requirement must be measurable
::table
Requirement | Kind of test
Load time no more than 5 seconds with 1000 simultaneous users | **performance**
The software installs on all required Windows and Mac versions | **compatibility**
Every web image has alt text | **accessibility**
::
## Functional vs non-functional
::table
 | Functional | Non-functional
Question | **What** the product does | **How well** it works
Input | Business requirements | Parameters such as speed and scalability
Order | First | Second: no point timing something that does not work
By hand | Easy | Hard: you cannot act out a thousand users
Types | Unit, smoke, sanity, integration, user acceptance, regression | Performance, load, volume, stress, security, penetration, installation, compatibility, migration
::
>! The slide lists white box and black box under functional testing. Strictly, they are not kinds of functional testing but **approaches to designing tests**.
## Exam question
::ask
? How does functional testing differ from non-functional? Give an example of each.
= Functional testing checks what the system does against functional requirements (a correct password opens the account). Non-functional checks how well it does it: speed, reliability, usability (login takes at most 2 seconds with 1000 users).
::`,
    },
    short: {
      ru: `- Functional = **что** делает; non-functional = **насколько хорошо**; maintenance = после изменений (regression).
- Сначала functional, потом non-functional.`,
      en: `- Functional = **what** it does; non-functional = **how well**; maintenance = after changes (regression).
- Functional first, then non-functional.`,
    },
  },
  {
    title: { ru: "Уровни тестирования: от модуля до пользователя", en: "Testing levels: from unit to user" },
    notes: {
      ru: `## Цепочка
Каждая проверка получает результат предыдущей и сверяет его со своим источником требований.
::table
Проверка | С чем сверяют | Что получается | Кто
Unit test | Код отдельной подсистемы | Проверенная подсистема | Разработчики
Integration test | **System Design Document** | Объединённые подсистемы | Разработчики
Functional test | **Requirements Analysis Document**, **User Manual** | Функционирующая система | Разработчики
Performance test | **Global requirements** (нефункциональные) | Проверенная система (validated) | Разработчики
Acceptance test | Как требования понимает **клиент** | Принятая система | Клиент
Installation test | **Окружение пользователя** | Пригодная к работе система | Клиент
::
Дальше идёт **system in use**: пользователь сам «тестирует» тем, что работает с системой. На слайде это со знаком вопроса, потому что такое тестирование никто не планировал.
## Четыре главных вида
- **Unit testing**: одна подсистема; делают разработчики; цель — убедиться, что она правильно написана и выполняет свою функцию.
- **Integration testing**: группы подсистем (наборы классов) и в итоге вся система; разработчики; цель — проверить **интерфейсы** между ними.
- **System testing**: вся система; разработчики; цель — соответствует ли она требованиям, функциональным и global. В цепочке выше это functional test и performance test.
- **Acceptance testing**: система, переданная разработчиками; проводит **клиент**, иногда пробными типичными операциями у себя; цель — показать, что требования заказчика выполнены и можно пользоваться.
>! На слайде помечено «2 kinds of Acceptance testing», но сами виды не названы. Обычно имеют в виду **alpha testing** (у разработчика, силами пользователей или клиента) и **beta testing** (у реальных пользователей в их условиях).
## Как не путать
::cards
- Unit :: Работает ли деталь?
- Integration :: Стыкуются ли детали?
- System :: Работает ли машина по чертежу?
- Acceptance :: Устраивает ли она покупателя?
::
System и acceptance оба проверяют всю систему. Разница в том, **кто** проверяет и **чьи** ожидания: разработчик по документам или клиент по своим потребностям.
## Вопрос на экзамене
::ask
? Два модуля прошли unit-тесты, но вместе система выдаёт ошибку. Почему так бывает и какой уровень это ловит?
= Unit-тест проверяет модуль в изоляции и не видит несогласованности между ними (например, один передаёт сумму в тенге, другой ждёт тиыны). Это ловит integration testing, который проверяет интерфейсы.
::`,
      en: `## The chain
Each test takes the previous result and checks it against its own source of requirements.
::table
Test | Checked against | Result | Who
Unit test | Code of one subsystem | Tested subsystem | Developers
Integration test | **System Design Document** | Integrated subsystems | Developers
Functional test | **Requirements Analysis Document**, **User Manual** | Functioning system | Developers
Performance test | **Global requirements** (non-functional) | Validated system | Developers
Acceptance test | The **client's** understanding of the requirements | Accepted system | Client
Installation test | The **user environment** | Usable system | Client
::
Then comes **system in use**: the user "tests" it simply by working with it. The slide adds a question mark because nobody planned this testing.
## Four main types
- **Unit testing**: one subsystem; by developers; goal: confirm it is coded correctly and does its job.
- **Integration testing**: groups of subsystems (collections of classes), eventually the whole system; by developers; goal: test the **interfaces** between them.
- **System testing**: the entire system; by developers; goal: does it meet the requirements, functional and global. In the chain above this is the functional and performance tests.
- **Acceptance testing**: the system delivered by developers; done by the **client**, possibly with trial transactions on site; goal: show customer requirements are met and it is ready to use.
>! The slide notes "2 kinds of Acceptance testing" without naming them. Usually these are **alpha testing** (at the developer's site, by users or the client) and **beta testing** (by real users in their own environment).
## Telling them apart
::cards
- Unit :: Does the part work?
- Integration :: Do the parts fit?
- System :: Does the machine match the blueprint?
- Acceptance :: Is the buyer satisfied?
::
System and acceptance both cover the whole system. The difference is **who** tests and **whose** expectations: developers by the documents or the client by their own needs.
## Exam question
::ask
? Two modules passed unit tests, but together they fail. Why, and which level catches it?
= A unit test checks a module in isolation and cannot see mismatches between them (one sends an amount in tenge, the other expects tiyn). Integration testing catches it because it tests interfaces.
::`,
    },
    short: {
      ru: `- Unit → Integration → System → Acceptance; первые три делают разработчики, последний — клиент.
- Integration проверяет **интерфейсы**.`,
      en: `- Unit → Integration → System → Acceptance; developers do the first three, the client the last.
- Integration tests the **interfaces**.`,
    },
  },
  {
    title: { ru: "V-model. Static и dynamic analysis", en: "V-model. Static and dynamic analysis" },
    notes: {
      ru: `## V-model
Разработка идёт вниз по левой ветви (**analyze and design**), тестирование — вверх по правой (**test and integrate**). Горизонталь — время, вертикаль — уровень абстракции. Каждому этапу слева соответствует проверка справа на той же высоте.
::fig vmodel
>* Тесты уровня планируют тогда, когда пишут соответствующий документ слева, а не после кода.
- **Unit test** проверяет самый мелкий кусок кода (функцию, класс), **component test** — целый модуль по его детальному проекту. Во многих источниках это синонимы.
- **Acceptance test** проверяет ПО по требованиям к ПО, **system integration** — как ПО уживается со всей системой (оборудование, другие системы).
>! В распространённых версиях V-model (например, ISTQB) на самом верху стоит acceptance testing, напротив требований пользователя. На экзамене по лекции держитесь схемы со слайда.
## Что делают на уровне unit testing
Неформально это **incremental coding**: написал немного, сразу проверил. Дальше есть два больших подхода.
::vs
# Static analysis: без запуска
- Чтение кода и прокручивание в голове
- **Walk-through**: неформальный показ коллегам
- **Code inspection**: формальный разбор по правилам
- Инструменты, которые ищут синтаксические и семантические ошибки и отступления от стандартов кодирования
# Dynamic analysis: с запуском
- **Black box**: вход и выход
- **White box**: внутренняя логика
- **Data-structure based**: тесты из типов данных, например пустой список, один элемент, полный
::
## Что эффективнее?
Лекция задаёт вопрос без ответа. Разумный ответ: они дополняют друг друга.
::vs
# + Static
- Находит дефекты рано
- Указывает прямо на место в коде
- Не требует готовой программы
# + Dynamic
- Показывает реальное поведение
- Ловит сбои во время работы
- Проверяет скорость и взаимодействие с окружением
::
## Вопрос на экзамене
::ask
? Чем walk-through отличается от code inspection?
= Оба — статический разбор кода с коллегами без запуска. Walk-through неформален: автор показывает код и объясняет. Inspection формальна: есть правила, роли и фиксация найденных дефектов.
::`,
      en: `## V-model
Development goes down the left side (**analyze and design**), testing goes up the right side (**test and integrate**). The horizontal axis is time, the vertical one is level of abstraction. Each stage on the left has a matching check on the right at the same height.
::fig vmodel
>* Tests for a level are planned when the matching document on the left is written, not after coding.
- A **unit test** checks the smallest piece of code (function, class); a **component test** checks a whole module against its detailed design. Many sources treat them as synonyms.
- An **acceptance test** checks software against software requirements; **system integration** checks how it works within the whole system (hardware, other systems).
>! Common versions of the V-model (e.g. ISTQB) put acceptance testing at the very top, opposite user requirements. For this course, follow the slide's diagram.
## Unit testing activities
Informally this is **incremental coding**: write a little, test a little. Beyond that there are two big approaches.
::vs
# Static analysis: without running
- Reading the code and executing it by hand
- **Walk-through**: informal presentation to others
- **Code inspection**: formal review
- Tools that find syntactic and semantic errors and departures from coding standards
# Dynamic analysis: with execution
- **Black box**: input and output
- **White box**: internal logic
- **Data-structure based**: data types determine the tests, e.g. an empty, one-element and full list
::
## Which is more effective?
The lecture leaves the question open. A sound answer: they complement each other.
::vs
# + Static
- Finds defects early
- Points to the exact place in the code
- Needs no runnable program
# + Dynamic
- Shows real behaviour
- Catches runtime failures
- Checks performance and interaction with the environment
::
## Exam question
::ask
? How does a walk-through differ from a code inspection?
= Both are static reviews with colleagues, without execution. A walk-through is informal: the author shows and explains the code. An inspection is formal: rules, roles and recorded defects.
::`,
    },
    short: {
      ru: `- V-model: каждому этапу разработки — свой уровень тестов.
- Static = без запуска, dynamic = с запуском.`,
      en: `- V-model: each development stage has its own test level.
- Static = without running, dynamic = with execution.`,
    },
  },
  {
    block: { ru: "Black box и white box", en: "Black box and white box" },
    title: { ru: "Black box и equivalence partitioning", en: "Black box and equivalence partitioning" },
    notes: {
      ru: `## Black-box testing
- Смотрим только на **вход и выход**. Тест пройден, если фактический выход совпал с ожидаемым по спецификации.
>! На слайде сформулировано «если мы можем предсказать выход, модуль проходит тест». Одного предсказания мало: нужно запустить и сравнить.
- Перебрать все входы почти всегда **невозможно**: два 32-битных числа дают 2⁶⁴ пар, а у строк и файлов вариантов бесконечно много.
## Equivalence partitioning
- Делим входы на **классы эквивалентности**: значения, которые программа должна обрабатывать одинаково.
- Из каждого класса берём представителя. Если объект принимает отрицательное число, хватит одного отрицательного.
## Разбор примеров из лекции
::code
if (x > -5 && x < 5)   // x целое
::
::fig range
::code
if (x == 3)
::
Два класса: x равен 3 и x не равен 3. Тесты: 3 и, например, 7. Надёжнее разделить «не 3» на меньше и больше: **2, 3, 4**.
## Сколько классов
::stats
- 3 :: класса, если допустим диапазон :: ниже, внутри, выше
- 2 :: класса, если допустим набор значений :: из набора и не из набора
::
Это рекомендации, а не жёсткие правила.
## «Are these complete?» — нет
- Не учтены **границы** диапазона (-5, -4, 4, 5), где чаще всего путают < и <=. Это уже **boundary value analysis**.
- Не учтены пустой ввод, не тот тип (буквы вместо числа), очень большие значения.
- Другой способ выбрать немного хороших тестов — заглянуть внутрь модуля: **white box**.
## Вопрос на экзамене
::ask
? Поле «Количество билетов» принимает целые от 1 до 6. Назовите классы и тесты.
= Меньше 1 (тест 0), от 1 до 6 (тест 3), больше 6 (тест 10). Дополнительно границы 1, 6, 7 и нечисловой ввод.
::`,
      en: `## Black-box testing
- Look only at **input and output**. A test passes when the actual output matches the expected one from the specification.
>! The slide says "if we can predict the output, the module passes". Predicting is not enough: you must run it and compare.
- Trying all inputs is almost always **impossible**: two 32-bit numbers give 2⁶⁴ pairs, and strings or files have endless variants.
## Equivalence partitioning
- Split inputs into **equivalence classes**: values the program should treat the same way.
- Take a representative of each class. If an object accepts a negative number, one negative number is enough.
## The lecture's examples
::code
if (x > -5 && x < 5)   // integer x
::
::fig range
::code
if (x == 3)
::
Two classes: x equals 3 and x does not. Tests: 3 and, say, 7. Safer to split "not 3" into below and above: **2, 3, 4**.
## How many classes
::stats
- 3 :: classes for a valid range :: below, within, above
- 2 :: classes for a valid set of values :: in the set, not in the set
::
These are guidelines, not strict rules.
## "Are these complete?" No
- Range **boundaries** (-5, -4, 4, 5) are missing, where < and <= get confused. That is **boundary value analysis**.
- Empty input, wrong type (letters instead of a number) and huge values are missing.
- Another way to pick few good tests is to look inside the module: **white box**.
## Exam question
::ask
? A "Number of tickets" field accepts integers 1 to 6. Name the classes and tests.
= Below 1 (test 0), 1 to 6 (test 3), above 6 (test 10). Also boundaries 1, 6, 7 and non-numeric input.
::`,
    },
    short: {
      ru: `- Black box: вход → выход, код не смотрим.
- Диапазон → **3** класса; набор значений → **2**.`,
      en: `- Black box: input → output, code is not looked at.
- Range → **3** classes; discrete set → **2**.`,
    },
  },
  {
    title: { ru: "White box: statement, branch, path, loop", en: "White box: statement, branch, path, loop" },
    notes: {
      ru: `## Идея
Тесты строят по коду. Цель — полнота, **coverage** (покрытие). Минимум: каждый оператор компонента выполнен хотя бы раз.
## Четыре вида
- **Statement testing** (в лекции также algebraic testing): проверяем отдельные операторы; каждый должен выполниться.
- **Branch testing** (conditional testing): каждый исход каждого условия (true и false) проверен хотя бы раз.
- **Path testing**: выполнены все пути через программу, то есть все цепочки ветвей от начала до конца.
- **Loop testing**: цикл пропущен совсем, выполнен ровно один раз, выполнен больше одного раза. Исключение — циклы repeat-until (do-while): они всегда выполняются минимум раз, пропустить их нельзя.
## Statement против branch против path
::code
if (x < 0) x = -x;
::
Тест x = -2 выполняет все операторы (100% statement), но случай «условие ложно» не проверен. Для branch нужен ещё x = 3.
::code
if (a) A();
if (b) B();
::
Для branch хватает двух тестов: оба true и оба false. Путей четыре: TT, TF, FT, FF.
>* Path строже branch, а branch строже statement.
## Пример со слайда и ошибка в нём
::code
if (i = TRUE) printf("YES\\n");    // так на слайде
else printf("NO\\n");

if (i == TRUE) printf("YES\\n");   // так правильно
else printf("NO\\n");
::
>! В C один знак = это **присваивание**, а не сравнение. i всегда получает TRUE, ветка NO недостижима, и тест с i = FALSE тоже напечатает YES.
С исправленным кодом два теста, TRUE и FALSE, действительно дают полное branch coverage.
## Формы циклов
На слайде только схемы (по Прессману); краткая стратегия из его книги:
- **Simple loop** (один цикл): 0, 1, 2, обычное число проходов; если есть максимум n — ещё n-1, n, n+1.
- **Nested loops** (вложенные): начинают с внутреннего, держа внешние на минимуме, и идут наружу.
- **Concatenated loops** (друг за другом): независимые тестируют как простые; если второй зависит от первого — как вложенные.
- **Unstructured loops** (с переходами крест-накрест): код лучше переписать.
## Вопрос на экзамене
::ask
? Даёт ли 100% statement coverage 100% branch coverage?
= Нет. В if без else один тест с истинным условием выполняет все операторы, но ветка false не проверена. Обратное верно: полное branch coverage даёт полное statement coverage.
::`,
      en: `## Idea
Tests are designed from the code. The goal is thoroughness, **coverage**. Minimum: every statement of the component is executed at least once.
## Four types
- **Statement testing** (the lecture also calls it algebraic testing): test single statements; each must execute.
- **Branch testing** (conditional testing): every outcome of every condition (true and false) is tested at least once.
- **Path testing**: all paths through the program are executed, i.e. every chain of branches from start to end.
- **Loop testing**: skip the loop entirely, execute it exactly once, execute it more than once. Exception: repeat-until (do-while) loops always run at least once.
## Statement vs branch vs path
::code
if (x < 0) x = -x;
::
The test x = -2 executes every statement (100% statement), but the false outcome is untested. Branch coverage also needs x = 3.
::code
if (a) A();
if (b) B();
::
Two tests give branch coverage: both true and both false. There are four paths: TT, TF, FT, FF.
>* Path is stronger than branch, branch is stronger than statement.
## The slide's example and its error
::code
if (i = TRUE) printf("YES\\n");    // on the slide
else printf("NO\\n");

if (i == TRUE) printf("YES\\n");   // correct
else printf("NO\\n");
::
>! In C a single = is **assignment**, not comparison. i always becomes TRUE, the NO branch is unreachable and the test with i = FALSE also prints YES.
With the fix, the two tests, TRUE and FALSE, do give full branch coverage.
## Loop shapes
The slide shows only diagrams (after Pressman); his strategy in brief:
- **Simple loop**: 0, 1, 2, a typical number of passes; with a maximum n also n-1, n, n+1.
- **Nested loops**: start with the innermost, keep outer loops at minimum, work outwards.
- **Concatenated loops**: independent ones are tested as simple; if the second depends on the first, as nested.
- **Unstructured loops**: better to redesign the code.
## Exam question
::ask
? Does 100% statement coverage give 100% branch coverage?
= No. In an if without else, one test with a true condition runs every statement but leaves the false branch untested. The reverse holds: full branch coverage gives full statement coverage.
::`,
    },
    short: {
      ru: `- Statement < Branch < Path по строгости.
- Цикл: **0, 1, много** раз.
- i = TRUE на слайде — опечатка, нужно ==.`,
      en: `- Strength: Statement < Branch < Path.
- Loop: **0, 1, many** passes.
- i = TRUE on the slide is a typo; it should be ==.`,
    },
  },
  {
    title: { ru: "Пример FindMean: граф и тест-кейсы", en: "The FindMean example: graph and test cases" },
    notes: {
      ru: `## Код
Функция читает оценки из файла, складывает только положительные и печатает среднее. Цифры в скобках — номера узлов.
::code
(1) SumOfScores = 0.0; NumberOfScores = 0; Mean = 0.0;
    Read(ScoreFile, Score);
(2) while (!EOF(ScoreFile)) {
(3)   if (Score > 0.0) {
(4)     SumOfScores = SumOfScores + Score;
        NumberOfScores++;
      }
(5)   // пустая ветка «иначе»
(6)   Read(ScoreFile, Score);
    }
(7) if (NumberOfScores > 0) {
(8)   Mean = SumOfScores / NumberOfScores; print(Mean);
(9) } else print("No scores found in file");
::
>! На слайдах в условии while не хватает закрывающей скобки.
## Как построить logic flow diagram
- Идущие подряд операторы без развилок объединяют в один узел.
- Каждое условие (2, 3, 7) — ромб с двумя выходами, T и F.
- Из 6 стрелка возвращается в 2: это цикл.
::fig findmean
## Рёбра и что нужно, чтобы по ним пройти
::table
Ребро | Что нужно
a (1→2) | Любые данные
b (2→3) | В файле есть хотя бы одно значение
c (2→7) | Данные кончились. Так заканчивается **любой** запуск; пустой файл нужен, только чтобы пойти по c сразу
d (3→4) | Положительная оценка
e (3→5) | Оценка **не** положительная: отрицательная или ноль
f, g, h | f (4→6), g (5→6); h (6→2) проходится после f или g
i (7→8) | NumberOfScores > 0: была хотя бы одна положительная оценка
j (7→9) | NumberOfScores = 0
::
>! На слайде у i написано «Total score < 0.0», у j — «Total score > 0.0»: это наоборот, и проверяется не сумма, а **количество** положительных оценок. У h написано «f or e» (по смыслу f или g), у c — «data set must be empty».
## Тест-кейсы
::table
Тест | Файл | Путь | Результат
T1 | пустой | 1-2-7-9, цикл пропущен | No scores found
T2 | [5] | 1-2-3-4-6-2-7-8, цикл один раз | среднее 5
T3 | [-3] | 1-2-3-5-6-2-7-9 | No scores found
T4 | [5, -3, 7] | цикл три раза | среднее 6
::
## Сколько тестов нужно
- **Statement coverage**: T1 и T2. Одним не обойтись: за один запуск выполняется либо 8, либо 9.
- **Branch coverage**: T2 и T3 (или T1 и T4): у условий 2, 3, 7 пройдены оба исхода.
- **Loop testing**: T1 (0 раз), T2 (1 раз), T4 (много раз).
- **Path testing**: все пути перебрать нельзя — на каждом проходе цикла две ветки, число проходов не ограничено.
> Тесты исходят из того, что EOF становится истинным после неудачного чтения (как в C). Если он истинен уже после чтения последнего значения, это значение потеряется — тест T2 это поймает.
## Вопрос на экзамене
::ask
? Составьте минимальный набор для branch coverage функции FindMean.
= Файл [5]: цикл входит и выходит, оценка положительная, печатается среднее. Файл [-3]: оценка не положительная, печатается «No scores found». Все исходы трёх условий пройдены.
::`,
      en: `## Code
The function reads scores from a file, adds only positive ones and prints the mean. Numbers in brackets are node numbers.
::code
(1) SumOfScores = 0.0; NumberOfScores = 0; Mean = 0.0;
    Read(ScoreFile, Score);
(2) while (!EOF(ScoreFile)) {
(3)   if (Score > 0.0) {
(4)     SumOfScores = SumOfScores + Score;
        NumberOfScores++;
      }
(5)   // empty "else" branch
(6)   Read(ScoreFile, Score);
    }
(7) if (NumberOfScores > 0) {
(8)   Mean = SumOfScores / NumberOfScores; print(Mean);
(9) } else print("No scores found in file");
::
>! On the slides the while condition is missing a closing parenthesis.
## Building the logic flow diagram
- Consecutive statements without branching form one node.
- Each condition (2, 3, 7) is a diamond with two exits, T and F.
- The arrow from 6 goes back to 2: that is the loop.
::fig findmean
## Edges and what is needed to take them
::table
Edge | What it takes
a (1→2) | Any data
b (2→3) | The file has at least one value
c (2→7) | Data is exhausted. **Every** run ends this way; an empty file is needed only to take c at once
d (3→4) | A positive score
e (3→5) | A score that is **not** positive: negative or zero
f, g, h | f (4→6), g (5→6); h (6→2) is taken after f or g
i (7→8) | NumberOfScores > 0: at least one positive score
j (7→9) | NumberOfScores = 0
::
>! On the slide edge i says "Total score < 0.0" and j says "Total score > 0.0": reversed, and the code tests the **count** of positive scores, not the total. Edge h says "f or e" (it should be f or g); c says "data set must be empty".
## Test cases
::table
Test | File | Path | Result
T1 | empty | 1-2-7-9, loop skipped | No scores found
T2 | [5] | 1-2-3-4-6-2-7-8, loop once | mean 5
T3 | [-3] | 1-2-3-5-6-2-7-9 | No scores found
T4 | [5, -3, 7] | loop three times | mean 6
::
## How many tests
- **Statement coverage**: T1 and T2. One is not enough: a single run executes either 8 or 9.
- **Branch coverage**: T2 and T3 (or T1 and T4): both outcomes of conditions 2, 3, 7.
- **Loop testing**: T1 (0 passes), T2 (1), T4 (many).
- **Path testing**: not all paths can be tried: two branches per pass and no limit on passes.
> The tests assume EOF becomes true after a failed read (as in C). If it is already true after reading the last value, that value is lost, and T2 would catch it.
## Exam question
::ask
? Give a minimal set for branch coverage of FindMean.
= File [5]: the loop is entered and exited, the score is positive, the mean is printed. File [-3]: the score is not positive, "No scores found" is printed. All outcomes of the three conditions are covered.
::`,
    },
    short: {
      ru: `- Ромбы 2, 3, 7; statement и branch coverage — по **2** теста.
- 7 → 8 при NumberOfScores > 0, 7 → 9 при 0 (подписи на слайде неверны).`,
      en: `- Decisions 2, 3, 7; statement and branch coverage need **2** tests each.
- 7 → 8 when NumberOfScores > 0, 7 → 9 when 0 (the slide labels are wrong).`,
    },
  },
  {
    title: { ru: "Сравнение white box и black box", en: "White box vs black box" },
    notes: {
      ru: `## Слабые места
::vs
# - White box
- Путей может быть бесконечно много
- Проверяет то, что **сделано**, а не то, что **должно быть** сделано: тесты выведены из того же кода
- Не обнаружит **пропущенную** функцию: кода нет, покрывать нечего
# - Black box
- **Комбинаторный взрыв**: сочетаний входов слишком много
- Часто неясно, поймают ли выбранные тесты конкретную ошибку
- Не находит **лишнее** поведение (недокументированные «features»): спецификация о нём молчит
::
>* White box не видит того, чего **нет** в коде; black box не видит того, чего **нет** в спецификации.
> В FindMean требование «ноль — тоже оценка» white box не заметит: код с условием Score > 0.0 можно покрыть на 100%, а студенты с нулём всё равно не попадут в среднее.
## Вывод
- Нужны **оба**. Это два конца одной шкалы, реальные тесты лежат между ними.
- Выбор зависит от: числа возможных логических путей, характера входных данных, объёма вычислений, сложности алгоритмов и структур данных.
## Вопрос на экзамене
::ask
? Почему 100% покрытие кода не гарантирует, что программа соответствует требованиям?
= Покрытие показывает, что выполнен написанный код. Если требуемая функция не реализована или реализовано не то, тесты по коду этого не покажут; нужны тесты по спецификации (black box).
::`,
      en: `## Weak spots
::vs
# - White box
- There may be infinitely many paths
- It tests what **is** done, not what **should be** done: the tests come from the same code
- It cannot detect a **missing** function: no code, nothing to cover
# - Black box
- **Combinatorial explosion** of input combinations
- Often unclear whether the chosen tests would uncover a particular error
- Does not find **extraneous** behaviour (undocumented "features"): the specification is silent about it
::
>* White box cannot see what is **not in the code**; black box cannot see what is **not in the specification**.
> In FindMean, white box will not notice a requirement that zero is a score too: code with Score > 0.0 can be 100% covered while zeros are still left out of the mean.
## Conclusion
- **Both** are needed. They are two ends of one continuum; real test choices lie in between.
- The choice depends on: number of possible logical paths, nature of input data, amount of computation, complexity of algorithms and data structures.
## Exam question
::ask
? Why does 100% code coverage not guarantee that the program meets requirements?
= Coverage shows that the written code was executed. If a required function is missing or the wrong thing was built, code-based tests will not show it; specification-based (black box) tests are needed.
::`,
    },
    short: {
      ru: `- White box не найдёт **отсутствующую** функцию; black box — **лишнюю**.
- Нужны оба.`,
      en: `- White box misses **absent** functions; black box misses **extra** ones.
- Both are needed.`,
    },
  },
];

export const QUESTIONS: Question[] = [
  { q: "Требование: «Отчёт формируется не дольше 3 секунд при 500 одновременных пользователях». Какое это тестирование?", options: ["Non-functional", "Functional", "Regression", "Unit"], answer: 0,
    why: "Требование описывает, насколько быстро работает система под нагрузкой, а это нефункциональное свойство (performance).",
    wrong: [null, "Functional проверил бы, что отчёт содержит нужные данные, а не скорость.", "Regression ищет поломки после изменений, об изменениях здесь речи нет.", "Unit проверяет отдельный модуль, а не поведение системы под нагрузкой."] },
  { q: "Какое различие между functional и non-functional testing описано верно?", options: ["Functional выполняют только после того, как пройден non-functional", "Functional проверяет, что делает продукт; non-functional — насколько хорошо", "Non-functional проще и удобнее проводить вручную, чем functional", "Functional требует чтения исходного кода, non-functional — нет"], answer: 1,
    why: "Это базовое различие: «что» против «насколько хорошо».",
    wrong: ["Порядок обратный: сначала functional.", null, "Наоборот: нефункциональные проверки вручную делать трудно, нужны инструменты.", "Functional testing в основном black box и кода не требует."] },
  { q: "Магазин обновил модуль скидок и заново запускает старые тесты корзины и оплаты. Что это?", options: ["Installation testing", "Usability testing", "Regression testing", "Acceptance testing"], answer: 2,
    why: "Повторная проверка уже работавшего после изменения — это регрессионное тестирование.",
    wrong: ["Installation проверяет установку в окружении пользователя.", "Usability оценивает удобство, а не поломки после изменений.", null, "Acceptance — приёмка системы клиентом, а не повторный прогон после правки."] },
  { q: "Какова главная цель integration testing?", options: ["Проверить логику внутри одного класса", "Получить согласие клиента на приёмку", "Измерить скорость системы под нагрузкой", "Проверить интерфейсы между подсистемами"], answer: 3,
    why: "Интеграционный уровень проверяет, как проверенные подсистемы взаимодействуют друг с другом.",
    wrong: ["Это задача unit testing.", "Это acceptance testing.", "Это performance testing.", null] },
  { q: "Клиент у себя в офисе неделю проводит типичные операции в новой системе, чтобы решить, принимать ли её. Какой это уровень?", options: ["System testing", "Acceptance testing", "Integration testing", "Component testing"], answer: 1,
    why: "Проверку проводит клиент пробными операциями на месте, чтобы убедиться, что требования выполнены.",
    wrong: ["System testing всей системы по лекции делают разработчики.", null, "Integration проверяет стыковку подсистем и выполняется разработчиками.", "Component test проверяет отдельный модуль по детальному проекту."] },
  { q: "Что в V-model лекции стоит напротив этапа detailed design?", options: ["Component test", "Unit test", "Software integration", "Acceptance test"], answer: 0,
    why: "Детальный проект описывает компоненты, и на той же высоте справа стоит component test.",
    wrong: [null, "Unit test стоит напротив code & debug.", "Software integration стоит напротив preliminary design.", "Acceptance test стоит напротив software requirements."] },
  { q: "Что относится к static analysis?", options: ["Прогон модуля с граничными значениями", "Замер времени ответа сервера", "Формальный разбор кода командой без запуска", "Проход всех ветвей на тестовых данных"], answer: 2,
    why: "Это code inspection: код изучают, не выполняя его.",
    wrong: ["Программа запускается — это dynamic analysis.", "Замер требует работающей системы, это dynamic.", null, "Чтобы пройти ветви на данных, код нужно выполнить."] },
  { q: "Поле принимает целое x при условии x > -5 и x < 5. Какой набор берёт по одному значению из каждого класса?", options: ["-3, 0, 3", "-10, 0, 10", "-10, -8, 10", "0, 5, 10"], answer: 1,
    why: "Три класса: x ≤ -5, от -4 до 4 и x ≥ 5; значения -10, 0, 10 представляют каждый по разу.",
    wrong: ["Все три значения из допустимого класса.", null, "Допустимый класс не проверен.", "Нет значения из класса x ≤ -5, а 5 и 10 из одного класса."] },
  { q: "Поле «Тариф» принимает только Basic, Pro или Max. Сколько классов эквивалентности даёт рекомендация лекции для набора значений?", options: ["Один", "Четыре", "Три", "Два"], answer: 3,
    why: "Для дискретного набора берут два класса: допустимое значение и недопустимое.",
    wrong: ["Тогда недопустимый ввод останется без проверки.", "Четыре получится, если каждое значение считать отдельным классом; это возможно при разном поведении, но рекомендация лекции — два.", "Три класса рекомендуют для диапазона (ниже, внутри, выше).", null] },
  { q: "Что произойдёт в C-коде if (i = TRUE) ... else ... при исходном i = FALSE?", options: ["Выполнится ветка else", "Программа не скомпилируется", "Выполнится ветка if", "Не выполнится ни одна ветка"], answer: 2,
    why: "Один знак = присваивает i значение TRUE, и условие становится истинным. Нужно было ==.",
    wrong: ["Так было бы при сравнении ==, а здесь присваивание.", "Присваивание в условии в C допустимо, компилятор максимум предупредит.", null, "В if-else всегда выполняется одна из веток."] },
  { q: "Дан код: if (x < 0) x = -x; print(x). Какой минимальный набор даёт 100% branch coverage?", options: ["x = -2", "x = -2 и x = 3", "x = 3", "x = -2 и x = -7"], answer: 1,
    why: "Нужны оба исхода условия: true (-2) и false (3).",
    wrong: ["Все операторы выполнятся, но исход false не проверен.", null, "Проверен только исход false, присваивание даже не выполнится.", "Оба значения дают один и тот же исход true."] },
  { q: "Какой набор числа проходов обычного цикла while называет лекция для loop testing?", options: ["Ноль, один, больше одного", "Один, два, три", "Только максимальное число", "Чётное и нечётное"], answer: 0,
    why: "Цикл нужно пропустить, выполнить ровно один раз и выполнить несколько раз.",
    wrong: [null, "Пропуск цикла не проверен, а это частый источник ошибок.", "Один случай не показывает поведение при нуле и одном проходе.", "Чётность не связана со структурой цикла."] },
  { q: "FindMean получает файл с оценками [4, -2, 8]. Что должно быть напечатано?", options: ["Среднее 3.33", "Сообщение No scores found", "Среднее 4", "Среднее 6"], answer: 3,
    why: "Учитываются только положительные: (4 + 8) / 2 = 6.",
    wrong: ["Так вышло бы, если бы -2 вошла в сумму и счётчик.", "Положительные оценки есть, значит NumberOfScores > 0.", "12 разделили на 3, но отрицательная оценка не увеличивает счётчик.", null] },
  { q: "Когда в FindMean управление переходит из узла 7 в узел 9 (No scores found)?", options: ["Когда сумма учтённых оценок получилась больше нуля", "Только тогда, когда файл оценок совсем пуст", "Когда в файле нет ни одной положительной оценки", "Когда последняя оценка в файле отрицательная"], answer: 2,
    why: "Узел 9 выполняется при NumberOfScores = 0: файл пуст или все значения не положительные.",
    wrong: ["Положительная сумма означает, что счётчик больше нуля, и идём в узел 8. Подпись на слайде здесь ошибочна.", "Файл [-3] тоже приводит в узел 9.", null, "Одна последняя оценка не обнуляет уже накопленный счётчик."] },
  { q: "Почему в FindMean нельзя достичь 100% statement coverage одним запуском?", options: ["Узлы 8 и 9 — взаимоисключающие ветки", "Цикл нельзя пропустить", "Узлы 4 и 5 не могут выполниться в одном запуске", "Число путей бесконечно"], answer: 0,
    why: "Условие 7 проверяется один раз за запуск, поэтому выполняется либо 8, либо 9.",
    wrong: [null, "while пропускается при пустом файле, и это не мешает покрытию.", "В цикле на разных проходах могут выполниться и 4, и 5.", "Бесконечность путей мешает path coverage, а не покрытию операторов."] },
  { q: "Спецификация требует экспорт в PDF, но разработчик его не написал. Что вернее всего это обнаружит?", options: ["Statement testing", "Branch testing", "Black-box testing", "Path testing"], answer: 2,
    why: "Тесты по спецификации проверят требуемую функцию, даже если в коде её нет.",
    wrong: ["Покрывает только написанные операторы.", "Нет кода функции — нет и её ветвей.", null, "Пути строятся по существующему коду."] },
  { q: "В программе есть недокументированная команда, открывающая отладочное меню. Какой подход скорее её заметит?", options: ["Black box по спецификации", "White box: изучение и покрытие кода", "Acceptance testing клиентом", "Equivalence partitioning по требованиям"], answer: 1,
    why: "Лишняя ветка видна в коде: чтобы покрыть её, придётся разобраться, что она делает.",
    wrong: ["О лишнем поведении спецификация молчит, тестов на него не будет.", null, "Клиент проверяет свои требования, а не скрытые команды.", "Классы строятся из требований, где этой команды нет."] },
  { q: "В коде два независимых if подряд без else. Что верно?", options: ["Branch coverage требует четыре теста, path — два", "Statement coverage требует четыре теста", "Branch и path coverage всегда совпадают", "Branch coverage хватает двух тестов, путей же четыре"], answer: 3,
    why: "Тесты «оба true» и «оба false» дают все исходы, а сочетаний исходов 2 × 2 = 4.",
    wrong: ["Числа перепутаны местами.", "Один тест с обоими true выполняет все операторы.", "Path учитывает сочетания ветвей и потому строже.", null] },
];

export const TERMS: Term[] = [
  { lecture: 0, term: "Функциональное тестирование", en: "Functional testing", def: "Проверка того, что делает система, по функциональным требованиям." },
  { lecture: 0, term: "Нефункциональное тестирование", en: "Non-functional testing", def: "Проверка того, насколько хорошо работает система: скорость, надёжность, удобство и другие свойства." },
  { lecture: 0, term: "Регрессионное тестирование", en: "Regression testing", def: "Повторная проверка после изменений, не сломалось ли то, что уже работало." },
  { lecture: 0, term: "Модульное тестирование", en: "Unit testing", def: "Проверка отдельной подсистемы или мелкого куска кода разработчиком." },
  { lecture: 0, term: "Интеграционное тестирование", en: "Integration testing", def: "Проверка интерфейсов и взаимодействия между подсистемами." },
  { lecture: 0, term: "Системное тестирование", en: "System testing", def: "Проверка всей системы на соответствие функциональным и нефункциональным требованиям." },
  { lecture: 0, term: "Приёмочное тестирование", en: "Acceptance testing", def: "Проверка клиентом, что система отвечает его требованиям и готова к использованию." },
  { lecture: 0, term: "V-модель", en: "V-model", def: "Модель, в которой каждому этапу разработки соответствует свой уровень тестирования." },
  { lecture: 0, term: "Статический анализ", en: "Static analysis", def: "Проверка кода без его запуска: чтение, разборы и инструменты." },
  { lecture: 0, term: "Динамический анализ", en: "Dynamic analysis", def: "Проверка программы путём её выполнения на тестовых данных." },
  { lecture: 0, term: "Чёрный ящик", en: "Black-box testing", def: "Тестирование по входам и выходам без знания внутреннего кода." },
  { lecture: 0, term: "Белый ящик", en: "White-box testing", def: "Тестирование, в котором тесты строятся по внутренней логике кода." },
  { lecture: 0, term: "Разбиение на классы эквивалентности", en: "Equivalence partitioning", def: "Деление входных данных на группы с одинаковой обработкой, из каждой берут представителя." },
  { lecture: 0, term: "Покрытие операторов", en: "Statement coverage", def: "Доля операторов кода, выполненных тестами." },
  { lecture: 0, term: "Покрытие ветвей", en: "Branch coverage", def: "Доля исходов условий, проверенных тестами." },
  { lecture: 0, term: "Тестирование путей", en: "Path testing", def: "Проверка маршрутов выполнения программы от начала до конца." },
  { lecture: 0, term: "Тестирование циклов", en: "Loop testing", def: "Проверка цикла при нуле, одном и нескольких проходах." },
];
