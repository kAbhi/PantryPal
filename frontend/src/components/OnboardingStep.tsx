'use client';

import type { OnboardingCategory } from '@/lib/onboardingData';

interface SelectedItemData {
  quantity: string;
  unit: string;
}

interface OnboardingStepProps {
  category: OnboardingCategory;
  selectedItems: Record<string, SelectedItemData>;
  onToggleItem: (itemName: string) => void;
  onUpdateItem: (itemName: string, field: 'quantity' | 'unit', value: string) => void;
}

export default function OnboardingStep({
  category,
  selectedItems,
  onToggleItem,
  onUpdateItem,
}: OnboardingStepProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {category.items.map((itemName) => {
        const isSelected = itemName in selectedItems;
        const data = selectedItems[itemName];

        return (
          <button
            key={itemName}
            type="button"
            onClick={() => onToggleItem(itemName)}
            className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
              isSelected
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <span className="text-sm font-medium text-gray-900">{itemName}</span>

            {isSelected && (
              <div
                className="mt-2 flex gap-2 w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="number"
                  min="0"
                  value={data.quantity}
                  onChange={(e) => onUpdateItem(itemName, 'quantity', e.target.value)}
                  placeholder="Qty"
                  className="w-16 border border-gray-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <input
                  type="text"
                  value={data.unit}
                  onChange={(e) => onUpdateItem(itemName, 'unit', e.target.value)}
                  placeholder="unit, e.g. kg"
                  className="flex-1 border border-gray-300 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
