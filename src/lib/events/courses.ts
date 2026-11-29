/** Lightweight navigation metadata. Keep lecture banks out of client navigation. */
export const COURSE_DIRECTORY = [
  { id: "computer-networks", title: "Computer Networks", listed: false, description: "Networks, protocols and Cisco", logo: "/courses/computer-networks.svg", eventIds: ["computer-networks-final"] },
  { id: "philosophy", title: "Philosophy", listed: false, description: "Reality, knowledge, values and an argued position", logo: "/courses/philosophy.svg", eventIds: ["philosophy-final"] },
];
export const EVENT_COURSES = COURSE_DIRECTORY.filter(course => course.listed);
export type EventCourse = (typeof COURSE_DIRECTORY)[number];
export const courseHref = (id: string) => `/events/courses/${id}`;
export function courseForEvent(eventId: string) {
  return COURSE_DIRECTORY.find(course => course.eventIds.includes(eventId) || eventId.startsWith(`${course.id}-`));
}
export function eventCourseHref(eventId: string) {
  const course = courseForEvent(eventId);
  return course ? courseHref(course.id) : "/events";
}
