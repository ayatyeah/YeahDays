/** SQAT, лекция 1: основы SQA, стандарты, терминология и роли. */

import type { Part, Question, Term } from "../../types";

export const PARTS: Part[] = [
  {
    block: { ru: "Основы качества", en: "Quality basics" },
    title: { ru: "Тестирование и обеспечение качества", en: "Testing and quality assurance" },
    notes: {
      ru: `## Почему нельзя проверить всё
- Полностью протестировать любой нетривиальный модуль или систему **невозможно**.
- **Теоретическое ограничение**: **halting problem** (проблема остановки). Не существует универсального алгоритма, который для любой программы и любого входа скажет, завершится она или зациклится.
- **Практическое ограничение**: на перебор всех вариантов не хватит ни времени, ни денег.
> Со слайда: внутри цикла есть 5 разных маршрутов по ветвлениям, а цикл выполняется 200 раз. Маршрутов получается 5 в степени 200, это число примерно из 140 цифр.
>* Дейкстра: **testing can show the presence of bugs, not their absence**. Упавший тест доказывает, что дефект есть. Тысяча пройденных тестов не доказывает, что дефектов нет.
## Три способа бороться с дефектами (Fault Handling)
- **Fault Avoidance** (предотвращение): не дать дефекту появиться или остаться до запуска. Сюда входят **Design Methodology** (методика проектирования), **Verification** (проверка соответствия спецификации), **Configuration Management** (управление версиями и изменениями), **Reviews** (просмотры).
- **Fault Detection** (обнаружение): найти то, что уже есть. Это **Testing** и **Debugging**.
- **Fault Tolerance** (отказоустойчивость): система продолжает работать, даже если дефект проявился. Это **Atomic Transactions** (операция выполняется целиком или не выполняется совсем) и **Modular Redundancy** (дублирующие модули подменяют сломавшийся или голосуют за результат).
>* Avoid — не допустить, Detect — найти, Tolerate — пережить.
## Testing и Debugging
::vs
# Testing
- Показывает, что проблема **есть**
- **Unit**: отдельный модуль
- **Integration**: стыки модулей
- **System**: вся система
# Debugging
- Ищет **причину** и устраняет её
- **Correctness Debugging**: результат неверный
- **Performance Debugging**: результат верный, но медленно
::
## QA шире тестирования
- **Quality Assurance** включает тестирование как одну из частей. Кроме Fault Avoidance, Fault Detection и Fault Tolerance в QA входит **Usability Testing** (удобство для пользователя): **Scenario**, **Prototype** и **Product Testing**.
- Reviews делятся на **Walkthrough** (автор сам проводит коллег по своей работе, обстановка менее формальная) и **Inspection** (формальная проверка с ролями, чек-листом и протоколом).
## Вопрос на экзамене
::ask
? Why is exhaustive testing impossible?
= There are theoretical limits (the halting problem) and practical limits: the number of inputs and execution paths is so large that testing them all costs too much time and money.
? What is the difference between QA and testing?
= Testing detects faults by running the software. QA is broader: it also prevents faults (reviews, verification, configuration management), tolerates them and checks usability.
::`,
      en: `## Why you cannot test everything
- Completely testing any nontrivial module or system is **impossible**.
- **Theoretical limit**: the **halting problem**. No general algorithm can tell, for every program and input, whether it will finish or loop forever.
- **Practical limit**: trying every case is prohibitive in time and cost.
> From the slide: the loop body has 5 different routes through its branches and the loop runs 200 times. That gives 5 to the power of 200 paths, a number about 140 digits long.
>* Dijkstra: **testing can show the presence of bugs, not their absence**. A failed test proves a defect exists. A thousand passed tests do not prove there are none.
## Three ways to handle faults
- **Fault Avoidance**: stop faults from appearing or surviving until the software runs. It includes **Design Methodology**, **Verification** (checking against the specification), **Configuration Management** (controlling versions and changes) and **Reviews**.
- **Fault Detection**: find what is already there, through **Testing** and **Debugging**.
- **Fault Tolerance**: the system keeps working even when a fault shows up. It uses **Atomic Transactions** (an operation happens completely or not at all) and **Modular Redundancy** (duplicate modules replace a broken one or vote on the result).
>* Avoid it, detect it, tolerate it.
## Testing and debugging
::vs
# Testing
- Reveals that there **is** a problem
- **Unit**: one module
- **Integration**: the joints between modules
- **System**: the whole system
# Debugging
- Locates the **cause** and removes it
- **Correctness Debugging**: wrong result
- **Performance Debugging**: right result, too slow
::
## QA is wider than testing
- **Quality Assurance** contains testing as one part. Besides fault avoidance, detection and tolerance it includes **Usability Testing**: **Scenario**, **Prototype** and **Product Testing**.
- Reviews split into **Walkthrough** (the author leads colleagues through the work, less formal) and **Inspection** (formal, with roles, a checklist and records).
## Exam question
::ask
? Why is exhaustive testing impossible?
= There are theoretical limits (the halting problem) and practical limits: the number of inputs and execution paths is so large that testing them all costs too much time and money.
? What is the difference between QA and testing?
= Testing detects faults by running the software. QA is broader: it also prevents faults (reviews, verification, configuration management), tolerates them and checks usability.
::`,
    },
    short: {
      ru: "- Тесты показывают **наличие** дефектов, но не их отсутствие.\n- Fault Handling: **Avoidance**, **Detection**, **Tolerance**.\n- QA шире тестирования.",
      en: "- Tests show the **presence** of defects, not their absence.\n- Fault handling: **avoidance**, **detection**, **tolerance**.\n- QA is wider than testing.",
    },
  },
  {
    title: { ru: "SQA, план SQAP и элементы SQA", en: "SQA, the SQAP and the elements of SQA" },
    notes: {
      ru: `## Что такое SQA
- **Software Quality Assurance (SQA)** — постоянный процесс, который обеспечивает соответствие продукта принятым в организации стандартам качества. Качество задают **quality factors** (какие свойства важны: надёжность, удобство и т. д.) и **quality metrics** (числа, которыми эти свойства измеряют).
- SQA идёт **через всю разработку**: требования, проектирование, код, релиз. Это не этап «в конце перед выпуском».
> фактор — надёжность, метрика — среднее время между отказами (MTBF).
## SQAP и SRS: не путать
::vs
# SRS: что делать
- Software Requirements Specification
- Требования к продукту
- «Страница поиска открывается не дольше 2 секунд»
# SQAP: как убедиться
- Software Quality Assurance Plan
- Процедуры, техники и инструменты
- «Перед каждым релизом проводим нагрузочный тест, отчёт проверяет QA lead»
::
Качеством занимаются на всём круге разработки. На слайде он показан схемой:
::flow
- Development :: research, analysis
- Baseline System :: prototype, design
- Production :: planning, testing
- Release to Market :: deliver, support
::
>! Слово «Planing» на схеме — опечатка, нужно planning.
## 10 элементов SQA
::cards
- @scales Software engineering standards :: Следовать принятым стандартам.
- @eye Technical reviews and audits :: Reviews ищут дефекты в рабочих материалах, audits проверяют соблюдение процесса.
- @flask Software testing :: Контроль качества, поиск дефектов запуском.
- @bug Error collection and analysis :: Собирать данные об ошибках и понимать, откуда они берутся.
- @arrows-clockwise Change management :: Изменения не должны ломать качество.
- @books Educational programs :: Обучать команду.
- @users Vendor management :: Следить за качеством того, что берут у поставщиков и подрядчиков.
- @shield-check Security management :: Защита данных и системы от злоумышленников.
- @heart Safety :: Сбой не должен причинить вред людям или имуществу.
- @warning Risk management :: Заранее находить риски и готовить меры.
::
>* Security — защита системы **от** людей с плохими намерениями. Safety — защита людей **от** системы.
>* Четыре группы: проверяем (standards, reviews, testing), учимся (errors, education), управляем (change, vendor, risk), защищаем (security, safety).
## Вопрос на экзамене
::ask
? What is an SQAP and how is it related to the SRS?
= The Software Quality Assurance Plan describes the procedures, techniques and tools used to make sure the product meets the requirements. The SRS defines those requirements; the SQAP defines how conformance to them is ensured.
::`,
      en: `## What SQA is
- **Software Quality Assurance (SQA)** is an ongoing process that ensures the product complies with the organization's quality specifications. These are expressed as **quality factors** (which properties matter: reliability, usability and so on) and **quality metrics** (the numbers that measure them).
- SQA runs **through the whole development**: requirements, design, code, release. It is not a stage at the very end.
> the factor is reliability, the metric is mean time between failures (MTBF).
## SQAP versus SRS
::vs
# SRS: what to do
- Software Requirements Specification
- The product requirements
- "The search page opens within 2 seconds"
# SQAP: how to make sure
- Software Quality Assurance Plan
- Procedures, techniques and tools
- "Before each release we run a load test and the QA lead reviews the report"
::
Quality work covers the whole circle of development. The slide shows it as a diagram:
::flow
- Development :: research, analysis
- Baseline System :: prototype, design
- Production :: planning, testing
- Release to Market :: deliver, support
::
>! "Planing" on the picture is a typo for planning.
## The 10 elements of SQA
::cards
- @scales Software engineering standards :: Follow agreed standards.
- @eye Technical reviews and audits :: Reviews find defects in work products, audits check that the process is followed.
- @flask Software testing :: Quality control, finding defects by running the software.
- @bug Error collection and analysis :: Gather error data and understand where errors come from.
- @arrows-clockwise Change management :: Changes must not damage quality.
- @books Educational programs :: Train the team.
- @users Vendor management :: Watch the quality of what comes from suppliers and contractors.
- @shield-check Security management :: Protect data and the system from attackers.
- @heart Safety :: A failure must not harm people or property.
- @warning Risk management :: Identify risks early and prepare responses.
::
>* Security protects the system **from** hostile people. Safety protects people **from** the system.
>* Four groups: we check (standards, reviews, testing), learn (errors, education), manage (change, vendors, risk) and protect (security, safety).
## Exam question
::ask
? What is an SQAP and how is it related to the SRS?
= The Software Quality Assurance Plan describes the procedures, techniques and tools used to make sure the product meets the requirements. The SRS defines those requirements; the SQAP defines how conformance to them is ensured.
::`,
    },
    short: {
      ru: "- SQA — постоянный процесс по всему циклу разработки.\n- **SRS** — что делать, **SQAP** — как обеспечить соответствие.\n- Элементов SQA **10**.",
      en: "- SQA is an ongoing process across the whole life cycle.\n- **SRS** says what, **SQAP** says how conformance is ensured.\n- SQA has **10** elements.",
    },
  },
  {
    title: { ru: "11 активностей SQA", en: "The 11 SQA activities" },
    notes: {
      ru: `## Планирование
- **1. Creating an SQA Management Plan**: как будет вестись SQA в проекте, какой подход, какие инженерные работы и есть ли в команде нужные навыки.
- **2. Setting the Checkpoints**: контрольные точки, на которых оценивают качество работ и соблюдение графика.
## Инженерная часть
- **3. Applying Software Engineering Techniques**: приёмы, помогающие получить хорошую спецификацию. Сведения собирают через интервью и **FAST**, затем оценивают объём проекта: **WBS** (Work Breakdown Structure, разбиение работ на части), **SLOC** (Source Lines of Code, строки кода), **FP** (Function Points, объём в функциональных точках).
>! На слайде FAST расшифрован как Functional Analysis System Technique. В литературе о сборе требований FAST обычно — Facilitated Application Specification Technique (совместные встречи заказчика и разработчиков). Также правильно Function Points, а не «functional point».
- **4. Executing Formal Technical Reviews (FTR)**: встреча технических специалистов, где обсуждают требования к качеству и качество дизайна прототипа. Ошибки находятся **рано**, и переделок позже меньше.
- **5. Having a Multi-Testing Strategy**: не полагаться на один вид тестирования, проверять продукт с разных сторон.
## Контроль процесса и изменений
- **6. Enforcing Process Adherence**: добиваться, чтобы разработка **шла по** установленным процедурам.
- **7. Controlling Change**: ручные процедуры и инструменты: проверить запрос на изменение, оценить его характер, ограничить последствия. Действует и в разработке, и в сопровождении.
- **8. Measuring Change Impact**: после исправления дефекта проверить две вещи: дефект действительно исправлен (**retesting**) и исправление не сломало остальное (**regression testing**). Метрики помогают следить за изменениями и вовремя принимать корректирующие меры.
- **9. Performing SQA Audits**: сравнить **фактический** процесс с установленным и проверить, что написанное в статус-отчётах действительно сделано. Так выявляют **non-compliance** (несоответствия).
## Документы и люди
- **10. Maintaining Records and Reports**: хранить результаты тестов, аудитов, ревью, запросы на изменения и делиться нужным со stakeholders.
- **11. Managing Good Relations**: мир между QA и разработчиками. Высокомерие с любой стороны вредит качеству проекта.
## Чем похожие отличаются
- **Process adherence** (6) — заставляем следовать процессу по ходу работы. **Audit** (9) — проверяем, следовали ли на самом деле.
- **FTR** (4) смотрит на **технический результат** (дизайн, требования), **audit** — на **соблюдение процесса**.
- **Controlling change** (7) управляет самим изменением, **measuring impact** (8) измеряет, что оно затронуло.
>* Порядок: план → точки → техники → ревью → тесты → дисциплина → изменения → влияние → аудит → записи → отношения.
## Вопрос на экзамене
::ask
? Name any five SQA activities and explain one of them.
= SQA management plan, checkpoints, formal technical reviews, multi-testing strategy, SQA audits. An audit compares the actual process with the defined one and exposes non-compliance.
::`,
      en: `## Planning
- **1. Creating an SQA Management Plan**: how SQA will be done in the project, which approach, which engineering activities, and whether the team has the right skills.
- **2. Setting the Checkpoints**: points at which the quality of the work and the schedule are evaluated.
## Engineering
- **3. Applying Software Engineering Techniques**: methods that help produce a good specification. Information is gathered through interviews and **FAST**, then the project is estimated with **WBS** (Work Breakdown Structure), **SLOC** (Source Lines of Code) and **FP** (Function Points).
>! The slide expands FAST as Functional Analysis System Technique. In requirements gathering FAST usually means Facilitated Application Specification Technique (joint meetings of customers and developers). The correct term is also Function Points, not "functional point".
- **4. Executing Formal Technical Reviews (FTR)**: a meeting of technical staff on the quality requirements and the design quality of the prototype. Errors are found **early**, so there is less rework later.
- **5. Having a Multi-Testing Strategy**: do not rely on a single testing approach; test the product from several angles.
## Process and change control
- **6. Enforcing Process Adherence**: make sure development **sticks to** the defined procedures.
- **7. Controlling Change**: manual procedures and tools to validate a change request, evaluate its nature and control its effect, during both development and maintenance.
- **8. Measuring Change Impact**: after a defect fix check two things: the defect is really fixed (**retesting**) and the fix broke nothing else (**regression testing**). Metrics help track changes and trigger corrective action.
- **9. Performing SQA Audits**: compare the **actual** process with the established one and check that what status reports claim was really done. This exposes **non-compliance**.
## Records and people
- **10. Maintaining Records and Reports**: keep test results, audit results, review reports and change requests, and share what is needed with stakeholders.
- **11. Managing Good Relations**: harmony between QA and developers. A superior attitude on either side hurts project quality.
## Telling similar ones apart
- **Process adherence** (6) makes people follow the process as they work. An **audit** (9) checks whether they actually did.
- An **FTR** (4) looks at the **technical product** (design, requirements), an **audit** at **process compliance**.
- **Controlling change** (7) manages the change itself, **measuring impact** (8) finds what it affected.
>* Order: plan → checkpoints → techniques → reviews → testing → discipline → change → impact → audit → records → relations.
## Exam question
::ask
? Name any five SQA activities and explain one of them.
= SQA management plan, checkpoints, formal technical reviews, multi-testing strategy, SQA audits. An audit compares the actual process with the defined one and exposes non-compliance.
::`,
    },
    short: {
      ru: "- 11 активностей: от плана SQA до отношений в команде.\n- **FTR** — ранняя проверка дизайна, **audit** — проверка соблюдения процесса.\n- После фикса проверяем и сам дефект, и влияние на остальное.",
      en: "- 11 activities, from the SQA plan to team relations.\n- **FTR** checks the design early, an **audit** checks process compliance.\n- After a fix check both the defect and the impact on the rest.",
    },
  },
  {
    title: { ru: "Стандарты: ISO 9000, CMMI, TMMi", en: "Standards: ISO 9000, CMMI, TMMi" },
    notes: {
      ru: `## ISO 9000
Семейство стандартов управления качеством. Опирается на **7 принципов**, помогающих делать продукты и услуги под потребности клиента.
::cards
- @user Customer focus :: Ориентация на клиента
- @flag Leadership :: Руководство задаёт цели и направление
- @users Engagement of people :: Вовлечённость людей
- @path Process approach :: Работа как связанные процессы
- @arrows-clockwise Improvement :: Постоянное улучшение
- @scales Evidence-based decision making :: Решения по данным, а не по ощущениям
- @link Relationship management :: Отношения с поставщиками и партнёрами
::
>* Клиент и лидер вовлекают людей в процесс, улучшают его по фактам и берегут отношения.
>! «SO 9000» на слайде — опечатка. Сверх слайда: ISO 9000 описывает основы и словарь, а сертифицируют организацию по **ISO 9001**.
## CMMI
**Capability Maturity Model Integration**: модель зрелости процессов. Появилась в software engineering, помогает улучшать процессы в проекте, отделе или всей организации. Уровней **пять**.
::ladder
- Initial :: Процессы непредсказуемы, плохо управляются, команда только реагирует
- Managed :: Процессы управляются **на уровне проекта**, работа часто всё ещё реактивная
- Defined :: Есть **общие стандарты организации**, проекты адаптируют их под себя, подход проактивный
- Quantitatively Managed :: Процессы **измеряются** и контролируются числами
- Optimizing :: Фокус на **постоянном улучшении** процессов
::
## TMMi
**Test Maturity Model integration**: построена по образцу CMMI, но про зрелость **тестирования** и управления качеством.
::ladder
- Initial :: На схеме без областей, тестирование хаотично
- Managed :: Test policy and strategy, test planning, monitoring and control, test design and execution, test environment
- Defined :: Test organization, training programme, test life cycle and integration, non-functional testing, peer reviews
- Measured :: Test measurement, product quality evaluation, advanced reviews
- Optimization :: Defect prevention, test process optimization, quality control
::
## CMMI и TMMi: сравнение
::table
 | CMMI | TMMi
О чём | Процессы разработки в целом | Процесс тестирования
Уровни 1–3 | Initial, Managed, Defined | Initial, Managed, Defined
Уровень 4 | **Quantitatively Managed** | **Measured**
Уровень 5 | **Optimizing** | **Optimization**
::
>* Лестница: хаос → управляем проектом → единый стандарт → измеряем → улучшаем.
## Вопрос на экзамене
::ask
? List the five CMMI maturity levels. What distinguishes level 3 from level 2?
= Initial, Managed, Defined, Quantitatively Managed, Optimizing. At level 2 processes are managed per project; at level 3 they are standardized for the whole organization, projects tailor them, and the approach is proactive.
::`,
      en: `## ISO 9000
A family of quality management standards built on **7 principles** that help align products and services with customer needs.
::cards
- @user Customer focus :: Start from what the customer needs
- @flag Leadership :: Leaders set goals and direction
- @users Engagement of people :: Everyone is involved
- @path Process approach :: Work seen as linked processes
- @arrows-clockwise Improvement :: Continual
- @scales Evidence-based decision making :: Decide from data, not impressions
- @link Relationship management :: With suppliers and partners
::
>* The customer and the leader engage people in a process, improve it using evidence and look after relationships.
>! "SO 9000" on the slide is a typo. Beyond the slide: ISO 9000 covers fundamentals and vocabulary; organizations are certified against **ISO 9001**.
## CMMI
**Capability Maturity Model Integration**: a process maturity model. It originated in software engineering and guides process improvement in a project, department or whole organization. It has **five** levels.
::ladder
- Initial :: Processes are unpredictable, poorly controlled and reactive
- Managed :: Processes are managed **per project** and often still reactive
- Defined :: **Organization-wide standards** that projects tailor; proactive
- Quantitatively Managed :: Processes are **measured** and controlled with numbers
- Optimizing :: Focus on **continuous process improvement**
::
## TMMi
**Test Maturity Model integration**: modelled on CMMI, but about the maturity of **testing** and quality management.
::ladder
- Initial :: No process areas on the picture, testing is chaotic
- Managed :: Test policy and strategy, test planning, monitoring and control, test design and execution, test environment
- Defined :: Test organization, training programme, test life cycle and integration, non-functional testing, peer reviews
- Measured :: Test measurement, product quality evaluation, advanced reviews
- Optimization :: Defect prevention, test process optimization, quality control
::
## CMMI versus TMMi
::table
 | CMMI | TMMi
About | Development processes in general | The testing process
Levels 1–3 | Initial, Managed, Defined | Initial, Managed, Defined
Level 4 | **Quantitatively Managed** | **Measured**
Level 5 | **Optimizing** | **Optimization**
::
>* The ladder: chaos → managed project → common standard → measure → improve.
## Exam question
::ask
? List the five CMMI maturity levels. What distinguishes level 3 from level 2?
= Initial, Managed, Defined, Quantitatively Managed, Optimizing. At level 2 processes are managed per project; at level 3 they are standardized for the whole organization, projects tailor them, and the approach is proactive.
::`,
    },
    short: {
      ru: "- ISO 9000: **7** принципов управления качеством.\n- CMMI: Initial, Managed, Defined, Quantitatively Managed, Optimizing.\n- TMMi: то же про тестирование; 4-й — **Measured**, 5-й — **Optimization**.",
      en: "- ISO 9000: **7** quality management principles.\n- CMMI: Initial, Managed, Defined, Quantitatively Managed, Optimizing.\n- TMMi: the same idea for testing; level 4 is **Measured**, level 5 **Optimization**.",
    },
  },
  {
    block: { ru: "Словарь", en: "Vocabulary" },
    title: { ru: "Терминология и роли", en: "Terminology and roles" },
    notes: {
      ru: `## Четыре термина
- **Reliability** (надёжность): насколько успешно наблюдаемое поведение системы соответствует спецификации. На слайде «confirms to» — опечатка, нужно **conforms to**.
- **Failure** (отказ): любое отклонение наблюдаемого поведения от заданного. Это то, что **видно** снаружи.
- **Error** (ошибочное состояние): система внутри уже в таком состоянии, что дальнейшая работа приведёт к отказу.
- **Fault (Bug)** (дефект): механическая или алгоритмическая **причина** error.
## Цепочка
::flow
- Fault :: Причина в коде или устройстве. Программист не обнулил сумму
- Error :: Неверное состояние внутри. В переменной лежит мусор
- Failure :: Видимое неверное поведение. В чеке неверный итог
::
- Fault может годами не проявляться, если этот участок не выполняется или данные «удачные».
>! Это терминология лекции. В **ISTQB** слово error означает **ошибку человека**, которая порождает defect, а тот может вызвать failure. На экзамене по этой лекции используйте определения выше.
## Примеры faults и errors
- **Faults in the interface specification**: клиенту нужно одно, а сервер предлагает другое; реализация не совпадает с требованиями.
- **Algorithmic faults**: **missing initialization** (не задано начальное значение), **branching errors** (переход слишком рано или слишком поздно), **missing test for nil** (не проверили пустую ссылку).
- **Mechanical faults** (очень трудно найти): на слайде пример — документация не соответствует реальным условиям или порядку эксплуатации.
- **Errors**: **stress or overload** (перегрузка), **capacity or boundary** (выход за ёмкость или границу), **timing** (неверное время или порядок событий), **throughput or performance** (не хватает скорости или пропускной способности).
> Stress — слишком большая нагрузка в моменте. Capacity — превышен предел объёма, например 1001-я запись при лимите 1000.
## Кто тестирует
::vs
# Developer
- Хорошо понимает систему
- Тестирует **бережно** («gently»)
- Нацелен на **delivery**: сдать в срок
# Independent tester
- Должен сначала изучить систему
- Пытается её **сломать**
- Нацелен на **quality**
::
Они дополняют друг друга: знание устройства плюс свежий и критичный взгляд.
## Вопрос на экзамене
::ask
? Explain the difference between fault, error and failure with an example.
= A fault is the cause (a missing initialization), an error is the resulting bad internal state (the variable holds garbage), a failure is the observed deviation from the specification (a wrong total on the receipt).
? Why is an independent tester useful?
= A developer tends to test gently and is driven by delivery. An independent tester tries to break the system and is driven by quality.
::`,
      en: `## Four terms
- **Reliability**: how successfully the observed behaviour of a system conforms to its specification. "confirms to" on the slide is a typo for **conforms to**.
- **Failure**: any deviation of observed behaviour from specified behaviour. It is what you **see** from outside.
- **Error**: the system is internally in a state from which further processing will lead to a failure.
- **Fault (Bug)**: the mechanical or algorithmic **cause** of an error.
## The chain
::flow
- Fault :: The cause in code or hardware. The total was never initialized
- Error :: A wrong internal state. The variable holds garbage
- Failure :: Visible wrong behaviour. The receipt shows a wrong total
::
- A fault can stay hidden for years if that code never runs or the data happens to be harmless.
>! This is the lecture's terminology. In **ISTQB** an error is a **human mistake** that produces a defect, which may cause a failure. In an exam on this lecture use the definitions above.
## Examples of faults and errors
- **Faults in the interface specification**: the client needs one thing and the server offers another; the implementation does not match the requirements.
- **Algorithmic faults**: **missing initialization**, **branching errors** (branching too soon or too late), **missing test for nil**.
- **Mechanical faults** (very hard to find): the slide's example is documentation that does not match actual conditions or operating procedures.
- **Errors**: **stress or overload**, **capacity or boundary**, **timing** (wrong moment or order of events), **throughput or performance**.
> Stress is too much load at once. Capacity is a size limit exceeded, such as record 1001 when the limit is 1000.
## Who tests
::vs
# Developer
- Understands the system
- Tests it **gently**
- Driven by **delivery**
# Independent tester
- Must learn the system first
- Tries to **break** it
- Driven by **quality**
::
They complement each other: inside knowledge plus a fresh, critical view.
## Exam question
::ask
? Explain the difference between fault, error and failure with an example.
= A fault is the cause (a missing initialization), an error is the resulting bad internal state (the variable holds garbage), a failure is the observed deviation from the specification (a wrong total on the receipt).
? Why is an independent tester useful?
= A developer tends to test gently and is driven by delivery. An independent tester tries to break the system and is driven by quality.
::`,
    },
    short: {
      ru: "- **Fault** → **Error** → **Failure**: причина → состояние → видимый сбой.\n- **Reliability** — соответствие поведения спецификации.\n- Разработчик тестирует бережно, независимый тестировщик пытается сломать.",
      en: "- **Fault** → **Error** → **Failure**: cause → state → visible breakdown.\n- **Reliability** is conformance of behaviour to the specification.\n- A developer tests gently, an independent tester tries to break it.",
    },
  },
];

export const QUESTIONS: Question[] = [
  { q: "Все 5000 тестов модуля прошли успешно. Какой вывод корректен?", options: ["В модуле не осталось дефектов", "Эти тесты не выявили дефектов, но дефекты могут быть", "Все пути выполнения проверены", "Модуль можно больше не тестировать после изменений"], answer: 1,
    why: "По Дейкстре тестирование показывает наличие дефектов, но не их отсутствие.",
    wrong: ["Отсутствие дефектов тестированием не доказывается.", null, "Число путей даже в небольшой программе с циклом может быть астрономическим.", "Изменения могут сломать то, что уже работало."] },
  { q: "Три одинаковых модуля считают одно значение, и система берёт результат большинства. Что это?", options: ["Fault Avoidance", "Debugging", "Fault Tolerance", "Verification"], answer: 2,
    why: "Это Modular Redundancy: система продолжает работать, даже когда один модуль ошибся.",
    wrong: ["Avoidance не даёт дефекту появиться, а здесь переживают его проявление.", "Debugging ищет и устраняет причину дефекта.", null, "Verification проверяет соответствие спецификации до и во время разработки."] },
  { q: "Что из перечисленного относится к Fault Detection?", options: ["Integration Testing", "Configuration Management", "Atomic Transactions", "Design Methodology"], answer: 0,
    why: "Fault Detection объединяет Testing (Unit, Integration, System) и Debugging.",
    wrong: [null, "Это Fault Avoidance.", "Это Fault Tolerance.", "Это Fault Avoidance."] },
  { q: "Чем SQAP отличается от SRS?", options: ["SQAP описывает требования продукта, SRS описывает порядок их тестирования", "SQAP составляет заказчик о своих нуждах, SRS составляют тестировщики о тестах", "SQAP применяют только после релиза, SRS используют только до начала кодирования", "SRS задаёт требования, SQAP описывает, как обеспечить соответствие им"], answer: 3,
    why: "SQAP содержит процедуры, техники и инструменты, которые обеспечивают соответствие требованиям из SRS.",
    wrong: ["Роли перепутаны: требования находятся в SRS.", "Лекция не закрепляет документы за этими ролями, различие в содержании.", "SQAP действует на всём протяжении разработки.", null] },
  { q: "Что лучше всего описывает SQA?", options: ["Финальная проверка продукта перед релизом", "Постоянный процесс по всем этапам разработки", "Поиск и исправление дефектов в коде", "Набор автоматизированных тестов проекта"], answer: 1,
    why: "SQA охватывает все процессы от требований до релиза и обеспечивает соответствие стандартам качества.",
    wrong: ["SQA начинается с требований, а не перед релизом.", null, "Это debugging, лишь малая часть работы над качеством.", "Тесты входят в SQA, но не исчерпывают его."] },
  { q: "Команда проверяет качество библиотеки, купленной у стороннего поставщика. Какой это элемент SQA?", options: ["Change management", "Error collection and analysis", "Vendor management", "Educational programs"], answer: 2,
    why: "Vendor management отвечает за качество того, что поступает от поставщиков и подрядчиков.",
    wrong: ["Change management управляет изменениями в продукте.", "Это сбор и разбор данных об ошибках.", null, "Это обучение команды."] },
  { q: "Команда исправила дефект в расчёте скидки и проверяет, не сломались ли корзина и оплата. Какая это активность SQA?", options: ["Measuring change impact", "Setting the checkpoints", "Performing SQA audits", "Creating an SQA management plan"], answer: 0,
    why: "Нужно убедиться, что исправление совместимо с остальным проектом, то есть измерить влияние изменения.",
    wrong: [null, "Checkpoints задают точки оценки по этапам проекта.", "Аудит проверяет соблюдение процесса, а не поведение корзины.", "План составляют заранее, он не проверяет конкретный фикс."] },
  { q: "В статус-отчёте написано, что код-ревью проведены, а SQA проверяет, было ли это на самом деле. Что это?", options: ["Formal technical review", "Controlling change", "Multi-testing strategy", "SQA audit"], answer: 3,
    why: "Аудит сравнивает фактический процесс с установленным и проверяет, выполнено ли то, что указано в отчётах.",
    wrong: ["FTR оценивает технический результат, а не правдивость отчётов.", "Это управление запросами на изменения.", "Это использование разных видов тестирования.", null] },
  { q: "Главная польза Formal Technical Review на ранней стадии:", options: ["Заменяет всё последующее тестирование", "Находит ошибки рано и уменьшает переделки позже", "Измеряет скорость готовой системы под нагрузкой", "Фиксирует требования без права изменения"], answer: 1,
    why: "FTR обнаруживает ошибки на ранних этапах SDLC, пока исправить их дёшево.",
    wrong: ["Нужна multi-testing strategy, ревью тесты не заменяет.", null, "Это нагрузочное тестирование, и оно требует работающей системы.", "Изменения возможны, ими управляет change control."] },
  { q: "Какая пара «число принципов ISO 9000 — один из них» верна?", options: ["Пять, Defect prevention and control", "Семь, Test planning and monitoring", "Семь, Evidence-based decision making", "Десять, Vendor and risk management"], answer: 2,
    why: "Принципов семь, и решения на основе фактов — один из них.",
    wrong: ["Defect prevention — область 5-го уровня TMMi.", "Test planning — область 2-го уровня TMMi.", null, "Десять — это число элементов SQA, и vendor и risk management входят в них."] },
  { q: "В организации есть единый стандарт процессов, проекты адаптируют его под себя и действуют проактивно. Какой уровень CMMI?", options: ["Level 3, Defined", "Level 2, Managed", "Level 4, Quantitatively Managed", "Level 5, Optimizing"], answer: 0,
    why: "Общий стандарт организации и его адаптация проектами — признаки уровня Defined.",
    wrong: [null, "На уровне 2 процессы управляются по отдельным проектам и часто реактивны.", "Уровень 4 отличается количественным измерением, о нём здесь не сказано.", "Уровень 5 сосредоточен на постоянном улучшении."] },
  { q: "Как называется 4-й уровень TMMi?", options: ["Quantitatively Managed", "Defined", "Optimization", "Measured"], answer: 3,
    why: "В TMMi 4-й уровень называется Measured: измерение тестирования, оценка качества продукта, advanced reviews.",
    wrong: ["Так называется 4-й уровень CMMI.", "Это 3-й уровень.", "Это 5-й уровень.", null] },
  { q: "На каком уровне TMMi находится defect prevention?", options: ["Level 2", "Level 3", "Level 4", "Level 5"], answer: 3,
    why: "Defect prevention, оптимизация тестового процесса и quality control — это уровень Optimization.",
    wrong: ["На уровне 2 — политика, планирование, дизайн и выполнение тестов.", "На уровне 3 — организация тестирования, обучение, non-functional testing.", "На уровне 4 — измерения и оценка качества продукта.", null] },
  { q: "Программист забыл инициализировать переменную. Что это по терминологии лекции?", options: ["Failure", "Fault", "Reliability", "Error"], answer: 1,
    why: "Missing initialization — алгоритмический fault, то есть причина будущего ошибочного состояния.",
    wrong: ["Failure — видимое отклонение поведения, оно ещё не произошло.", null, "Reliability — мера соответствия поведения спецификации.", "Error — состояние системы, к которому этот дефект приводит при выполнении."] },
  { q: "Пользователь видит, что приложение показывает отрицательный остаток, хотя по спецификации это невозможно. Что он наблюдает?", options: ["Fault", "Error", "Failure", "Walkthrough"], answer: 2,
    why: "Наблюдаемое отклонение от заданного поведения — это failure.",
    wrong: ["Fault — скрытая причина, пользователь её не видит.", "Error — внутреннее состояние, ведущее к отказу.", null, "Walkthrough — вид ревью."] },
  { q: "Система рассчитана на 1000 записей и ломается на 1001-й. К какому типу из лекции это относится?", options: ["Capacity or boundary error", "Timing error", "Missing initialization", "Interface specification fault"], answer: 0,
    why: "Превышена граница ёмкости системы.",
    wrong: [null, "Timing error связан с моментом и порядком событий.", "Здесь дело не в начальном значении.", "Это несовпадение интерфейса или требований и реализации."] },
  { q: "Какое описание подходит независимому тестировщику по лекции?", options: ["Хорошо знает систему и тестирует бережно", "Должен изучить систему, пытается её сломать, нацелен на качество", "Знает код и нацелен на поставку в срок", "Не изучает систему и проверяет только успешные сценарии"], answer: 1,
    why: "Независимый тестировщик изучает систему, старается её сломать и движим качеством.",
    wrong: ["Это описание разработчика.", null, "Нацеленность на delivery — черта разработчика.", "Он должен изучить систему и как раз искать способы сломать её."] },
  { q: "Автор кода сам проводит коллег по своему решению в неформальной обстановке и собирает замечания. Что это?", options: ["Inspection", "SQA audit", "Walkthrough", "System testing"], answer: 2,
    why: "Walkthrough — вид review, где автор ведёт участников по своей работе.",
    wrong: ["Inspection формальнее: роли, чек-лист, протокол.", "Аудит проверяет соблюдение процесса.", null, "Это динамическая проверка всей системы с запуском."] },
];

export const TERMS: Term[] = [
  { lecture: 0, term: "Обеспечение качества ПО", en: "Software Quality Assurance (SQA)", def: "Постоянный процесс, обеспечивающий соответствие продукта стандартам качества на всех этапах разработки." },
  { lecture: 0, term: "План обеспечения качества", en: "SQAP", def: "Документ с процедурами, техниками и инструментами, которые обеспечивают соответствие требованиям." },
  { lecture: 0, term: "Спецификация требований", en: "SRS", def: "Документ, определяющий, что должна делать система." },
  { lecture: 0, term: "Формальное техническое ревью", en: "Formal Technical Review (FTR)", def: "Встреча технических специалистов для оценки требований и качества дизайна на ранней стадии." },
  { lecture: 0, term: "Аудит SQA", en: "SQA audit", def: "Проверка того, соответствует ли фактический процесс разработки установленному." },
  { lecture: 0, term: "Модель зрелости процессов", en: "CMMI", def: "Модель из пяти уровней для улучшения процессов проекта или организации." },
  { lecture: 0, term: "Модель зрелости тестирования", en: "TMMi", def: "Модель из пяти уровней, оценивающая зрелость процесса тестирования." },
  { lecture: 0, term: "Надёжность", en: "Reliability", def: "Мера того, насколько наблюдаемое поведение системы соответствует спецификации." },
  { lecture: 0, term: "Отказ", en: "Failure", def: "Любое отклонение наблюдаемого поведения от заданного." },
  { lecture: 0, term: "Ошибочное состояние", en: "Error", def: "Состояние системы, дальнейшая работа из которого приведёт к отказу." },
  { lecture: 0, term: "Дефект", en: "Fault (Bug)", def: "Механическая или алгоритмическая причина ошибочного состояния." },
  { lecture: 0, term: "Предотвращение дефектов", en: "Fault avoidance", def: "Меры, не дающие дефектам появиться или дойти до выполнения программы." },
  { lecture: 0, term: "Обнаружение дефектов", en: "Fault detection", def: "Поиск уже существующих дефектов тестированием и отладкой." },
  { lecture: 0, term: "Отказоустойчивость", en: "Fault tolerance", def: "Способность системы продолжать работу при проявлении дефекта." },
  { lecture: 0, term: "Проблема остановки", en: "Halting problem", def: "Невозможность универсально определить, завершится ли произвольная программа на заданном входе." },
];
