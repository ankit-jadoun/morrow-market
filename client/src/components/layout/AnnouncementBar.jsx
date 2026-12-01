import React from "react";
import { ArrowRight } from "lucide-react";

export default function AnnouncementBar() {
  return (
    <div className="announcement">
      <span>Thoughtful finds, made to go places</span>
      <span className="announce-desktop">
        Free delivery on orders over ₹1,499 <ArrowRight size={13} />
      </span>
    </div>
  );
}
