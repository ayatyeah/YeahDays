'use client';
import styles from './chat.module.css';
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Modal from '@/components/ui/Modal';
import { Icon } from '@/components/yg/Icon';
import { useYg } from '@/components/yg/state';
import Markdown from '@/components/yg/Markdown';
import { haptic } from '@/lib/haptics';
import { AI_SCOPES, AI_ACCESS_VERSION, type AiScope } from '@/lib/aiAccess';
import type { ChatMessage } from '@/lib/aiChat';
import { ATTACH_ACCEPT, ATTACH_LIMITS, TEXT_EXTENSIONS, type AttachmentMeta } from '@/lib/chatAttachments';
type Thread = { id: string; title: string; messageCount: number; savedAt: string };
type SavedChat = { id: string; title: string; messages: ChatMessage[]; savedAt: string };
type Chat = { messages: ChatMessage[]; revision: number; busy: boolean; available: boolean };
type Picked = { id: string; file: File; url: string | null };

/** По умолчанию ИИ видит все данные YeahGrind; доступ можно снять одной кнопкой. */
const ALL_SCOPES: AiScope[] = AI_SCOPES.map(s => s.id);
const SUGGESTIONS = ['Объясни TCP и UDP на простом примере', 'Помоги подготовиться к экзамену', 'Как распределить задачи на сегодня?'];
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif'];
const mb = (n: number) => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' КБ' : (n / 1024 / 1024).toFixed(1) + ' МБ';

/* Иконки, которых нет в общем наборе. */
const Svg = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const Clip = () => <Svg d="M21 11.5 12.6 19.9a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8" />;
const FileIc = () => <Svg d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4" />;
const ArrowUp = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg>;
const Plus = () => <Svg d="M12 5v14M5 12h14" />;

/** Сбой сети браузер описывает по-английски («Failed to fetch») — показываем по-русски. */
const problem = (e: unknown) => e instanceof TypeError || e instanceof SyntaxError || (e instanceof DOMException && /Abort|Timeout/.test(e.name)) ? 'Нет связи' : (e as Error).message;

/** Проверка в браузере — только чтобы сразу подсказать; настоящая защита на сервере. */
function checkFile(f: File): string | null {
  const ext = f.name.includes('.') ? f.name.split('.').pop()!.toLowerCase() : '';
  if (!IMAGE_TYPES.includes(f.type) && f.type !== 'application/pdf' && !(TEXT_EXTENSIONS as readonly string[]).includes(ext)) return `«${f.name}»: можно фото, PDF и текстовые файлы`;
  if (f.size > ATTACH_LIMITS.fileBytes) return `«${f.name}» больше 5 МБ`;
  if (!f.size) return `«${f.name}» пустой`;
  return null;
}

/**
 * Печать ответа: сервер шлёт текст кусками, а на экран он выходит ровно,
 * по нескольку символов за кадр — чем больше отстали, тем быстрее догоняем.
 */
function useTypewriter() {
  const target = useRef(''); const shown = useRef(0); const raf = useRef(0); const last = useRef(0); const waiters = useRef<(() => void)[]>([]);
  const [text, setText] = useState(''); const [on, setOn] = useState(false);
  const tick = useCallback(function frame(now: number) {
    raf.current = 0;
    const left = target.current.length - shown.current;
    if (left <= 0) { waiters.current.splice(0).forEach(w => w()); return; }
    if (now - last.current >= 32) {
      last.current = now; shown.current += Math.max(4, Math.ceil(left / 4)); setText(target.current.slice(0, shown.current));
    }
    raf.current = requestAnimationFrame(frame);
  }, []);
  const start = useCallback(() => { target.current = ''; shown.current = 0; last.current = 0; setText(''); setOn(true); cancelAnimationFrame(raf.current); raf.current = 0; }, []);
  const push = useCallback((v: string) => { target.current += v; if (!raf.current) raf.current = requestAnimationFrame(tick); }, [tick]);
  const finish = useCallback(() => new Promise<void>(res => { if (document.visibilityState !== 'visible' || shown.current >= target.current.length) res(); else waiters.current.push(res); }), []);
  const stop = useCallback(() => { cancelAnimationFrame(raf.current); raf.current = 0; waiters.current.splice(0).forEach(w => w()); target.current = ''; shown.current = 0; setText(''); setOn(false); }, []);
  useEffect(() => () => { cancelAnimationFrame(raf.current); waiters.current.splice(0).forEach(w => w()); }, []);
  return { text, on, start, push, finish, stop };
}

/** Панель истории на телефоне: тянется за пальцем влево и закрывается. */
function useDrawerSwipe(open: boolean, close: () => void) {
  const st = useRef<{ x0: number; y0: number; id: number; dx: number; on: boolean | null } | null>(null);
  if (!open) st.current = null;
  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => { if (open && e.pointerType !== 'mouse') st.current = { x0: e.clientX, y0: e.clientY, id: e.pointerId, dx: 0, on: null }; },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const s = st.current; if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
      if (s.on === null) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; s.on = dx < 0 && Math.abs(dx) > Math.abs(dy); if (!s.on) return; e.currentTarget.setPointerCapture(e.pointerId); }
      if (!s.on) return;
      s.dx = Math.min(0, dx); e.currentTarget.style.transition = 'none'; e.currentTarget.style.transform = `translateX(${s.dx}px)`;
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const s = st.current; st.current = null; const el = e.currentTarget;
      if (!s?.on) return;
      el.style.transition = ''; el.style.transform = '';
      if (s.dx < -60) close();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => { st.current = null; e.currentTarget.style.transition = ''; e.currentTarget.style.transform = ''; },
  };
}

export default function ChatPage() {
  const { data, status } = useSession();
  if (status === 'loading') return null;
  if (!data?.user?.id) return <div className={styles.center}><p>Чтобы поговорить с ИИ, войди в аккаунт.</p><Link className={styles.primary} href="/login">Войти</Link></div>;
  return <Conversation key={data.user.id} />;
}

function Attachments({ list, local }: { list: AttachmentMeta[]; local?: Picked[] }) {
  return <div className={styles.files}>{list.map((a, i) => {
    const url = local?.[i]?.url;
    return url ? <img key={i} className={styles.thumb} src={url} alt={a.name} /> : <span key={i} className={styles.fileChip}><FileIc /><span>{a.name}</span><small>{mb(a.size)}</small></span>;
  })}</div>;
}

const Message = memo(function Message({ m, local }: { m: ChatMessage; local?: Picked[] }) {
  const mine = m.role === 'user';
  return <article className={mine ? styles.mine : styles.theirs}>
    {!mine && <span className={styles.avatar} aria-hidden="true"><Icon name="star-four" fill /></span>}
    <div className={styles.body}>
      {!!m.attachments?.length && <Attachments list={m.attachments} local={local} />}
      {m.text && (mine
        ? <div className={styles.bubble}><p>{m.text}</p></div>
        : <><Markdown className={styles.md} text={m.text} /><CopyButton text={m.text} /></>)}
    </div>
  </article>;
});

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" className={styles.copy + (done ? ' ' + styles.copied : '')} aria-label="Скопировать ответ"
    onClick={() => { void navigator.clipboard?.writeText(text).then(() => { haptic(); setDone(true); setTimeout(() => setDone(false), 1600); }); }}>
    <Icon name={done ? 'check' : 'copy'} />{done ? 'Скопировано' : 'Скопировать'}
  </button>;
}

function Conversation() {
  const [chat, setChat] = useState<Chat | null>(null); const [text, setText] = useState('');
  const [scopes, setScopes] = useState<AiScope[]>(ALL_SCOPES); const [draft, setDraft] = useState<AiScope[]>(ALL_SCOPES);
  const [accessOpen, setAccessOpen] = useState(false); const [preview, setPreview] = useState(''); const [previewError, setPreviewError] = useState(''); const [previewBusy, setPreviewBusy] = useState(false); const previewGeneration = useRef(0);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [sideOpen, setSideOpen] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [saved, setSaved] = useState<SavedChat | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [historyBusy, setHistoryBusy] = useState(false);
  const [visibleCount, setVisibleCount] = useState(40);
  const [files, setFiles] = useState<Picked[]>([]);
  const [pending, setPending] = useState<{ text: string; files: Picked[] } | null>(null);
  const [dragging, setDragging] = useState(false);
  const live = useTypewriter();
  const yg = useYg();
  // Свайп по чату на телефоне: вправо — открыть историю, влево — следующий раздел.
  yg.zones.current.chat = { prev: () => { setSideOpen(true); void loadHistory(); }, next: () => yg.go('/courses') };
  const operation = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const displayed = saved?.messages ?? chat?.messages ?? [];
  const alive = useRef(true); const generation = useRef(0); const retry = useRef({ text: '', access: '', id: '' }); const bottom = useRef<HTMLDivElement>(null);
  const etag = useRef('');
  const loading = useRef(false);
  /** Ошибка на экране — от фоновой загрузки: уберём её, как только связь вернётся. */
  const loadFailed = useRef(false);
  const stickToBottom = useRef(true);
  const apply = (data: Chat, g: number) => { if (alive.current && g === generation.current) setChat(old => !old || data.revision >= old.revision ? data : old); };
  const refresh = async (g: number) => {
    if (loading.current) return;
    loading.current = true;
    try {
      const r = await fetch('/api/ai/chat', { cache: 'no-store', headers: etag.current ? { 'If-None-Match': etag.current } : {}, signal: AbortSignal.timeout(12000) });
      if (loadFailed.current && (r.ok || r.status === 304)) { loadFailed.current = false; setError(''); }
      if (r.status === 304) return;
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      if (alive.current && g === generation.current) { etag.current = r.headers.get('etag') || ''; apply(d, g); }
    } catch (e) { if (alive.current && g === generation.current) { loadFailed.current = true; setError(problem(e)); } }
    finally { loading.current = false; }
  };
  useEffect(() => {
    alive.current = true;
    const load = () => { if (document.visibilityState === 'visible' && !operation.current) void refresh(generation.current); };
    load(); void loadHistory();
    const timer = setInterval(load, 15000);
    document.addEventListener('visibilitychange', load);
    return () => { alive.current = false; generation.current++; clearInterval(timer); document.removeEventListener('visibilitychange', load); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // При входе и при открытии другого чата — сразу к последнему сообщению, без прокрутки через всю историю.
  // Плавно — только когда в открытом чате появилось новое сообщение.
  const jumped = useRef<string | null>(null);
  const viewKey = chat ? (saved?.id ?? 'current') : null;
  useLayoutEffect(() => {
    if (!viewKey) return;
    const first = jumped.current !== viewKey; jumped.current = viewKey;
    if (first || stickToBottom.current) bottom.current?.scrollIntoView({ block: 'end', behavior: first ? 'instant' : 'smooth' });
  }, [viewKey, chat?.messages.length, pending, live.text.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (live.text && stickToBottom.current) bottom.current?.scrollIntoView({ block: 'end' }); }, [live.text]);

  function addFiles(list: FileList | File[]) {
    const next = [...files]; let problem = '';
    for (const f of Array.from(list)) {
      const bad = checkFile(f); if (bad) { problem = bad; continue; }
      if (next.length >= ATTACH_LIMITS.count) { problem = `Не больше ${ATTACH_LIMITS.count} файлов`; break; }
      if (next.reduce((n, p) => n + p.file.size, 0) + f.size > ATTACH_LIMITS.totalBytes) { problem = 'Все файлы вместе — не больше 10 МБ'; break; }
      next.push({ id: crypto.randomUUID(), file: f, url: IMAGE_TYPES.includes(f.type) && f.type !== 'image/heic' && f.type !== 'image/heif' ? URL.createObjectURL(f) : null });
    }
    setFiles(next); setError(problem);
  }
  function removeFile(id: string) { setFiles(old => { const f = old.find(x => x.id === id); if (f?.url) URL.revokeObjectURL(f.url); return old.filter(x => x.id !== id); }); }

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const message = text.trim() || (files.length ? 'Посмотри приложенные файлы' : '');
    if (operation.current || busy || chat?.busy || saved || !message) return;
    operation.current = true; const g = generation.current; const sending = files; setBusy(true); setError(''); loadFailed.current = false;
    if (retry.current.text !== message || retry.current.access !== scopes.join(',')) retry.current = { text: message, access: scopes.join(','), id: crypto.randomUUID() };
    const consent = scopes.length ? { accepted: true, version: AI_ACCESS_VERSION, scopes: [...scopes] } : null;
    const payload = JSON.stringify({ message, consent, requestId: retry.current.id, expectedRevision: chat?.revision, stream: true });
    stickToBottom.current = true; etag.current = ''; haptic(); setPending({ text: text.trim(), files: sending }); setText(''); setFiles([]); live.start();
    try {
      let init: RequestInit;
      if (sending.length) { const form = new FormData(); form.set('payload', payload); sending.forEach(p => form.append('file', p.file)); init = { method: 'POST', body: form }; }
      else init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload };
      const r = await fetch('/api/ai/chat', init);
      if (!(r.headers.get('content-type') || '').includes('ndjson') || !r.body) { const d = await r.json(); if (!r.ok) throw new Error(d.error); await live.finish(); apply(d, g); }
      else {
        const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = ''; let final: Chat | null = null;
        for (;;) {
          const { done, value } = await reader.read(); buf += dec.decode(value, { stream: !done }); const parts = buf.split('\n'); buf = done ? '' : parts.pop() || '';
          for (const line of parts) { if (!line.trim()) continue; const m = JSON.parse(line); if (m.t === 'delta') live.push(m.v); else if (m.t === 'reset') live.start(); else if (m.t === 'done') final = m.chat; else if (m.t === 'error') throw new Error(m.error); }
          if (done) break;
        }
        if (!final) throw new Error('Ответ оборвался. Сообщение можно отправить повторно.');
        await live.finish(); apply(final, g); haptic('success');
      }
      sending.forEach(p => p.url && URL.revokeObjectURL(p.url));
      if (alive.current && g === generation.current) retry.current = { text: '', access: '', id: '' };
    } catch (e) {
      if (alive.current && g === generation.current) { haptic('error'); void refresh(g); setError(problem(e)); setText(t => t || text); setFiles(f => f.length ? f : sending); }
    } finally { live.stop(); setPending(null); operation.current = false; if (alive.current && g === generation.current) setBusy(false); }
  }

  async function loadHistory() {
    setHistoryBusy(true); setHistoryError('');
    try { const r = await fetch('/api/ai/chat/history', { cache: 'no-store' }); const d = await r.json(); if (!r.ok) throw new Error(d.error); if (alive.current) setThreads(d.threads); }
    catch (e) { if (alive.current) setHistoryError(problem(e)); } finally { if (alive.current) setHistoryBusy(false); }
  }
  async function openSaved(id: string) {
    if (operation.current) return; operation.current = true; setHistoryBusy(true); setHistoryError('');
    try { const r = await fetch('/api/ai/chat/history?id=' + encodeURIComponent(id), { cache: 'no-store' }); const d = await r.json(); if (!r.ok) throw new Error(d.error); if (alive.current) { setSaved(d); setVisibleCount(40); setSideOpen(false); } }
    catch (e) { if (alive.current) setHistoryError(problem(e)); } finally { operation.current = false; if (alive.current) setHistoryBusy(false); }
  }
  async function historyAction(action: 'new' | 'restore' | 'delete' | 'deleteAll', id?: string) {
    if (operation.current || busy) return;
    if (action === 'new' && !chat?.messages.length && !saved) { setSideOpen(false); area.current?.focus(); return; }
    if (action === 'delete' && !confirm('Удалить этот разговор?')) return;
    if (action === 'deleteAll' && !confirm('Удалить текущий чат и ВСЕ сохранённые разговоры со всех устройств?')) return;
    if ((action === 'new' || action === 'restore') && text.trim() && !confirm('Черновик сообщения будет удалён. Продолжить?')) return;
    operation.current = true; etag.current = ''; const g = ++generation.current; setBusy(true); setHistoryError(''); setError('');
    try {
      const r = await fetch('/api/ai/chat/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, id }) }); const d = await r.json(); if (!r.ok) throw new Error(d.error); if (!alive.current || g !== generation.current) return; apply(d, g);
      if (action !== 'delete' || saved?.id === id) setSaved(null);
      if (action !== 'delete') { setText(''); setFiles([]); setVisibleCount(40); setSideOpen(false); retry.current = { text: '', access: '', id: '' }; }
      await loadHistory();
    } catch (e) { if (alive.current) { setError(problem(e)); setHistoryError(problem(e)); } } finally { operation.current = false; if (alive.current) setBusy(false); }
  }
  async function clear() { if (!confirm('Удалить сообщения текущего чата со всех устройств? Сохранённые разговоры останутся.')) return; etag.current = ''; const g = ++generation.current; operation.current = false; setBusy(true); try { const r = await fetch('/api/ai/chat', { method: 'DELETE' }); const d = await r.json(); if (!r.ok) throw new Error(d.error); apply(d, g); setError(''); setSaved(null); setVisibleCount(40); retry.current = { text: '', access: '', id: '' }; } catch (e) { if (alive.current) setError(problem(e)); } finally { if (alive.current) setBusy(false); } }

  const drawerSwipe = useDrawerSwipe(sideOpen, () => setSideOpen(false));
  const waiting = busy || !!chat?.busy;
  const currentTitle = chat?.messages.find(m => m.role === 'user')?.text.replace(/\s+/g, ' ').slice(0, 60) || 'Новый чат';
  const empty = chat && !saved && !chat.messages.length && !pending;

  return <div className={styles.layout + (sideOpen ? ' ' + styles.sideOn : '')}>
    {/* ---- Боковое меню с чатами ---- */}
    <aside className={styles.side} aria-label="Чаты" data-noswipe {...drawerSwipe}>
      <button className={styles.newChat} disabled={waiting} onClick={() => void historyAction('new')}><Plus />Новый чат</button>
      <p className={styles.sideCap}>Чаты</p>
      <div className={styles.threads}>
        <button className={styles.thread + (!saved ? ' ' + styles.threadOn : '')} onClick={() => { setSaved(null); setVisibleCount(40); setSideOpen(false); }}>
          <span>{currentTitle}</span><small>{waiting ? 'печатает…' : 'текущий'}</small>
        </button>
        {threads.map(t => <div key={t.id} className={styles.thread + (saved?.id === t.id ? ' ' + styles.threadOn : '')}>
          <button className={styles.threadOpen} disabled={historyBusy || busy} onClick={() => void openSaved(t.id)}><span>{t.title}</span><small>{new Date(t.savedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</small></button>
          <button className={styles.threadDel} aria-label={'Удалить разговор ' + t.title} disabled={busy || historyBusy} onClick={() => void historyAction('delete', t.id)}><Icon name="trash" /></button>
        </div>)}
        {historyBusy && !threads.length && [0, 1, 2, 3].map(i => <i key={i} className={styles.skThread} style={{ width: `${82 - i * 11}%` }} />)}
        {!historyBusy && !threads.length && !historyError && <p className={styles.sideEmpty}>Здесь появятся прошлые разговоры. Нажми «Новый чат» — текущий сохранится.</p>}
        {historyError && <p className={styles.sideNote} role="alert">{historyError}</p>}
      </div>
      <div className={styles.sideFoot}>
        <button className={styles.sideLink} disabled={!!saved || !chat?.messages.length} onClick={() => void clear()}>Очистить текущий</button>
        {threads.length > 0 && <button className={styles.sideLink + ' ' + styles.danger} disabled={busy} onClick={() => void historyAction('deleteAll')}>Удалить всё</button>}
      </div>
    </aside>
    <button className={styles.scrim} aria-label="Закрыть список чатов" tabIndex={sideOpen ? 0 : -1} onClick={() => setSideOpen(false)} />

    {/* ---- Окно переписки ---- */}
    <main className={styles.window} data-swipe="chat"
      onDragOver={e => { if (!saved && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={e => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={e => { if (saved) return; e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}>
      <header className={styles.bar}>
        <button className={styles.historyBtn} aria-expanded={sideOpen} onClick={() => { setSideOpen(true); void loadHistory(); }}><Icon name="clock-countdown" />История</button>
        <h1>{saved ? saved.title : 'ИИ-помощник'}</h1>
        <button className={styles.iconBtn + ' ' + styles.menuBtn} aria-label="Новый чат" disabled={waiting} onClick={() => void historyAction('new')}><Plus /></button>
      </header>

      <div className={styles.scroll} aria-label="История переписки" onScroll={e => { const el = e.currentTarget; stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96; }}>
        {saved && <section className={styles.notice}><span>Сохранённый разговор · {new Date(saved.savedAt).toLocaleDateString('ru-RU')}</span><button className={styles.pill} disabled={waiting} onClick={() => void historyAction('restore', saved.id)}>Продолжить</button></section>}
        {chat && !chat.available && <p className={styles.status} role="status">ИИ пока не подключён на сервере.</p>}
        {!chat && !error && <div className={styles.skel} role="status" aria-label="Загружаем переписку">
          <i className={styles.skMine} /><span className={styles.skLine}><b /><i /><i /><i className={styles.skShort} /></span><i className={styles.skMine} style={{ width: '38%' }} />
        </div>}
        {empty && <section className={styles.empty}>
          <span className={styles.bigOrb} aria-hidden="true"><Icon name="star-four" fill /></span>
          <h2>Чем помочь?</h2>
          <div className={styles.chips}>{SUGGESTIONS.map(s => <button key={s} onClick={() => { setText(s); area.current?.focus(); }}>{s}</button>)}</div>
        </section>}
        {displayed.length > visibleCount && <button className={styles.more} onClick={() => setVisibleCount(n => n + 40)}>Показать предыдущие</button>}
        {displayed.slice(-visibleCount).map(m => <Message key={m.id} m={m} />)}
        {pending && !saved && <Message m={{ id: 'pending', role: 'user', text: pending.text, at: '', attachments: pending.files.map(p => ({ name: p.file.name, mime: p.file.type, size: p.file.size, kind: p.url ? 'image' : 'text' })) }} local={pending.files} />}
        {(live.on || chat?.busy) && !saved && <article className={styles.theirs} aria-live="polite">
          <span className={styles.avatar} aria-hidden="true"><Icon name="star-four" fill /></span>
          <div className={styles.body}><div className={styles.plain}>{live.text ? <Markdown className={styles.md} text={live.text} tail={<span className={styles.caret} />} /> : <span className={styles.dots} aria-label="ИИ готовит ответ"><i /><i /><i /></span>}</div></div>
        </article>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div ref={bottom} className={styles.anchor} />
      </div>

      {!saved && <form onSubmit={send} className={styles.composer}>
        <div className={styles.field + (dragging ? ' ' + styles.drop : '')}>
          {files.length > 0 && <div className={styles.picked}>{files.map(p => <span key={p.id} className={styles.pick}>
            {p.url ? <img src={p.url} alt="" /> : <span className={styles.pickFile}><FileIc /><span>{p.file.name}</span></span>}
            <button type="button" aria-label={'Убрать ' + p.file.name} onClick={() => removeFile(p.id)}><Icon name="x" /></button>
          </span>)}</div>}
          <textarea ref={area} aria-label="Сообщение ИИ" rows={1} maxLength={6000} value={text} onChange={e => setText(e.target.value)}
            onPaste={e => { const list = Array.from(e.clipboardData.files); if (list.length) { e.preventDefault(); addFiles(list); } }}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); void send(); } }}
            placeholder={dragging ? 'Отпусти, чтобы прикрепить' : 'Спроси что угодно…'} title="ИИ может ошибаться. Файлы уходят в Gemini только с этим сообщением и не хранятся." />
          <div className={styles.tools}>
            <button type="button" className={styles.tool} aria-label="Прикрепить фото или файл" disabled={waiting || files.length >= ATTACH_LIMITS.count} onClick={() => fileInput.current?.click()}><Clip /></button>
            <button type="button" className={styles.tool + (scopes.length ? ' ' + styles.toolOn : '')} aria-label="Доступ к данным" title={scopes.length ? 'ИИ видит твои данные YeahGrind' : 'Доступ к данным выключен'} disabled={waiting}
              onClick={() => { setDraft([...scopes]); setPreview(''); setPreviewError(''); previewGeneration.current++; setAccessOpen(true); }}>
              <Icon name={scopes.length ? 'shield-check' : 'lock-simple'} fill={!!scopes.length} />
            </button>
            <span className={styles.grow} />
            <button className={styles.send} aria-label="Отправить" disabled={!chat?.available || waiting || (!text.trim() && !files.length)}><ArrowUp /></button>
          </div>
          <input ref={fileInput} type="file" hidden multiple accept={ATTACH_ACCEPT} onChange={e => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
        </div>
      </form>}
    </main>

    <Modal open={accessOpen} onClose={() => { setAccessOpen(false); previewGeneration.current++; setPreviewBusy(false); }} title="Доступ ИИ к твоему YeahGrind">
      <div className="space-y-4"><p className="text-sm">Выбранные данные будут прочитаны из твоего аккаунта и переданы Gemini вместе с твоими сообщениями. Доступ только на чтение: ИИ не меняет задачи и не публикует сообщения от твоего имени.</p>
        {AI_SCOPES.map(s => <label key={s.id} className="flex gap-3 rounded-xl border border-[var(--color-border-strong)] p-3"><input type="checkbox" className="mt-1 self-start" checked={draft.includes(s.id)} onChange={e => { setDraft(old => e.target.checked ? [...old, s.id] : old.filter(id => id !== s.id)); setPreview(''); setPreviewError(''); previewGeneration.current++; setPreviewBusy(false); }} /><span><span className="block font-semibold">{s.label}</span><span className="mt-1 block text-xs text-[var(--color-fg-dim)]">{s.description}</span></span></label>)}
        <p className="text-xs text-[var(--color-fg-dim)]">Пароли, токены, email, чужие публикации и сообщения не включаются. Это снимок синхронизированных данных, а не полный доступ к LMS.</p>
        <button type="button" disabled={!draft.length || previewBusy} className="min-h-11 text-sm underline disabled:opacity-50" onClick={async () => { const g = ++previewGeneration.current; setPreviewBusy(true); setPreviewError(''); try { const q = new URLSearchParams(); draft.forEach(s => q.append('scope', s)); const r = await fetch('/api/ai/context?' + q, { cache: 'no-store' }); const d = await r.json(); if (!r.ok) throw new Error(d.error); if (alive.current && g === previewGeneration.current) setPreview(JSON.stringify(d.context, null, 2)); } catch (e) { if (alive.current && g === previewGeneration.current) setPreviewError(problem(e)); } finally { if (alive.current && g === previewGeneration.current) setPreviewBusy(false); } }}>{previewBusy ? 'Загружаем…' : 'Посмотреть, какие данные будут переданы'}</button>
        {previewError && <p role="alert">{previewError}</p>}{preview && <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-[var(--color-surface-2)] p-3 text-xs">{preview}</pre>}
        <p className="text-xs">Разрешение действует, пока ты его не снимешь. Уже отправленные данные нельзя отозвать у провайдера.</p>
        <button type="button" className="min-h-12 w-full rounded-xl bg-[var(--color-intelligence)] p-3 font-semibold text-[var(--color-bg)] disabled:opacity-50" disabled={!draft.length} onClick={() => { setScopes([...draft]); setAccessOpen(false); previewGeneration.current++; setPreviewBusy(false); }}>Разрешить выбранное</button>
        <button type="button" className="min-h-11 w-full text-sm" onClick={() => { setScopes([]); setAccessOpen(false); previewGeneration.current++; setPreviewBusy(false); }}>Без доступа к данным</button>
      </div>
    </Modal>
  </div>;
}
