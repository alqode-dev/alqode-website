import type { CSSProperties } from "react";
import type { Project } from "@/lib/work";
import { Flow } from "./flow";
import { Shot } from "./shot";

const kind: Record<string, string> = {
  "bochi-croffle": "plate-bochi",
  "tiffanys-jewellers": "plate-tiffany",
  "trophy-sa": "plate-trophy",
  "masjid-notify": "plate-masjid",
  faida: "plate-faida",
};

/** A project's picture: its real screens on its own colour. */
export function Plate({
  project,
  sizes,
  eager,
  className = "",
}: {
  project: Project;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const desks = project.shots.filter((s) => s.w > s.h);
  const desk = desks.find((s) => s.name === "trophy-home") ?? desks[0];
  const phone = project.slug === "bochi-croffle" ? project.shots[0] : project.shots.find((s) => s.h > s.w);
  return (
    <div className={`plate ${kind[project.slug]} ${className}`} style={{ "--plate": project.ground } as CSSProperties}>
      {project.slug === "faida" && <Flow />}
      {project.slug === "bochi-croffle" && <Shot shot={project.shots[1]} sizes="30vw" eager={eager} className="s-second" />}
      {desk && <Shot shot={desk} sizes={sizes} eager={eager} className="s-desk" />}
      {phone && <Shot shot={phone} sizes="(min-width: 768px) 20vw, 55vw" eager={eager} className="s-phone" />}
    </div>
  );
}
