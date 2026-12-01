import React from "react";
import { ChevronRight } from "lucide-react";

export default function AssistantPill() {
  return (
    <div className="assistant-pill">
      <span className="online-dot" /> Here for the good stuff{" "}
      <ChevronRight size={14} />
    </div>
  );
}
