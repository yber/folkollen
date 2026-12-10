"use client";

import { useState } from "react";
import { Dashboard } from "@/components/Dashboard";
import { FoalingClock } from "@/components/FoalingClock";
import { MareForm } from "@/components/MareForm";
import { MareSwitcher } from "@/components/MareSwitcher";
import { Timeline } from "@/components/Timeline";
import { useStore } from "@/lib/store";

type View = "home" | "add" | "edit" | "timeline" | "foaling";

export default function Home() {
  const { hydrated, mares, activeMare, addMare, updateMare, removeMare, setActive } = useStore();
  const [view, setView] = useState<View>("home");

  if (!hydrated) return <div className="flex-1" aria-busy="true" />;

  if (!activeMare) {
    return <MareForm first onSubmit={addMare} />;
  }

  if (view === "add") {
    return (
      <MareForm
        onSubmit={(input) => {
          addMare(input);
          setView("home");
        }}
        onCancel={() => setView("home")}
      />
    );
  }

  if (view === "edit") {
    return (
      <MareForm
        key={activeMare.id}
        mare={activeMare}
        onSubmit={(input) => {
          updateMare(activeMare.id, input);
          setView("home");
        }}
        onCancel={() => setView("home")}
        onDelete={() => {
          removeMare(activeMare.id);
          setView("home");
        }}
      />
    );
  }

  if (view === "foaling") {
    return <FoalingClock mare={activeMare} onBack={() => setView("home")} />;
  }

  if (view === "timeline") {
    return <Timeline mare={activeMare} onBack={() => setView("home")} />;
  }

  return (
    <>
      <div className="pt-[env(safe-area-inset-top)]">
        <MareSwitcher
          mares={mares}
          activeId={activeMare.id}
          onSelect={setActive}
          onAdd={() => setView("add")}
        />
      </div>
      <Dashboard
        key={activeMare.id}
        mare={activeMare}
        onEdit={() => setView("edit")}
        onOpenTimeline={() => setView("timeline")}
        onOpenFoaling={() => setView("foaling")}
      />
    </>
  );
}
