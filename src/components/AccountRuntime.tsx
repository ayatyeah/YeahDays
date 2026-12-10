"use client";
import PersonalizationSync from "./PersonalizationSync";
import LearningSync from "./LearningSync";
import AccountSync from "./AccountSync";
import StateSync from "./StateSync";
import StreakGuard from "./StreakGuard";
import EventFlusher from "./EventFlusher";
import StudyProgressSync from "./StudyProgressSync";
export default function AccountRuntime() {
  return <><StudyProgressSync /><AccountSync /><LearningSync /><StateSync /><StreakGuard /><EventFlusher /><PersonalizationSync /></>;
}
