export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  notes?: string;
}

export interface ReceiptData {
  id: string;
  merchantName: string;
  date?: string;
  currency: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  tip: number;
  tipType: 'percentage' | 'fixed';
  tipPercentage?: number;
  discount: number;
  serviceFee: number;
  total: number;
  imageUrl?: string;
  rawText?: string;
}

export interface Person {
  id: string;
  name: string;
  color: string;
  avatarBg?: string;
  isPayer?: boolean;
  paidAmount?: number;
}

export interface ItemAssignment {
  itemId: string;
  personIds: string[]; // List of person IDs sharing this item
  customSplit?: Record<string, number>; // optional custom weights/fractions
}

export interface PersonItemDetail {
  item: ReceiptItem;
  fraction: number;
  cost: number;
}

export interface PersonBreakdown {
  person: Person;
  assignedItems: PersonItemDetail[];
  itemsSubtotal: number;
  taxShare: number;
  tipShare: number;
  serviceFeeShare: number;
  discountShare: number;
  totalOwed: number;
  netBalance: number; // if person paid upfront, positive means they are owed, negative means they owe
}

export interface CalculationSummary {
  totalBill: number;
  subtotal: number;
  tax: number;
  tip: number;
  serviceFee: number;
  discount: number;
  totalAssignedItemCost: number;
  unassignedItemCost: number;
  unassignedItems: ReceiptItem[];
  isFullyAssigned: boolean;
  peopleBreakdowns: PersonBreakdown[];
  payer?: Person;
}

export interface ChatActionDetail {
  type: 'assign' | 'unassign' | 'split' | 'tip_update' | 'tax_update' | 'item_add' | 'item_remove' | 'person_add' | 'payer_set';
  description: string;
  itemName?: string;
  personNames?: string[];
  amount?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  actions?: ChatActionDetail[];
  suggestedFollowUps?: string[];
  isError?: boolean;
}
