'use client';

interface BeadPatternProps {
  grid: string[];
  palette: Record<string, string>;
  cellSize?: number;
  gap?: number;
  className?: string;
  activeCell?: { row: number; col: number } | null;
}

export default function BeadPattern({
  grid,
  palette,
  cellSize = 10,
  gap = 2,
  className = '',
  activeCell = null,
}: BeadPatternProps) {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;

  return (
    <div
      className={`inline-grid rounded-xl bg-white/80 p-2.5 ring-1 ring-[var(--border)] shadow-[0_8px_24px_rgba(45,52,54,0.08)] ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`, gap }}
      aria-label="拼豆图案预览"
    >
      {grid.flatMap((line, row) =>
        line.split('').map((char, col) => {
          const color = palette[char] || '';
          const isActive = activeCell?.row === row && activeCell?.col === col;
          return (
            <span
              key={`${row}-${col}`}
              className={isActive ? 'animate-pulse ring-2 ring-[var(--primary)]' : ''}
              style={{
                width: cellSize,
                height: cellSize,
                borderRadius: Math.max(1, Math.round(cellSize / 3)),
                backgroundColor: color || 'rgba(223, 230, 233, 0.45)',
                boxShadow: color ? 'inset -1px -1px 0 rgba(0,0,0,0.10)' : 'none',
              }}
            />
          );
        })
      )}
    </div>
  );
}
