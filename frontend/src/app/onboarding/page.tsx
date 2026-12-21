'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ONBOARDING_CATEGORIES } from '@/lib/onboardingData';
import OnboardingStep from '@/components/OnboardingStep';
import { bulkAddItems, completeOnboarding } from '@/lib/api';
import { writeSessionCookie } from '@/lib/session';
import type { Category } from '@/lib/types';

type CategoryItems = Record<string, { quantity: string; unit: string }>;

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedItems, setSelectedItems] = useState<Record<string, CategoryItems>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = ONBOARDING_CATEGORIES.length;
  const category = ONBOARDING_CATEGORIES[currentStep];
  const isLastStep = currentStep === totalSteps - 1;
  const currentCategoryItems = selectedItems[category.name] ?? {};

  function handleToggleItem(itemName: string) {
    setSelectedItems((prev) => {
      const catItems = { ...(prev[category.name] ?? {}) };
      if (itemName in catItems) {
        delete catItems[itemName];
      } else {
        catItems[itemName] = { quantity: '', unit: '' };
      }
      return { ...prev, [category.name]: catItems };
    });
  }

  function handleUpdateItem(itemName: string, field: 'quantity' | 'unit', value: string) {
    setSelectedItems((prev) => {
      const catItems = { ...(prev[category.name] ?? {}) };
      catItems[itemName] = { ...(catItems[itemName] ?? { quantity: '', unit: '' }), [field]: value };
      return { ...prev, [category.name]: catItems };
    });
  }

  function advance() {
    setCurrentStep((s) => s + 1);
  }

  function handleSkip() {
    if (isLastStep) {
      void handleFinish();
    } else {
      advance();
    }
  }

  function handleNext() {
    if (isLastStep) {
      void handleFinish();
    } else {
      advance();
    }
  }

  async function handleFinish() {
    setError(null);
    setIsSubmitting(true);
    try {
      const flatItems = Object.entries(selectedItems).flatMap(([catName, items]) =>
        Object.entries(items).map(([name, { quantity, unit }]) => ({
          name,
          category: catName as Category,
          quantity: Number(quantity) || 1,
          unit: unit || 'unit',
          status: 'in-use' as const,
          lowStockThreshold: null,
        })),
      );

      let sessionToken: string;
      if (flatItems.length > 0) {
        ({ sessionToken } = await bulkAddItems(flatItems));
      } else {
        ({ sessionToken } = await completeOnboarding());
      }
      writeSessionCookie(sessionToken);
      window.location.href = '/pantry';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setIsSubmitting(false);
    }
  }

  const progressPercent = ((currentStep + 1) / totalSteps) * 100;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Progress header */}
      <div className="bg-white border-b border-gray-200 px-4 pt-5 pb-4">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-gray-500">
              Step {currentStep + 1} of {totalSteps}
            </span>
            <span className="text-xs text-gray-400">{Math.round(progressPercent)}% complete</span>
          </div>
          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 pb-28">
        <div className="max-w-lg mx-auto flex flex-col gap-5">
          {/* Category header */}
          <div className="flex flex-col items-center gap-2 text-center">
            <span className="text-5xl" role="img" aria-label={category.name}>
              {category.icon}
            </span>
            <h1 className="text-2xl font-bold text-gray-900">{category.name}</h1>
            <p className="text-sm text-gray-500">Select items you have in your pantry</p>
          </div>

          {/* Item grid */}
          <OnboardingStep
            category={category}
            selectedItems={currentCategoryItems}
            onToggleItem={handleToggleItem}
            onUpdateItem={handleUpdateItem}
          />

          {/* Error */}
          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}
        </div>
      </div>

      {/* Fixed bottom navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-4 safe-area-bottom">
        <div className="max-w-lg mx-auto flex gap-3">
          <button
            type="button"
            onClick={handleSkip}
            disabled={isSubmitting}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={isSubmitting}
            className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting
              ? 'Saving…'
              : isLastStep
              ? 'Finish Setup ✓'
              : 'Next →'}
          </button>
        </div>
      </div>
    </div>
  );
}
