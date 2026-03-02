export const CURRENCY = "PHP";
export const CURRENCY_LOCALE = "en-PH";

export const TX_TYPES = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
];

export const DEFAULT_CATEGORIES = [
  // Expense
  { type: "expense", name: "Food" },
  { type: "expense", name: "Transport" },
  { type: "expense", name: "Bills" },
  { type: "expense", name: "Rent" },
  { type: "expense", name: "Shopping" },
  { type: "expense", name: "Health" },
  { type: "expense", name: "Entertainment" },
  // Income
  { type: "income", name: "Salary" },
  { type: "income", name: "Freelance" },
  { type: "income", name: "Gift" },
];
