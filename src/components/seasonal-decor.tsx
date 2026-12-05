"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { seasonForDate, type SeasonalMode, type StoreSeason } from "@/lib/store-seasons";

type ParticleKind = "snow" | "petal" | "glint" | "leaf" | "rain";

const particles: Record<StoreSeason, readonly { kind: ParticleKind; count: number }[]> = {
  winter: [{ kind: "snow", count: 18 }],
  spring: [{ kind: "petal", count: 13 }],
  summer: [{ kind: "glint", count: 12 }],
  autumn: [{ kind: "leaf", count: 11 }, { kind: "rain", count: 12 }],
};

function SeasonalParticles({ kind, count }: { kind: ParticleKind; count: number }) {
  return <div className="store-season-particles" data-particle-kind={kind}>
    {Array.from({ length: count }, (_, index) => (
      <i key={index} style={{
        "--particle-left": `${3 + ((index * 37 + (kind === "rain" ? 14 : 9)) % 94)}%`,
        "--particle-drift": `${index % 2 ? "-" : ""}${22 + (index * 7) % 46}px`,
        "--particle-delay": `-${index * 1.87}s`,
        "--particle-duration": `${kind === "rain" ? 2.4 + (index % 5) * 0.39 : 13 + (index * 7) % 12}s`,
        "--particle-size": `${3 + (index * 3) % 5}px`,
      } as CSSProperties} />
    ))}
  </div>;
}

export function SeasonalDecor({ mode }: { mode: SeasonalMode }) {
  const [automaticSeason, setAutomaticSeason] = useState<StoreSeason | null>(null);

  useEffect(() => {
    if (mode !== "auto") return;
    const update = () => setAutomaticSeason(seasonForDate(new Date()));
    update();
    const timer = window.setInterval(update, 15 * 60 * 1000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [mode]);

  const season = mode === "auto" ? automaticSeason : mode;
  if (!season || season === "off") return null;

  return <>
    <div className="store-season-effects" data-store-season={season} aria-hidden="true">
      {particles[season].map(({ kind, count }) => <SeasonalParticles key={kind} kind={kind} count={count} />)}
      {season === "winter" && <span className="store-season-tree"><i /><b /></span>}
      {season === "summer" && <span className="store-season-beach">
        <i className="store-season-palm" /><i className="store-season-palm store-season-palm-small" />
        <b className="store-season-lounger" /><b className="store-season-lounger store-season-lounger-small" />
      </span>}
    </div>
    {season === "winter" && <div className="store-season-garland" aria-hidden="true">
      {Array.from({ length: 14 }, (_, index) => <i key={index} />)}
    </div>}
  </>;
}
