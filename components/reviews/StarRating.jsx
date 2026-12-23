"use client";

import { Star } from "lucide-react";
import { useState } from "react";

export default function StarRating({ rating, showAverage = false, onRatingSelect, className = "" }) {
  const stars = [1, 2, 3, 4, 5];
  const [hover, setHover] = useState(null);

  const displayRating = showAverage ? rating : (hover ?? rating);

  return (
    <div
      className={`flex items-center gap-1 ${className}`}
      onMouseLeave={() => setHover(null)}
    >
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => { if (onRatingSelect) onRatingSelect(star); }}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(null)}
          aria-label={`Rate ${star} stars`}
          className="p-0 text-yellow-400 hover:text-yellow-300 focus:outline-none transition-transform"
        >
          <Star
            size={18}
            fill={star <= displayRating ? "currentColor" : "none"}
            stroke={star <= displayRating ? "currentColor" : "currentColor"}
            className={`stroke-current transition-transform duration-150 ${star <= (hover ?? rating) ? "scale-110" : ""}`}
          />
        </button>
      ))}
    </div>
  );
}
