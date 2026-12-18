import type { PantryItem, ItemStatus } from '@/lib/types';

interface ItemCardProps {
  item: PantryItem;
  onStatusChange: (item: PantryItem) => void;
  onCardTap: (item: PantryItem) => void;
}

const STATUS_CONFIG: Record<ItemStatus, { label: string; classes: string }> = {
  'in-use': { label: 'In Use', classes: 'bg-blue-100 text-blue-700' },
  'running-low': { label: 'Running Low', classes: 'bg-amber-100 text-amber-700' },
  'finished': { label: 'Finished', classes: 'bg-red-100 text-red-700' },
  'restocked': { label: 'Restocked', classes: 'bg-green-100 text-green-700' },
};

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function ItemCard({ item, onStatusChange, onCardTap }: ItemCardProps) {
  const { label, classes } = STATUS_CONFIG[item.status];

  return (
    <div
      className="bg-white rounded-xl shadow-sm border border-gray-100 px-4 py-3 cursor-pointer active:bg-gray-50"
      onClick={() => onCardTap(item)}
    >
      {/* Top row */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-gray-900 text-base truncate">{item.name}</span>
        <button
          type="button"
          className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full ${classes}`}
          onClick={(e) => {
            e.stopPropagation();
            onStatusChange(item);
          }}
        >
          {label}
        </button>
      </div>

      {/* Bottom row */}
      <div className="flex items-center justify-between mt-1">
        <span className="text-sm text-gray-500">
          {item.quantity} {item.unit}
        </span>
        <span className="text-xs text-gray-400">Updated {timeAgo(item.updatedAt)}</span>
      </div>
    </div>
  );
}
