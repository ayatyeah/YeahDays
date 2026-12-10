/**
 * Лента коротких роликов. Пока — мультфильмы по «Компьютерным сетям»
 * (сезон 1, по модулям). Новый ролик — строка здесь и файлы в public.
 */
export interface FeedItem {
  id: string;
  title: string;
  course: string;
  /** подпись под названием: модуль, лекция */
  meta: string;
  src: string;
  poster: string;
  captions?: string;
  /** куда ведёт «К лекции» */
  href?: string;
}

const CN = "/events/computer-networks-endterm/stories/season-1/";
const cn = (m: number, lecture: number, title: string): FeedItem => ({
  id: `cn-m${m}`, title, course: "Computer Networks", meta: `Модуль ${m} · лекция ${lecture}`,
  src: `${CN}m${m}.mp4`, poster: `${CN}m${m}.webp`, captions: `${CN}m${m}.vtt`, href: "/events/computer-networks-endterm",
});

export const FEED: FeedItem[] = [
  cn(8, 5, "IP: путешествие пакета"),
  cn(9, 5, "ARP и ND: найти соседа"),
  cn(10, 5, "Cisco IOS: настройка с проверкой"),
  cn(11, 6, "IPv4: подсети без угадывания"),
  cn(12, 7, "IPv6: адреса и автоконфигурация"),
  cn(13, 7, "ICMP: диагностика по шагам"),
  cn(14, 8, "TCP и UDP: доставка приложению"),
  cn(15, 9, "Приложения: от DNS до почты"),
  cn(16, 10, "Безопасность: угроза и защита"),
];
