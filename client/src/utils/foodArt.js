// Picks an emoji, colour and suggested category for a food name.
// Order matters: more specific words come first ("peanut butter" before "butter").
const FOODS = [
  ['peanut butter', '🥜', 35, 'Pantry'], ['ice cream', '🍨', 330, 'Frozen'], ['eggplant', '🍆', 280, 'Vegetables'],
  ['sweet potato', '🍠', 25, 'Vegetables'], ['hot dog', '🌭', 15, 'Meat'], ['chickpea', '🫘', 40, 'Pantry'],
  ['milk', '🥛', 205, 'Dairy'], ['cheese', '🧀', 45, 'Dairy'], ['paneer', '🧀', 50, 'Dairy'], ['butter', '🧈', 50, 'Dairy'],
  ['yogurt', '🥣', 200, 'Dairy'], ['yoghurt', '🥣', 200, 'Dairy'], ['curd', '🥣', 200, 'Dairy'], ['cream', '🥛', 200, 'Dairy'],
  ['egg', '🥚', 40, 'Eggs'], ['chicken', '🍗', 20, 'Meat'], ['beef', '🥩', 355, 'Meat'], ['steak', '🥩', 355, 'Meat'],
  ['mutton', '🍖', 10, 'Meat'], ['lamb', '🍖', 10, 'Meat'], ['pork', '🥓', 350, 'Meat'], ['bacon', '🥓', 350, 'Meat'],
  ['sausage', '🌭', 15, 'Meat'], ['ham', '🍖', 5, 'Meat'], ['fish', '🐟', 200, 'Seafood'], ['salmon', '🍣', 12, 'Seafood'],
  ['prawn', '🦐', 12, 'Seafood'], ['shrimp', '🦐', 12, 'Seafood'], ['crab', '🦀', 5, 'Seafood'], ['tuna', '🐟', 210, 'Seafood'],
  ['tomato', '🍅', 6, 'Vegetables'], ['potato', '🥔', 35, 'Vegetables'], ['onion', '🧅', 40, 'Vegetables'], ['garlic', '🧄', 45, 'Vegetables'],
  ['carrot', '🥕', 28, 'Vegetables'], ['broccoli', '🥦', 125, 'Vegetables'], ['cauliflower', '🥦', 100, 'Vegetables'],
  ['spinach', '🥬', 130, 'Vegetables'], ['lettuce', '🥬', 110, 'Vegetables'], ['cabbage', '🥬', 120, 'Vegetables'],
  ['coriander', '🌿', 125, 'Vegetables'], ['mint', '🌿', 135, 'Vegetables'], ['basil', '🌿', 130, 'Vegetables'],
  ['cucumber', '🥒', 110, 'Vegetables'], ['pepper', '🫑', 105, 'Vegetables'], ['capsicum', '🫑', 105, 'Vegetables'],
  ['chilli', '🌶️', 5, 'Vegetables'], ['chili', '🌶️', 5, 'Vegetables'], ['corn', '🌽', 48, 'Vegetables'], ['mushroom', '🍄', 20, 'Vegetables'],
  ['beans', '🫘', 95, 'Vegetables'], ['peas', '🫛', 100, 'Vegetables'], ['pumpkin', '🎃', 28, 'Vegetables'], ['avocado', '🥑', 90, 'Fruit'],
  ['apple', '🍎', 0, 'Fruit'], ['banana', '🍌', 50, 'Fruit'], ['orange', '🍊', 30, 'Fruit'], ['lemon', '🍋', 55, 'Fruit'],
  ['lime', '🍋', 90, 'Fruit'], ['grape', '🍇', 285, 'Fruit'], ['strawberr', '🍓', 350, 'Fruit'], ['blueberr', '🫐', 235, 'Fruit'],
  ['mango', '🥭', 40, 'Fruit'], ['pineapple', '🍍', 50, 'Fruit'], ['watermelon', '🍉', 355, 'Fruit'], ['melon', '🍈', 100, 'Fruit'],
  ['peach', '🍑', 20, 'Fruit'], ['pear', '🍐', 90, 'Fruit'], ['cherr', '🍒', 350, 'Fruit'], ['kiwi', '🥝', 95, 'Fruit'],
  ['coconut', '🥥', 30, 'Fruit'], ['bread', '🍞', 35, 'Bakery'], ['bun', '🍞', 35, 'Bakery'], ['bagel', '🥯', 35, 'Bakery'],
  ['croissant', '🥐', 35, 'Bakery'], ['cake', '🍰', 335, 'Bakery'], ['cookie', '🍪', 32, 'Snacks'], ['biscuit', '🍪', 32, 'Snacks'],
  ['pizza', '🍕', 12, 'Leftovers'], ['burger', '🍔', 25, 'Leftovers'], ['sandwich', '🥪', 40, 'Leftovers'], ['pasta', '🍝', 40, 'Pantry'],
  ['noodle', '🍜', 30, 'Pantry'], ['rice', '🍚', 45, 'Pantry'], ['soup', '🍲', 20, 'Leftovers'], ['curry', '🍛', 28, 'Leftovers'],
  ['salad', '🥗', 105, 'Leftovers'], ['juice', '🧃', 30, 'Drinks'], ['water', '💧', 200, 'Drinks'], ['soda', '🥤', 5, 'Drinks'],
  ['coffee', '☕', 25, 'Drinks'], ['tea', '🍵', 100, 'Drinks'], ['beer', '🍺', 45, 'Drinks'], ['wine', '🍷', 350, 'Drinks'],
  ['honey', '🍯', 42, 'Pantry'], ['jam', '🍓', 350, 'Pantry'], ['ketchup', '🍅', 6, 'Sauces'], ['sauce', '🥫', 15, 'Sauces'],
  ['mayo', '🥫', 50, 'Sauces'], ['pickle', '🥒', 100, 'Sauces'], ['tofu', '🧊', 50, 'Vegetables'], ['nut', '🥜', 35, 'Snacks'],
  ['chocolate', '🍫', 20, 'Snacks'], ['chips', '🍟', 45, 'Snacks'],
];

const CATEGORY_ART = {
  dairy: ['🥛', 205], vegetables: ['🥬', 120], vegetable: ['🥬', 120], veggies: ['🥬', 120], fruit: ['🍎', 0], fruits: ['🍎', 0],
  meat: ['🍗', 20], seafood: ['🐟', 200], bakery: ['🍞', 35], bread: ['🍞', 35], drinks: ['🧃', 30], beverages: ['🧃', 30],
  leftovers: ['🍱', 28], sauces: ['🥫', 15], pantry: ['🥫', 38], frozen: ['🧊', 195], snacks: ['🍪', 32], eggs: ['🥚', 40],
};

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function getFoodArt(name = '', category = '') {
  const text = String(name).toLowerCase();
  for (const [word, emoji, hue, suggestedCategory] of FOODS) {
    const pattern = new RegExp(`(^|[^a-z])${escape(word)}[a-z]{0,3}($|[^a-z])`);
    if (pattern.test(text)) return { emoji, hue, category: suggestedCategory, matched: true };
  }
  const fallback = CATEGORY_ART[String(category).trim().toLowerCase()];
  if (fallback) return { emoji: fallback[0], hue: fallback[1], category: '', matched: false };
  return { emoji: '🍽️', hue: 150, category: '', matched: false };
}

export const CATEGORY_CHOICES = ['Dairy', 'Vegetables', 'Fruit', 'Meat', 'Seafood', 'Eggs', 'Bakery', 'Leftovers', 'Drinks', 'Sauces', 'Pantry', 'Frozen', 'Snacks'];
export const FOOD_SUGGESTIONS = ['Milk', 'Eggs', 'Tomatoes', 'Spinach', 'Chicken breast', 'Paneer', 'Yogurt', 'Bread', 'Carrots', 'Cheese', 'Butter', 'Mushrooms', 'Strawberries', 'Leftover rice', 'Orange juice', 'Salmon', 'Cucumber', 'Mango', 'Coriander', 'Curd'];
