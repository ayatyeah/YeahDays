'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { PHASES, type FinalStudy, type FinalTask, type StudyProfile } from '@/lib/finalStudy';
import { Icon as YgIcon } from '@/components/yg/Icon';
import { EVENT_COURSES } from '@/lib/events/courses';
import StudyDesk from './StudyDesk';
import './desk.css';

const ICONS: Record<string, string> = {
  spark: 'star-four',
  plan: 'list-checks',
  check: 'check',
  clock: 'clock',
  book: 'book-open-text',
  arrow: 'arrow-right',
  lock: 'lock-simple',
  download: 'download-simple',
  chevron: 'caret-right',
  target: 'target',
};

function PI({ name, size = 18 }: { name: string; size?: number }) {
  return <YgIcon name={ICONS[name] ?? name} style={{ width: size, height: size, flex: 'none' }} />;
}

const PHASES_RU = ['Найти точку старта', 'Практика шагами', 'Собрать целое'];
const KIND_RU: Record<string, string> = { plan: 'план', focus: 'фокус', review: 'итог' };

const errors: Record<string, string> = {
  ai_unavailable: 'Сейчас не удалось составить план. Попробуй ещё раз или выбери обычный план — цель уже сохранена.',
  rate_limit: 'Подожди немного и попробуй снова.',
  unavailable: 'Не удалось загрузить рабочее пространство. Проверь соединение и попробуй снова.',
  consent_required: 'Разреши отправку контекста в Google Gemini, чтобы создать ИИ-план.',
  invalid_profile: 'Заполни цель, тему и сложность и выбери длительность занятия.',
  previous_task: 'Сначала выполни предыдущий шаг.',
  start_first: 'Сначала начни это задание.',
  unauthorized: 'Сессия закончилась. Войди снова.',
};

export type FinalView = 'dashboard' | 'plan' | 'progress';

export default function FinalWorkspace({ view = 'dashboard' }: { view?: FinalView }) {
  const { data: session } = useSession();
  return <Workspace key={session?.user?.id ?? 'loading'} view={view} />;
}

function Workspace({ view }: { view: FinalView }) {
  const { data: session, status } = useSession();
  const [study, setStudy] = useState<FinalStudy | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState('');
  const [showSetup, setShowSetup] = useState(false);

  useEffect(() => {
    if (status !== 'authenticated') return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);
    setError('');
    fetch('/api/final-study', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) throw Error('unauthorized');
        if (!response.ok) throw Error('unavailable');
        return response.json();
      })
      .then((data) => setStudy(data.study))
      .catch((fetchError) => {
        if (fetchError.name !== 'AbortError') {
          setError(fetchError.message === 'unauthorized' ? 'unauthorized' : 'unavailable');
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status, reload]);

  async function act(action: string, extra: Record<string, unknown> = {}) {
    if (busy) return false;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/final-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'unavailable');
      setStudy(data.study);
      if (action === 'complete') {
        setSelected('');
        setNotice('Задание выполнено. +10 XP');
      }
      if (action === 'reflection') setNotice('Итог сохранён.');
      if (action === 'survey') setNotice('Отклик сохранён.');
      if (action === 'create') {
        setNotice('План готов. Начнём с первого шага.');
        setShowSetup(false);
      }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'unavailable');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const next = study?.tasks.find((t) => !t.completedAt);
  const completed = study?.tasks.filter((t) => t.completedAt).length ?? 0;
  const task = study?.tasks.find((t) => t.id === selected) ?? next ?? study?.tasks[8];
  const course = EVENT_COURSES.find((c) => c.title === study?.profile.topic);
  const firstName = session?.user?.name ? session.user.name.split(' ')[0] : '';

  if (status === 'unauthenticated') {
    return (
      <div className="f-empty desk-root">
        <h1>Учебный стол</h1>
        <p>Войди, чтобы сохранить план.</p>
        <Link className="f-button" href="/login">
          Войти
        </Link>
      </div>
    );
  }

  return (
    <div className={`f-workspace f-simple-workspace desk-root desk-view-${view}`}>
      {(view !== 'dashboard' || showSetup) && (
        <div className="f-page-heading">
          <div>
            <span className="f-section-kicker">
              {view === 'progress' ? 'По шагам' : `Привет${firstName ? `, ${firstName}` : ''}`}
            </span>
            <h1>{view === 'progress' ? 'Ваш прогресс' : 'Учебный стол'}</h1>
          </div>
          {study && (
            <Link href="/progress" className="f-study-counter">
              <PI name="spark" size={18} />
              <strong>{completed * 10} XP</strong>
              <span>
                {completed}/9 заданий
              </span>
            </Link>
          )}
        </div>
      )}
      {showSetup && !study && (
        <button type="button" className="p-back-to-desk" onClick={() => setShowSetup(false)}>
          <PI name="caret-left" size={18} />
          К учебному столу
        </button>
      )}
      {error && (
        <div className="f-alert" role="alert">
          <p>{errors[error] ?? 'Не удалось сохранить. Попробуй ещё раз.'}</p>
          {loadError && (
            <button disabled={busy} onClick={() => setReload((n) => n + 1)}>
              Повторить
            </button>
          )}
          {error === 'unauthorized' && <Link href="/login">Войти</Link>}
        </div>
      )}
      {notice && (
        <p className="f-success" role="status">
          <PI name="check" size={18} />
          {notice}
        </p>
      )}
      {loading || status === 'loading' ? (
        <div className="f-loading" role="status">
          <span />
          Открываю…
        </div>
      ) : loadError ? null : view === 'dashboard' && (!showSetup || study) ? (
        <StudyDesk study={study} onCreate={() => setShowSetup(true)} />
      ) : !study ? (
        view === 'progress' ? (
          <section className="f-empty g-progress-empty">
            <PI name="spark" size={34} />
            <h2>Всё начинается с первого шага.</h2>
            <p>Создай план — и здесь появится прогресс.</p>
            <Link href="/app" className="f-button">
              Создать план
              <PI name="arrow" size={18} />
            </Link>
          </section>
        ) : (
          <Setup busy={busy} act={act} />
        )
      ) : view === 'progress' ? (
        <Progress study={study} busy={busy} act={act} />
      ) : (
        <>
          <section className="f-current-goal">
            <div>
              <span>{study.profile.topic}</span>
              <h2>{study.profile.goal}</h2>
            </div>
            <span className="f-pill">
              <PI name={study.source === 'ai' ? 'spark' : 'plan'} size={15} />
              {study.source === 'ai' ? 'Персональный' : 'Стандартный'}
            </span>
          </section>
          <div className="f-simple-study-grid">
            <div>
              {!next && (
                <p className="f-success">
                  <PI name="check" size={18} />
                  Все 9 заданий выполнены. Работы можно открыть ниже.
                </p>
              )}
              {task && (
                <Task
                  key={task.id}
                  task={task}
                  available={next?.id === task.id}
                  minutes={study.profile.minutes}
                  busy={busy}
                  act={act}
                />
              )}
              <details className="f-all-tasks" open={view === 'plan'}>
                <summary>
                  <PI name="plan" size={19} />
                  <span>Весь план</span>
                  <span>{completed}/9</span>
                </summary>
                <div className="f-route-list">
                  {PHASES.map((title, i) => (
                    <section key={title}>
                      <div className="f-phase-title">
                        <span className={study.tasks.filter((t) => t.phase === i + 1 && t.completedAt).length === 3 ? 'done' : ''}>
                          {i + 1}
                        </span>
                        <h3>{PHASES_RU[i]}</h3>
                      </div>
                      <div className="f-route-tasks">
                        {study.tasks
                          .filter((t) => t.phase === i + 1)
                          .map((t) => (
                            <button
                              className={task?.id === t.id ? 'selected' : ''}
                              aria-pressed={task?.id === t.id}
                              key={t.id}
                              onClick={() => setSelected(t.id)}
                            >
                              <PI name={t.completedAt ? 'check' : t.id === next?.id ? 'arrow' : 'lock'} size={18} />
                              <span>{t.title}</span>
                              <strong>{t.completedAt ? '+10' : '10'} XP</strong>
                            </button>
                          ))}
                      </div>
                    </section>
                  ))}
                </div>
              </details>
            </div>
            <aside className="f-simple-aside">
              <section className="f-next-guide">
                <span className="f-small-spark">
                  <PI name="clock" />
                </span>
                <h2>
                  Фокус
                  <br />
                  решает.
                </h2>
                <p>Одно задание. Примерно {study.profile.minutes} мин. Начни, когда будешь готов.</p>
                <div className="f-mini-progress">
                  <progress value={completed} max={9} aria-label="Выполнение плана" />
                  <span>{completed} из 9 заданий выполнено</span>
                </div>
              </section>
              <Link href={course ? `/events/courses/${course.id}` : '/events'} className="f-course-shortcut">
                <PI name="book" size={23} />
                <div>
                  <strong>{course?.title || 'Материалы курсов'}</strong>
                  <span>Конспекты и практика</span>
                </div>
                <PI name="arrow" size={18} />
              </Link>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function Setup({
  busy,
  act,
}: {
  busy: boolean;
  act: (action: string, extra?: Record<string, unknown>) => Promise<boolean>;
}) {
  const [profile, setProfile] = useState<StudyProfile>({
    goal: '',
    topic: '',
    difficulty: '',
    minutes: 15,
    mode: 'ai',
  });
  const [consent, setConsent] = useState(false);
  return (
    <form
      className="g-setup"
      onSubmit={(e) => {
        e.preventDefault();
        void act('create', {
          profile: { ...profile, difficulty: profile.difficulty.trim() || 'Начать с этой цели' },
          consent,
        });
      }}
    >
      <section className="g-plan-builder">
        <div className="g-builder-heading">
          <span>
            <PI name="spark" size={22} />
          </span>
          <div>
            <h2>План под вашу цель.</h2>
            <p>Цель и немного времени — этого достаточно.</p>
          </div>
        </div>
        <label htmlFor="study-topic">Что изучаешь?</label>
        <input
          id="study-topic"
          name="topic"
          required
          minLength={3}
          maxLength={120}
          value={profile.topic}
          onChange={(e) => setProfile({ ...profile, topic: e.target.value })}
          placeholder="например, Базы данных"
        />
        <label htmlFor="study-goal">Что хочешь понять?</label>
        <input
          id="study-goal"
          name="goal"
          autoComplete="off"
          required
          minLength={3}
          maxLength={240}
          value={profile.goal}
          onChange={(e) => setProfile({ ...profile, goal: e.target.value })}
          placeholder="например, Как выбрать метод исследования…"
        />
        <label htmlFor="study-difficulty">
          Что даётся сложнее? <span>Необязательно</span>
        </label>
        <textarea
          id="study-difficulty"
          name="difficulty"
          autoComplete="off"
          minLength={3}
          maxLength={400}
          rows={2}
          value={profile.difficulty}
          onChange={(e) => setProfile({ ...profile, difficulty: e.target.value })}
          placeholder="Тема, на которой застреваешь…"
        />
        <fieldset className="g-duration">
          <legend>Сколько времени?</legend>
          <div>
            {[5, 15, 25].map((n) => (
              <label key={n}>
                <input
                  type="radio"
                  name="minutes"
                  checked={profile.minutes === n}
                  onChange={() => setProfile({ ...profile, minutes: n })}
                />
                <span>
                  <PI name="clock" size={17} />
                  {n} мин
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="g-plan-style">
          <legend>Тип плана</legend>
          <div>
            {(['ai', 'standard'] as const).map((mode) => (
              <label key={mode}>
                <input
                  type="radio"
                  name="mode"
                  value={mode}
                  checked={profile.mode === mode}
                  onChange={() => setProfile({ ...profile, mode })}
                />
                <span>
                  <PI name={mode === 'ai' ? 'spark' : 'plan'} size={19} />
                  <strong>{mode === 'ai' ? 'ИИ-план' : 'Стандартный'}</strong>
                  <small>{mode === 'ai' ? 'Задания под вашу цель' : 'Общий порядок занятий'}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {profile.mode === 'ai' && (
          <label className="g-ai-consent">
            <input type="checkbox" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>
              Использовать Google Gemini для составления заданий по моей цели.{' '}
              <small>Не вписывай личные данные.</small>
            </span>
          </label>
        )}
        <button className="f-button" disabled={busy} type="submit">
          {busy ? 'Создаю план…' : 'Создать план'}
          <PI name="arrow" size={18} />
        </button>
        <p className="g-builder-footnote">9 коротких заданий. В своём темпе. Прогресс сохраняется.</p>
      </section>
    </form>
  );
}

function Task({
  task,
  available,
  minutes,
  busy,
  act,
}: {
  task: FinalTask;
  available: boolean;
  minutes: number;
  busy: boolean;
  act: (action: string, extra?: Record<string, unknown>) => Promise<boolean>;
}) {
  const [note, setNote] = useState(task.reflection);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    if (!task.startedAt || task.completedAt) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [task.startedAt, task.completedAt]);
  const seconds =
    now && task.startedAt
      ? Math.max(0, Math.floor(((task.completedAt ? Date.parse(task.completedAt) : now) - Date.parse(task.startedAt)) / 1000))
      : 0;
  return (
    <article className={`f-task-detail ${task.completedAt ? 'is-complete' : ''}`}>
      <div className="f-task-detail-top">
        <span className="f-task-category">
          <PI name={task.kind === 'focus' ? 'clock' : task.kind === 'review' ? 'book' : 'plan'} size={18} />
          {task.kind === 'review' ? 'Итог' : task.kind === 'focus' ? 'Фокус' : 'План'}
        </span>
        <span className="f-xp">{task.completedAt ? 'Получено: ' : '+'}10 XP</span>
      </div>
      <h2>{task.title}</h2>
      <p className="f-task-instruction">{task.instruction}</p>
      <details className="f-task-rationale">
        <summary>Зачем этот шаг?</summary>
        <p>{task.rationale}</p>
      </details>
      {task.startedAt && (
        <>
          <div className="f-timer">
            <PI name="clock" size={20} />
            <strong>
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
            </strong>
            <span>прошло времени{task.kind === 'focus' ? ` · цель — ${minutes} мин` : ''}</span>
          </div>
          <details className="f-reflection-editor" open={task.kind === 'review'}>
            <summary>
              Твой итог <span>Необязательно</span>
            </summary>
            <label className="f-note-label">
              Твой итог <span>(необязательно, только у тебя)</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Что попробовал? Что стало яснее? Что дальше?"
              />
            </label>
            <button
              className="f-text-link"
              disabled={busy || note === task.reflection}
              onClick={() => act('reflection', { taskId: task.id, reflection: note })}
            >
              Сохранить итог
            </button>
          </details>
        </>
      )}
      <div className="f-task-actions">
        {task.completedAt ? (
          <span className="f-completed-label">
            <PI name="check" />
            Выполнено
          </span>
        ) : available ? (
          <button
            className="f-button"
            disabled={busy}
            onClick={async () => {
              if (task.startedAt && note !== task.reflection && !(await act('reflection', { taskId: task.id, reflection: note }))) return;
              await act(task.startedAt ? 'complete' : 'start', { taskId: task.id });
            }}
          >
            {busy ? 'Сохраняю…' : task.startedAt ? 'Завершить' : 'Начать задание'}
            <PI name={task.startedAt ? 'check' : 'arrow'} size={18} />
          </button>
        ) : (
          <span className="f-muted">
            <PI name="lock" size={17} />
            Сначала выполни предыдущие шаги.
          </span>
        )}
      </div>
    </article>
  );
}

function Progress({
  study,
  busy,
  act,
}: {
  study: FinalStudy;
  busy: boolean;
  act: (action: string, extra?: Record<string, unknown>) => Promise<boolean>;
}) {
  const done = study.tasks.filter((t) => t.completedAt).length;
  const [ratings, setRatings] = useState({
    interest: study.survey?.interest ?? 0,
    motivation: study.survey?.motivation ?? 0,
    usefulness: study.survey?.usefulness ?? 0,
    comment: study.survey?.comment ?? '',
  });
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), study }, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'yeahgrind-my-study-plan.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const milestones: [number, string, string][] = [
    [1, 'Первый шаг', 'открыто за 1 задание'],
    [3, 'Набрали ход', 'открыто за 3 задания'],
    [6, 'В ритме', 'открыто за 6 заданий'],
    [9, 'Финиш', 'открыто за 9 заданий'],
  ];
  return (
    <>
      <section className="f-stat-row">
        <div>
          <span>Очки</span>
          <strong>
            {done * 10}
            <small> XP</small>
          </strong>
          <p>10 XP за каждое задание</p>
        </div>
        <div>
          <span>Шаги</span>
          <strong>
            {done}
            <small> / 9</small>
          </strong>
          <p>{Math.round((done / 9) * 100)}% плана</p>
        </div>
        <div>
          <span>Этапы</span>
          <strong>
            {[1, 3, 6, 9].filter((n) => done >= n).length}
            <small> / 4</small>
          </strong>
          <p>Маленькие поводы отметить</p>
        </div>
      </section>
      <div className="f-work-grid">
        <div>
          <section className="f-panel">
            <div className="f-block-heading">
              <h2>План</h2>
              <button className="f-text-link" disabled={busy} onClick={download}>
                <PI name="download" size={17} />
                Экспорт
              </button>
            </div>
            <div className="f-phase-progress">
              {PHASES.map((phase, i) => {
                const count = study.tasks.filter((t) => t.phase === i + 1 && t.completedAt).length;
                return (
                  <div key={phase}>
                    <div>
                      <span>{PHASES_RU[i]}</span>
                      <strong>{count}/3</strong>
                    </div>
                    <progress value={count} max={3} aria-label={PHASES_RU[i]} />
                  </div>
                );
              })}
            </div>
          </section>
          <section className="f-panel f-reflections">
            <h2>Итоги</h2>
            {study.tasks.some((t) => t.reflection) ? (
              study.tasks
                .filter((t) => t.reflection)
                .map((t) => (
                  <article key={t.id}>
                    <span>
                      Этап {t.phase} · {KIND_RU[t.kind] ?? t.kind}
                    </span>
                    <h3>{t.title}</h3>
                    <p>{t.reflection}</p>
                  </article>
                ))
            ) : (
              <div className="f-reflection-empty">
                <PI name="book" size={35} />
                <h3>Место для выводов.</h3>
                <p>Запиши итог в задании — он появится здесь.</p>
                <Link href="/learn" className="f-text-link">
                  Открыть план <PI name="arrow" size={16} />
                </Link>
              </div>
            )}
          </section>
        </div>
        <aside>
          <section className="f-panel">
            <h2>Этапы</h2>
            <div className="f-milestones">
              {milestones.map(([n, title, sub]) => (
                <div className={done >= n ? 'earned' : ''} key={n}>
                  <span>
                    <PI name={done >= n ? 'check' : 'spark'} size={22} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <small>{done >= n ? 'Получено' : sub}</small>
                  </div>
                </div>
              ))}
            </div>
            <p className="f-fine">Этапы отмечают участие, а не уровень знаний.</p>
          </section>
          <details className="f-feedback-drawer">
            <summary>
              Отклик <span>Необязательно</span>
            </summary>
            <form
              className="f-panel f-feedback"
              onSubmit={(e) => {
                e.preventDefault();
                void act('survey', ratings);
              }}
            >
              <h2>Как идёт?</h2>
              <p>Необязательно: поможет точнее описать ваш опыт.</p>
              {(['interest', 'motivation', 'usefulness'] as const).map((key) => (
                <label key={key}>
                  {key === 'interest'
                    ? 'Задания удерживают интерес'
                    : key === 'motivation'
                      ? 'Есть силы продолжать'
                      : 'Задания полезны для цели'}
                  <select value={ratings[key]} onChange={(e) => setRatings({ ...ratings, [key]: Number(e.target.value) })}>
                    <option value={0} disabled>
                      Выбери ответ
                    </option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} — {['Совершенно не согласен', 'Не согласен', 'Ни то ни другое', 'Согласен', 'Полностью согласен'][n - 1]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Что изменить?
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={ratings.comment}
                  onChange={(e) => setRatings({ ...ratings, comment: e.target.value })}
                />
              </label>
              <button
                className="f-button f-button-outline"
                disabled={busy || !ratings.interest || !ratings.motivation || !ratings.usefulness}
              >
                {busy ? 'Сохраняю…' : study.survey ? 'Обновить отклик' : 'Сохранить отклик'}
              </button>
              {study.survey && <p className="f-fine">Отклик сохранён в плане.</p>}
            </form>
          </details>
        </aside>
      </div>
    </>
  );
}
