"use client";

import dynamic from "next/dynamic";
import { useLightspeed } from "../../render/LightspeedProvider";

const PacmanGame = dynamic(
  () => import("../../games/PacmanGame").then((m) => m.PacmanGame),
  { ssr: false }
);

export default function GamesPage() {
  const { jumpTo } = useLightspeed();

  return <PacmanGame onExit={() => jumpTo("/")} />;
}
