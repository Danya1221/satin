"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { seasonForDate, type SeasonalMode, type StoreSeason } from "@/lib/store-seasons";

type ParticleKind = "snow" | "petal" | "glint" | "leaf" | "rain";

const artworkPath = "/images/seasons";
const autumnLeaves = ["maple", "oak", "birch", "ginkgo"];
const sakuraPetals = ["sakura-petal", "sakura-petal-folded", "sakura-petal-curl"];

const particles: Record<StoreSeason, readonly { kind: ParticleKind; count: number }[]> = {
  winter: [{ kind: "snow", count: 52 }],
  spring: [{ kind: "petal", count: 21 }],
  summer: [{ kind: "glint", count: 12 }],
  autumn: [{ kind: "leaf", count: 11 }, { kind: "rain", count: 12 }],
};

function particleStyle(kind: ParticleKind, index: number): CSSProperties {
  const fraction = (salt: number) => {
    let mixed = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
    mixed = Math.imul(mixed ^ (mixed >>> 16), 0x7feb352d);
    mixed = Math.imul(mixed ^ (mixed >>> 15), 0x846ca68b);
    return ((mixed ^ (mixed >>> 16)) >>> 0) / 0x100000000;
  };
  const depth = fraction(2);
  const duration = kind === "rain" ? 1.5 + depth * 2 : 25 - depth * 13 + fraction(19) * 5;
  const sprite = kind === "leaf" ? autumnLeaves[index % autumnLeaves.length]
    : kind === "petal" ? index % 7 === 0 ? "sakura-blossom" : sakuraPetals[index % sakuraPetals.length]
    : undefined;
  const size = kind === "snow" ? 1.2 + depth ** 2 * 7.4 : 1.4 + depth * 4.4;
  return {
    "--particle-left": `${2 + fraction(kind === "rain" ? 11 : 5) * 96}%`,
    "--particle-drift": `${(fraction(7) - 0.5) * (64 + 78 * depth)}px`,
    "--particle-delay": `-${fraction(13) * duration}s`,
    "--particle-duration": `${duration}s`,
    "--particle-size": `${size}px`,
    "--particle-opacity": 0.3 + depth * 0.67,
    "--particle-blur": `${depth > 0.82 ? (depth - 0.82) * 13 : 0.23 + (1 - depth) * 0.32}px`,
    ...(sprite && { backgroundImage: `url("${artworkPath}/${sprite}.webp")` }),
  } as CSSProperties;
}

function SeasonalParticles({ kind, count }: { kind: ParticleKind; count: number }) {
  return <div className="store-season-particles" data-particle-kind={kind}>
    {Array.from({ length: count }, (_, index) => <i key={index} style={particleStyle(kind, index)} />)}
  </div>;
}

export function useStoreSeason(mode: SeasonalMode): StoreSeason | null {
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

  return mode === "off" ? null : mode === "auto" ? automaticSeason : mode;
}

function Garland({ placement }: { placement: "header" | "sidebar" }) {
  const positions = placement === "header" ? [0.12, 0.27, 0.43, 0.58, 0.74, 0.88] : [0.15, 0.39, 0.63, 0.86];
  return <div className="store-season-garland" data-garland-placement={placement} aria-hidden="true">
    {Array.from({ length: placement === "header" ? 5 : 1 }, (_, index) => (
      <span className="store-garland-string" key={index}>
        {positions.map(position => (
          <i className="store-garland-bulb" key={position} style={{
            "--bulb-left": `${position * 100}%`,
            "--bulb-hang": Math.sqrt(1 - (2 * position - 1) ** 2),
            "--bulb-tilt": `${(0.5 - position) * 35}deg`,
          } as CSSProperties} />
        ))}
      </span>
    ))}
  </div>;
}

export function SeasonalSidebarDecor({ season }: { season: StoreSeason }) {
  return <div className="store-season-sidebar" data-sidebar-season={season} aria-hidden="true">
    {season === "winter" && <>
      <Garland placement="sidebar" />
      <span className="store-season-sprig"><i /><i /><i /><b /></span>
    </>}
  </div>;
}

export function SeasonalDecor({ season }: { season: StoreSeason | null }) {
  if (!season) return null;

  return <>
    <div className="store-season-effects" data-store-season={season} aria-hidden="true">
      {particles[season].map(({ kind, count }) => <SeasonalParticles key={kind} kind={kind} count={count} />)}
      {season === "winter" && <img className="store-season-tree" src={`${artworkPath}/decorated-fir.webp`}
        width={256} height={384} alt="" loading="lazy" decoding="async" draggable={false} />}
      {season === "summer" && <img className="store-season-beach" src={`${artworkPath}/palm-and-lounger.webp`}
        width={324} height={354} alt="" loading="lazy" decoding="async" draggable={false} />}
    </div>
    {season === "winter" && <Garland placement="header" />}
  </>;
}
