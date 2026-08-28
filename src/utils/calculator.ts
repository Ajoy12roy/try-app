import { Person, ReceiptData, ItemAssignment, CalculationSummary, PersonBreakdown, PersonItemDetail } from '../types';

export const PERSON_COLORS = [
  '#2563EB', // Blue
  '#059669', // Emerald
  '#D97706', // Amber
  '#DC2626', // Red
  '#7C3AED', // Violet
  '#DB2777', // Pink
  '#0891B2', // Cyan
  '#4F46E5', // Indigo
  '#EA580C', // Orange
  '#16A34A', // Green
];

export function getPersonColor(index: number): string {
  return PERSON_COLORS[index % PERSON_COLORS.length];
}

export function calculateBillSplit(
  receipt: ReceiptData,
  people: Person[],
  assignments: ItemAssignment[]
): CalculationSummary {
  // Map itemId -> personIds
  const assignmentMap = new Map<string, string[]>();
  assignments.forEach((a) => {
    if (a.personIds.length > 0) {
      assignmentMap.set(a.itemId, a.personIds);
    }
  });

  const peopleMap = new Map<string, Person>();
  people.forEach((p) => peopleMap.set(p.id, p));

  // Initialize breakdown for each person
  const personItemsMap = new Map<string, PersonItemDetail[]>();
  people.forEach((p) => {
    personItemsMap.set(p.id, []);
  });

  let totalAssignedItemCost = 0;
  let unassignedItemCost = 0;
  const unassignedItems = [];

  // Iterate over receipt items and allocate shares
  for (const item of receipt.items) {
    const totalItemPrice = item.price * (item.quantity || 1);
    const assignedPersonIds = assignmentMap.get(item.id) || [];

    if (assignedPersonIds.length === 0) {
      unassignedItemCost += totalItemPrice;
      unassignedItems.push(item);
    } else {
      totalAssignedItemCost += totalItemPrice;
      const validPersonIds = assignedPersonIds.filter((pid) => peopleMap.has(pid));
      
      if (validPersonIds.length === 0) {
        unassignedItemCost += totalItemPrice;
        unassignedItems.push(item);
        continue;
      }

      const fraction = 1 / validPersonIds.length;
      const costPerPerson = totalItemPrice * fraction;

      validPersonIds.forEach((pid) => {
        const list = personItemsMap.get(pid) || [];
        list.push({
          item,
          fraction,
          cost: costPerPerson,
        });
        personItemsMap.set(pid, list);
      });
    }
  }

  // Calculate each person's subtotal
  const peopleBreakdowns: PersonBreakdown[] = [];
  const baseSubtotal = receipt.subtotal > 0 ? receipt.subtotal : (totalAssignedItemCost + unassignedItemCost);

  // Tip calculation
  let calculatedTip = receipt.tip;
  if (receipt.tipType === 'percentage' && receipt.tipPercentage !== undefined) {
    calculatedTip = (baseSubtotal * receipt.tipPercentage) / 100;
  }

  const tax = receipt.tax || 0;
  const discount = receipt.discount || 0;
  const serviceFee = receipt.serviceFee || 0;

  const payer = people.find((p) => p.isPayer);

  // Allocate proportional tax, tip, discount, service fee based on personal subtotal
  for (const person of people) {
    const items = personItemsMap.get(person.id) || [];
    const itemsSubtotal = items.reduce((acc, curr) => acc + curr.cost, 0);

    // Ratio of this person's subtotal against total bill subtotal (or total assigned)
    const ratio = baseSubtotal > 0 ? (itemsSubtotal / baseSubtotal) : (people.length > 0 ? 1 / people.length : 0);

    const taxShare = Number((tax * ratio).toFixed(2));
    const tipShare = Number((calculatedTip * ratio).toFixed(2));
    const serviceFeeShare = Number((serviceFee * ratio).toFixed(2));
    const discountShare = Number((discount * ratio).toFixed(2));

    const totalOwed = Number((itemsSubtotal + taxShare + tipShare + serviceFeeShare - discountShare).toFixed(2));

    // If this person is the payer, what is their net balance?
    let netBalance = 0;
    if (person.isPayer) {
      // Payer paid the whole bill, so everyone else owes them
      netBalance = Number((receipt.total - totalOwed).toFixed(2));
    } else {
      netBalance = -totalOwed;
    }

    peopleBreakdowns.push({
      person,
      assignedItems: items,
      itemsSubtotal: Number(itemsSubtotal.toFixed(2)),
      taxShare,
      tipShare,
      serviceFeeShare,
      discountShare,
      totalOwed: Math.max(0, totalOwed),
      netBalance,
    });
  }

  const isFullyAssigned = unassignedItems.length === 0 && receipt.items.length > 0;

  return {
    totalBill: receipt.total,
    subtotal: baseSubtotal,
    tax,
    tip: calculatedTip,
    serviceFee,
    discount,
    totalAssignedItemCost: Number(totalAssignedItemCost.toFixed(2)),
    unassignedItemCost: Number(unassignedItemCost.toFixed(2)),
    unassignedItems,
    isFullyAssigned,
    peopleBreakdowns,
    payer,
  };
}

export function generateSplitSummaryText(
  receipt: ReceiptData,
  summary: CalculationSummary
): string {
  const currency = receipt.currency || '$';
  let text = `🧾 *Bill Breakdown - ${receipt.merchantName || 'Receipt'}*\n`;
  text += `Total: ${currency}${summary.totalBill.toFixed(2)} (Subtotal: ${currency}${summary.subtotal.toFixed(2)}, Tax: ${currency}${summary.tax.toFixed(2)}, Tip: ${currency}${summary.tip.toFixed(2)})\n\n`;

  if (summary.payer) {
    text += `💳 *Paid by:* ${summary.payer.name}\n\n`;
  }

  summary.peopleBreakdowns.forEach((p) => {
    if (p.assignedItems.length === 0) {
      text += `👤 *${p.person.name}*: ${currency}0.00 (No items assigned)\n`;
      return;
    }
    text += `👤 *${p.person.name}*: *${currency}${p.totalOwed.toFixed(2)}*\n`;
    p.assignedItems.forEach((i) => {
      const shareNote = i.fraction < 1 ? ` (split 1/${Math.round(1 / i.fraction)})` : '';
      text += `  • ${i.item.name}${shareNote}: ${currency}${i.cost.toFixed(2)}\n`;
    });
    text += `  • Tax (${currency}${p.taxShare.toFixed(2)}) + Tip (${currency}${p.tipShare.toFixed(2)})${p.discountShare > 0 ? ` - Disc (${currency}${p.discountShare.toFixed(2)})` : ''}\n\n`;
  });

  if (summary.unassignedItems.length > 0) {
    text += `⚠️ *Unassigned Items (${currency}${summary.unassignedItemCost.toFixed(2)}):*\n`;
    summary.unassignedItems.forEach((i) => {
      text += `  • ${i.name}: ${currency}${(i.price * i.quantity).toFixed(2)}\n`;
    });
  }

  return text;
}
