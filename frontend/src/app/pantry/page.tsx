'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PantryItem, ItemStatus } from '@/lib/types';
import { getPantry, updateItem, deleteItem, logout } from '@/lib/api';
import { clearSessionCookie } from '@/lib/session';
import ItemCard from '@/components/ItemCard';
import StatusPicker from '@/components/StatusPicker';
import ItemDetailSheet from '@/components/ItemDetailSheet';

const FILTER_OPTIONS: { value: ItemStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in-use', label: 'In Use' },
  { value: 'running-low', label: 'Running Low' },
  { value: 'finished', label: 'Finished' },
];

export default function PantryPage() {
  const router = useRouter();
  const [items, setItems] = useState<PantryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ItemStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [statusPickerItem, setStatusPickerItem] = useState<PantryItem | null>(null);
  const [detailItem, setDetailItem] = useState<PantryItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    getPantry()
      .then(({ items }) => setItems(items))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleStatusChange(item: PantryItem) {
    setStatusPickerItem(item);
  }

  async function handleStatusConfirm(status: ItemStatus, quantity?: number) {
    if (!statusPickerItem) return;
    const fields: Partial<PantryItem> = { status };
    if (quantity !== undefined) fields.quantity = quantity;
    try {
      const { item: updated } = await updateItem(statusPickerItem.id, fields);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch {
      // keep existing state on failure
    }
    setStatusPickerItem(null);
  }

  function handleCardTap(item: PantryItem) {
    setDetailItem(item);
  }

  async function handleSave(fields: Partial<PantryItem>) {
    if (!detailItem) return;
    setIsSaving(true);
    try {
      const { item: updated } = await updateItem(detailItem.id, fields);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setDetailItem(null);
    } catch {
      // keep existing state on failure
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setDetailItem(null);
    } catch {
      // keep existing state on failure
    }
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      clearSessionCookie();
      window.location.href = '/';
    }
  }

  // Filter + search
  const filteredItems = items
    .filter((item) => filter === 'all' || item.status === filter)
    .filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));

  // Group by category
  const grouped = filteredItems.reduce(
    (acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    },
    {} as Record<string, PantryItem[]>,
  );

  const categories = Object.keys(grouped).sort();

  const isEmpty = items.length === 0;
  const noResults = !isEmpty && filteredItems.length === 0;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-4 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-900">My Pantry</h1>
        <button
          type="button"
          onClick={handleLogout}
          className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
          aria-label="Logout"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
          </svg>
        </button>
      </div>

      <div className="px-4 pt-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
          </svg>
          <input
            type="text"
            placeholder="Search items…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`shrink-0 text-sm font-medium px-4 py-1.5 rounded-full border transition-colors ${
                filter === opt.value
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-600 border-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 mt-4">
        {loading && (
          <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
        )}

        {!loading && error && (
          <div className="text-center py-16 text-red-500 text-sm">{error}</div>
        )}

        {!loading && !error && isEmpty && (
          <div className="text-center py-16">
            <p className="text-gray-500 font-medium">Your pantry is empty</p>
            <p className="text-gray-400 text-sm mt-1">Tap the + button to add your first item</p>
          </div>
        )}

        {!loading && !error && noResults && (
          <div className="text-center py-16">
            <p className="text-gray-500 font-medium">No items match your filter</p>
            <p className="text-gray-400 text-sm mt-1">Try a different filter or search term</p>
          </div>
        )}

        {!loading && !error && categories.length > 0 && (
          <div className="space-y-6">
            {categories.map((cat) => (
              <div key={cat}>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  {cat}
                </h2>
                <div className="space-y-2">
                  {grouped[cat].map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      onStatusChange={handleStatusChange}
                      onCardTap={handleCardTap}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        type="button"
        onClick={() => router.push('/pantry/add')}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center text-2xl hover:bg-blue-700 active:bg-blue-800"
        aria-label="Add item"
      >
        +
      </button>

      {/* StatusPicker overlay */}
      {statusPickerItem && (
        <StatusPicker
          item={statusPickerItem}
          onConfirm={handleStatusConfirm}
          onClose={() => setStatusPickerItem(null)}
        />
      )}

      {/* ItemDetailSheet overlay */}
      {detailItem && (
        <ItemDetailSheet
          item={detailItem}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setDetailItem(null)}
          isSaving={isSaving}
        />
      )}
    </div>
  );
}
