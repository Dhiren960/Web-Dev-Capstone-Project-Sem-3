import { Star } from 'lucide-react';

export default function StarRating({
  rating = 0,
  count,
  size = 'sm',
  interactive = false,
  onChange,
}) {
  const iconClass = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(rating);
          return (
            <button
              key={star}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange && onChange(star)}
              className={interactive ? 'cursor-pointer hover:scale-110 transition' : 'cursor-default'}
              aria-label={`${star} star${star > 1 ? 's' : ''}`}
            >
              <Star
                className={`${iconClass} ${
                  filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'
                }`}
              />
            </button>
          );
        })}
      </div>
      {count !== undefined && (
        <span className="text-xs font-medium text-slate-500">
          {Number(rating || 0).toFixed(1)} ({count})
        </span>
      )}
    </div>
  );
}
