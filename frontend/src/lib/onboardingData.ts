import type { Category } from './types';

export interface OnboardingCategory {
  name: Category;
  icon: string;
  items: string[];
}

export const ONBOARDING_CATEGORIES: OnboardingCategory[] = [
  {
    name: 'Grains',
    icon: '🌾',
    items: ['Rice', 'Wheat Flour', 'Oats', 'Pasta', 'Bread', 'Cornmeal', 'Quinoa', 'Barley'],
  },
  {
    name: 'Dairy',
    icon: '🥛',
    items: ['Milk', 'Butter', 'Cheese', 'Yogurt', 'Cream', 'Paneer', 'Ghee'],
  },
  {
    name: 'Produce',
    icon: '🥦',
    items: ['Tomatoes', 'Onions', 'Garlic', 'Potatoes', 'Spinach', 'Carrots', 'Lemons', 'Ginger'],
  },
  {
    name: 'Proteins',
    icon: '🥚',
    items: ['Eggs', 'Chicken', 'Lentils', 'Chickpeas', 'Kidney Beans', 'Tofu', 'Fish', 'Paneer'],
  },
  {
    name: 'Spices & Condiments',
    icon: '🌶️',
    items: ['Salt', 'Turmeric', 'Cumin', 'Coriander', 'Chili Powder', 'Garam Masala', 'Oil', 'Vinegar', 'Soy Sauce'],
  },
  {
    name: 'Beverages',
    icon: '☕',
    items: ['Tea', 'Coffee', 'Sugar', 'Juice', 'Water Bottles', 'Coconut Water'],
  },
  {
    name: 'Snacks',
    icon: '🍿',
    items: ['Biscuits', 'Chips', 'Nuts', 'Dried Fruits', 'Popcorn', 'Granola Bars'],
  },
  {
    name: 'Frozen',
    icon: '🧊',
    items: ['Frozen Peas', 'Frozen Corn', 'Ice Cream', 'Frozen Bread', 'Frozen Vegetables'],
  },
  {
    name: 'Household',
    icon: '🧹',
    items: ['Dish Soap', 'Laundry Detergent', 'Paper Towels', 'Trash Bags', 'Hand Wash'],
  },
  {
    name: 'Other',
    icon: '📦',
    items: ['Honey', 'Jam', 'Peanut Butter', 'Chocolate', 'Baking Powder', 'Yeast'],
  },
];
