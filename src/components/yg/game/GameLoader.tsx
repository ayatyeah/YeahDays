"use client";
import dynamic from "next/dynamic";

const Game = dynamic(() => import("./SqatGame"), { ssr: false, loading: () => <div role="status" style={{ position: "fixed", inset: 0, zIndex: 9000, background: "#08080D", color: "#A1A1AA", display: "grid", placeItems: "center", fontFamily: "var(--sq-pixel)" }}>Собираем билд…</div> });
export default function GameLoader() { return <Game />; }
