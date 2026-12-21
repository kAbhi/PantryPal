'use client';

import { useState } from 'react';
import type { PantryItem, ItemStatus, Category } from '@/lib/types';

interface ItemDetailSheetProps {
  item: PantryItem;
  onSave: (updatedFields: Partial<PantryItem>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
  isSaving?: boolean;
}

const CATEGORIES: Category[] = [
  'Grains',
  'Dairy',
  'Produce',
  'Proteins',
  'Spices & Condiments',
  'Beverages',
  'Snacks',
  'Frozen',
  'Household',
  'Other',
];

const STATUSES: { value: ItemStatus; label: string }[] = [
  { value: 'in-use', label: 'In Use' },
  { value: 'running-low', label: 'Running Low' },
  { value: 'finished', label: 'Finished' },
  { value: 'restocked', label: 'Restocked' },
];

export default function ItemDetailSheet({
  item,
  onSave,
  onDelete,
  onClose,
  isSaving,
}: ItemDetailSheetProps) {
  const [name, setName] = useState(item.name);
  const [category, setCategory] = useState<Category>(item.category);
  const [quantity, setQuantity] = useState(item.quantity);
  const [unit, setUnit] = useState(item.unit);
  const [status, setStatus] = useState<ItemStatus>(item.status);
  const [lowStockThreshold, setLowStockThreshold] = useState<number | ''>(item.lowStockThreshold ?? '');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  function handleSave() {
    const fields: Partial<PantryItem> = {};
    if (name !== item.name) fields.name = name;
    if (category !== item.category) fields.category = category;
    if (quantity !== item.quantity) fields.quantity = quantity;
    if (unit !== item.unit) fields.unit = unit;
    if (status !== item.status) fields.status = status;
    // Send lowStockThreshold whenever it differs: convert '' (cleared) back to null.
    const newThreshold = lowStockThreshold === '' ? null : lowStockThreshold;
    if (newThreshold !== item.lowStockThreshold) fields.lowStockThreshold = newThreshold;
    onSave(fields);
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Sheet */}
      <div className="relative bg-white rounded-t-2xl px-4 pt-4 pb-8 shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-gray-900">Edit Item</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1 -mr-1"
            aria-label="Close"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Item Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Low Stock Alert
              <span className="ml-1 font-normal text-gray-400 text-xs">(leave blank to use default)</span>
            </label>
            <input
              type="number"
              min={0}
              placeholder="e.g. 2"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ItemStatus)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Save button */}
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="w-full mt-6 bg-blue-600 text-white font-medium py-2.5 rounded-xl text-sm disabled:opacity-60"
        >
          {isSaving ? 'Saving…' : 'Save Changes'}
        </button>

        {/* Delete */}
        {!confirmingDelete ? (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="w-full mt-3 text-red-500 font-medium py-2.5 rounded-xl text-sm border border-transparent hover:border-red-200"
          >
            Delete Item
          </button>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm text-gray-700 flex-1">Are you sure?</span>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="bg-red-500 text-white text-sm font-medium px-3 py-1.5 rounded-lg"
            >
              Yes, Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="border border-gray-300 text-gray-700 text-sm font-medium px-3 py-1.5 rounded-lg"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
