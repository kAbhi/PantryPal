'use client';

import { useState } from 'react';
import type { PantryItem, ItemStatus } from '@/lib/types';

interface StatusPickerProps {
  item: PantryItem;
  onConfirm: (status: ItemStatus, quantity?: number) => void;
  onClose: () => void;
}

const STATUS_OPTIONS: { value: ItemStatus; label: string; dotClass: string }[] = [
  { value: 'in-use', label: 'In Use', dotClass: 'bg-blue-500' },
  { value: 'running-low', label: 'Running Low', dotClass: 'bg-amber-500' },
  { value: 'finished', label: 'Finished', dotClass: 'bg-red-500' },
  { value: 'restocked', label: 'Restocked', dotClass: 'bg-green-500' },
];

export default function StatusPicker({ item, onConfirm, onClose }: StatusPickerProps) {
  const [selected, setSelected] = useState<ItemStatus>(item.status);
  const [restockedQty, setRestockedQty] = useState<number>(item.quantity);

  function handleSave() {
    if (selected === 'restocked') {
      onConfirm(selected, restockedQty);
    } else {
      onConfirm(selected);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="relative bg-white rounded-t-2xl px-4 pt-5 pb-8 shadow-xl">
        <h2 className="text-base font-semibold text-gray-900 mb-4">
          Update Status for{' '}
          <span className="text-blue-600">{item.name}</span>
        </h2>

        {/* Status options */}
        <div className="space-y-1">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-gray-50 active:bg-gray-100"
              onClick={() => setSelected(opt.value)}
            >
              <span className={`w-3 h-3 rounded-full shrink-0 ${opt.dotClass}`} />
              <span className="flex-1 text-left text-sm text-gray-800">{opt.label}</span>
              {selected === opt.value && (
                <svg className="w-4 h-4 text-blue-600 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>

        {/* Restocked quantity input */}
        {selected === 'restocked' && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              New Quantity
            </label>
            <input
              type="number"
              min={0}
              value={restockedQty}
              onChange={(e) => setRestockedQty(Number(e.target.value))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 border border-gray-300 text-gray-700 font-medium py-2.5 rounded-xl text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 bg-blue-600 text-white font-medium py-2.5 rounded-xl text-sm"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
