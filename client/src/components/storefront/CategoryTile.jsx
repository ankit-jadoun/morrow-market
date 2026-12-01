import React from "react";
import { ArrowUpRight } from "lucide-react";

export default function CategoryTile({
  title,
  note,
  image,
  onClick,
  className = "",
}) {
  return (
    <button
      className={`category-tile ${className}`}
      onClick={onClick}
      style={{
        backgroundImage: `linear-gradient(180deg, transparent 45%, rgba(20, 22, 17, .55)), url("${image}")`,
      }}
    >
      <span className="category-text">
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
      <span className="category-arrow">
        <ArrowUpRight size={17} />
      </span>
    </button>
  );
}
