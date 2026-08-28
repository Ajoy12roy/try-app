import React, { useState, useMemo } from 'react';
import { SAMPLE_RECEIPTS } from './data/sampleReceipts';
import {
  ReceiptData,
  Person,
  ItemAssignment,
  ChatMessage,
  ReceiptItem,
  ChatActionDetail,
} from './types';
import { calculateBillSplit, getPersonColor } from './utils/calculator';
import { Navbar } from './components/Navbar';
import { ReceiptLeftPane } from './components/ReceiptLeftPane';
import { ChatRightPane } from './components/ChatRightPane';
import { ReceiptUploader } from './components/ReceiptUploader';
import { AddItemModal } from './components/AddItemModal';
import { SettlementModal } from './components/SettlementModal';

export default function App() {
  // Initial Receipt
  const [currentReceipt, setCurrentReceipt] = useState<ReceiptData>(SAMPLE_RECEIPTS[0]);

  // Group Members (default with sample names for instant playability)
  const [people, setPeople] = useState<Person[]>([
    { id: 'p-1', name: 'Dhruv', color: getPersonColor(0), isPayer: false },
    { id: 'p-2', name: 'Sarah', color: getPersonColor(1), isPayer: false },
    { id: 'p-3', name: 'Sue', color: getPersonColor(2), isPayer: false },
    { id: 'p-4', name: 'Alex', color: getPersonColor(3), isPayer: false },
  ]);

  // Item Assignments: itemId -> personIds
  const [assignments, setAssignments] = useState<ItemAssignment[]>([
    // Start with a few initial assignments for immediate live visualization
    { itemId: 'item-1', personIds: ['p-1'] }, // Dhruv had nachos
    { itemId: 'item-4', personIds: ['p-2', 'p-3'] }, // Sarah and Sue shared pizza
  ]);

  // Multi-Turn Chat Conversation Messages
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-1',
      role: 'assistant',
      content: `👋 Hi! I'm your bill-splitting AI assistant.\n\nI've loaded **${SAMPLE_RECEIPTS[0].merchantName}** on the left. You can type natural language instructions to assign items, like:\n• "Dhruv had the nachos"\n• "Sarah and Sue shared the pizza"\n• "Everyone split the guacamole"\n• "Alex paid the bill" or "Make tip 20%"\n\nI will calculate each person's exact share with **proportional tax and tip** distributed automatically!`,
      timestamp: Date.now(),
      suggestedFollowUps: [
        'Dhruv had the nachos',
        'Sarah and Sue shared the pizza',
        'Everyone split the guacamole',
        'Alex had 2 beers',
      ],
    },
  ]);

  // Loading / Processing States
  const [isProcessing, setIsProcessing] = useState(false);

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Real-time calculation summary (memoized)
  const summary = useMemo(() => {
    return calculateBillSplit(currentReceipt, people, assignments);
  }, [currentReceipt, people, assignments]);

  // Add person helper
  const addPerson = (name: string): Person => {
    const existing = people.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;

    const newPerson: Person = {
      id: `p-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: name.trim(),
      color: getPersonColor(people.length),
    };
    setPeople((prev) => [...prev, newPerson]);
    return newPerson;
  };

  // Switch Receipt Sample
  const handleSelectSample = (sample: ReceiptData) => {
    setCurrentReceipt(sample);
    setAssignments([]);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-sample-${Date.now()}`,
        role: 'assistant',
        content: `Loaded **${sample.merchantName}** (${sample.items.length} items, total: ${sample.currency || '$'}${sample.total.toFixed(2)}). All items are currently unassigned. Who had what?`,
        timestamp: Date.now(),
        suggestedFollowUps: [
          `Dhruv had the ${sample.items[0]?.name || 'first item'}`,
          `Everyone split the ${sample.items[1]?.name || 'appetizer'}`,
          `Set tip to 20%`,
        ],
      },
    ]);
  };

  // Upload/Parsed Receipt
  const handleReceiptParsed = (newReceipt: ReceiptData) => {
    setCurrentReceipt(newReceipt);
    setAssignments([]);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-ocr-${Date.now()}`,
        role: 'assistant',
        content: `✨ Successfully scanned receipt from **${newReceipt.merchantName}**! Found ${newReceipt.items.length} items totaling ${newReceipt.currency || '$'}${newReceipt.total.toFixed(2)}.\n\nTell me who ordered which dishes!`,
        timestamp: Date.now(),
        suggestedFollowUps: [
          `Dhruv had the ${newReceipt.items[0]?.name || 'first dish'}`,
          `Everyone split the ${newReceipt.items[1]?.name || 'drinks'}`,
          `Make tip 18%`,
        ],
      },
    ]);
  };

  // Send message to Gemini chat-split endpoint
  const handleSendMessage = async (userText: string) => {
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    try {
      const response = await fetch('/api/chat-split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          receipt: currentReceipt,
          assignments,
          people,
          history: messages.slice(-6),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to process command');
      }

      const aiResult = await response.json();

      let updatedPeopleList = [...people];
      let updatedAssignments = [...assignments];
      let updatedReceipt = { ...currentReceipt };
      const actionsApplied: ChatActionDetail[] = [];

      // 1. Add any newly recognized people
      if (aiResult.newPeopleToAdd && Array.isArray(aiResult.newPeopleToAdd)) {
        aiResult.newPeopleToAdd.forEach((name: string) => {
          if (!updatedPeopleList.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
            const newP: Person = {
              id: `p-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
              name,
              color: getPersonColor(updatedPeopleList.length),
            };
            updatedPeopleList.push(newP);
            actionsApplied.push({
              type: 'person_add',
              description: `Added new person "${name}" to the group`,
              personNames: [name],
            });
          }
        });
      }

      // Helper to find person by name (case-insensitive) or create
      const getOrCreatePerson = (name: string): Person => {
        let found = updatedPeopleList.find((p) => p.name.toLowerCase() === name.toLowerCase());
        if (!found) {
          found = {
            id: `p-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            name,
            color: getPersonColor(updatedPeopleList.length),
          };
          updatedPeopleList.push(found);
        }
        return found;
      };

      // 2. Add any newly created items
      if (aiResult.newItemsToAdd && Array.isArray(aiResult.newItemsToAdd)) {
        aiResult.newItemsToAdd.forEach((newItem: any) => {
          const createdItem: ReceiptItem = {
            id: `item-ai-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            name: newItem.name,
            price: newItem.price,
            quantity: newItem.quantity || 1,
            category: newItem.category || 'General',
          };
          updatedReceipt.items = [...updatedReceipt.items, createdItem];
          updatedReceipt.subtotal = Number((updatedReceipt.subtotal + createdItem.price * createdItem.quantity).toFixed(2));
          updatedReceipt.total = Number((updatedReceipt.total + createdItem.price * createdItem.quantity).toFixed(2));

          // Assign to people if specified
          if (newItem.assignedToNames && Array.isArray(newItem.assignedToNames)) {
            const pids = newItem.assignedToNames.map((n: string) => getOrCreatePerson(n).id);
            updatedAssignments = [
              ...updatedAssignments.filter((a) => a.itemId !== createdItem.id),
              { itemId: createdItem.id, personIds: pids },
            ];
          }

          actionsApplied.push({
            type: 'item_add',
            description: `Added "${createdItem.name}" ($${createdItem.price.toFixed(2)}) to receipt`,
            itemName: createdItem.name,
          });
        });
      }

      // 3. Process item assignments
      if (aiResult.itemAssignments && Array.isArray(aiResult.itemAssignments)) {
        aiResult.itemAssignments.forEach((assignmentAction: any) => {
          // Find matching item by ID or name
          let item = updatedReceipt.items.find((i) => i.id === assignmentAction.itemId);
          if (!item && assignmentAction.itemName) {
            item = updatedReceipt.items.find((i) =>
              i.name.toLowerCase().includes(assignmentAction.itemName.toLowerCase())
            );
          }

          if (!item) return;

          const targetPersonIds: string[] = [];
          if (assignmentAction.action === 'split_everyone') {
            targetPersonIds.push(...updatedPeopleList.map((p) => p.id));
          } else if (assignmentAction.personNames && Array.isArray(assignmentAction.personNames)) {
            assignmentAction.personNames.forEach((name: string) => {
              const p = getOrCreatePerson(name);
              targetPersonIds.push(p.id);
            });
          }

          const existingAssignment = updatedAssignments.find((a) => a.itemId === item!.id);
          let newPersonIds: string[] = [];

          if (assignmentAction.action === 'assign' || assignmentAction.action === 'split_everyone') {
            newPersonIds = targetPersonIds;
          } else if (assignmentAction.action === 'add_person') {
            newPersonIds = Array.from(new Set([...(existingAssignment?.personIds || []), ...targetPersonIds]));
          } else if (assignmentAction.action === 'unassign') {
            newPersonIds = (existingAssignment?.personIds || []).filter((pid) => !targetPersonIds.includes(pid));
          }

          updatedAssignments = [
            ...updatedAssignments.filter((a) => a.itemId !== item!.id),
            { itemId: item!.id, personIds: newPersonIds },
          ];

          const assignedNames = newPersonIds
            .map((pid) => updatedPeopleList.find((p) => p.id === pid)?.name)
            .filter(Boolean);

          actionsApplied.push({
            type: newPersonIds.length > 1 ? 'split' : 'assign',
            description:
              assignedNames.length > 0
                ? `${item.name} ($${(item.price * item.quantity).toFixed(2)}) → ${assignedNames.join(', ')}`
                : `Unassigned ${item.name}`,
            itemName: item.name,
            personNames: assignedNames as string[],
          });
        });
      }

      // 4. Update Tip
      if (aiResult.updatedTip) {
        if (aiResult.updatedTip.type === 'percentage') {
          updatedReceipt.tipType = 'percentage';
          updatedReceipt.tipPercentage = aiResult.updatedTip.value;
          updatedReceipt.tip = Number(((updatedReceipt.subtotal * aiResult.updatedTip.value) / 100).toFixed(2));
        } else {
          updatedReceipt.tipType = 'fixed';
          updatedReceipt.tip = aiResult.updatedTip.value;
        }
        updatedReceipt.total = Number(
          (updatedReceipt.subtotal + updatedReceipt.tax + updatedReceipt.tip + updatedReceipt.serviceFee - updatedReceipt.discount).toFixed(2)
        );
        actionsApplied.push({
          type: 'tip_update',
          description: `Updated tip to ${aiResult.updatedTip.type === 'percentage' ? `${aiResult.updatedTip.value}%` : `$${aiResult.updatedTip.value.toFixed(2)}`}`,
        });
      }

      // 5. Update Tax
      if (typeof aiResult.updatedTax === 'number') {
        updatedReceipt.tax = aiResult.updatedTax;
        updatedReceipt.total = Number(
          (updatedReceipt.subtotal + updatedReceipt.tax + updatedReceipt.tip + updatedReceipt.serviceFee - updatedReceipt.discount).toFixed(2)
        );
        actionsApplied.push({
          type: 'tax_update',
          description: `Updated tax to $${aiResult.updatedTax.toFixed(2)}`,
        });
      }

      // 6. Update Payer
      if (aiResult.payerName) {
        const payer = getOrCreatePerson(aiResult.payerName);
        updatedPeopleList = updatedPeopleList.map((p) => ({
          ...p,
          isPayer: p.id === payer.id,
        }));
        actionsApplied.push({
          type: 'payer_set',
          description: `Set ${payer.name} as upfront bill payer`,
          personNames: [payer.name],
        });
      }

      // Apply all states
      setPeople(updatedPeopleList);
      setAssignments(updatedAssignments);
      setCurrentReceipt(updatedReceipt);

      // Append assistant message
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-ai-${Date.now()}`,
          role: 'assistant',
          content: aiResult.assistantReply || 'Updated the bill split.',
          timestamp: Date.now(),
          actions: actionsApplied.length > 0 ? actionsApplied : undefined,
          suggestedFollowUps: aiResult.suggestedFollowUps || [],
        },
      ]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-err-${Date.now()}`,
          role: 'assistant',
          content: `Sorry, I encountered an issue: ${err.message || 'Unable to process request.'}. Please try again.`,
          timestamp: Date.now(),
          isError: true,
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  // Toggle person assignment on a line item
  const handleTogglePerson = (itemId: string, personId: string) => {
    setAssignments((prev) => {
      const existing = prev.find((a) => a.itemId === itemId);
      if (!existing) {
        return [...prev, { itemId, personIds: [personId] }];
      }
      const isAssigned = existing.personIds.includes(personId);
      const updatedIds = isAssigned
        ? existing.personIds.filter((id) => id !== personId)
        : [...existing.personIds, personId];
      return [...prev.filter((a) => a.itemId !== itemId), { itemId, personIds: updatedIds }];
    });
  };

  // Split item with all people
  const handleSplitWithAll = (itemId: string) => {
    if (people.length === 0) return;
    setAssignments((prev) => [
      ...prev.filter((a) => a.itemId !== itemId),
      { itemId, personIds: people.map((p) => p.id) },
    ]);
  };

  // Delete line item
  const handleDeleteItem = (itemId: string) => {
    setCurrentReceipt((prev) => {
      const remainingItems = prev.items.filter((i) => i.id !== itemId);
      const subtotal = remainingItems.reduce((sum, it) => sum + it.price * (it.quantity || 1), 0);
      const tip = prev.tipType === 'percentage' && prev.tipPercentage ? (subtotal * prev.tipPercentage) / 100 : prev.tip;
      const total = subtotal + prev.tax + tip + prev.serviceFee - prev.discount;
      return {
        ...prev,
        items: remainingItems,
        subtotal: Number(subtotal.toFixed(2)),
        tip: Number(tip.toFixed(2)),
        total: Number(total.toFixed(2)),
      };
    });
    setAssignments((prev) => prev.filter((a) => a.itemId !== itemId));
  };

  // Add line item manually
  const handleAddItem = (item: ReceiptItem) => {
    setCurrentReceipt((prev) => {
      const items = [...prev.items, item];
      const subtotal = items.reduce((sum, it) => sum + it.price * (it.quantity || 1), 0);
      const tip = prev.tipType === 'percentage' && prev.tipPercentage ? (subtotal * prev.tipPercentage) / 100 : prev.tip;
      const total = subtotal + prev.tax + tip + prev.serviceFee - prev.discount;
      return {
        ...prev,
        items,
        subtotal: Number(subtotal.toFixed(2)),
        tip: Number(tip.toFixed(2)),
        total: Number(total.toFixed(2)),
      };
    });
  };

  // Update Tip
  const handleUpdateTip = (tipType: 'percentage' | 'fixed', tipValue: number) => {
    setCurrentReceipt((prev) => {
      let tip = tipValue;
      if (tipType === 'percentage') {
        tip = (prev.subtotal * tipValue) / 100;
      }
      const total = prev.subtotal + prev.tax + tip + prev.serviceFee - prev.discount;
      return {
        ...prev,
        tipType,
        tipPercentage: tipType === 'percentage' ? tipValue : undefined,
        tip: Number(tip.toFixed(2)),
        total: Number(total.toFixed(2)),
      };
    });
  };

  // Update Tax
  const handleUpdateTax = (taxValue: number) => {
    setCurrentReceipt((prev) => {
      const total = prev.subtotal + taxValue + prev.tip + prev.serviceFee - prev.discount;
      return {
        ...prev,
        tax: Number(taxValue.toFixed(2)),
        total: Number(total.toFixed(2)),
      };
    });
  };

  // Update Discount
  const handleUpdateDiscount = (discountValue: number) => {
    setCurrentReceipt((prev) => {
      const total = prev.subtotal + prev.tax + prev.tip + prev.serviceFee - discountValue;
      return {
        ...prev,
        discount: Number(discountValue.toFixed(2)),
        total: Number(total.toFixed(2)),
      };
    });
  };

  // Set Payer
  const handleSetPayer = (personId: string) => {
    setPeople((prev) =>
      prev.map((p) => ({
        ...p,
        isPayer: p.id === personId ? !p.isPayer : false,
      }))
    );
  };

  // Remove Person
  const handleRemovePerson = (personId: string) => {
    setPeople((prev) => prev.filter((p) => p.id !== personId));
    setAssignments((prev) =>
      prev.map((a) => ({
        ...a,
        personIds: a.personIds.filter((pid) => pid !== personId),
      }))
    );
  };

  // Reset assignments
  const handleReset = () => {
    setAssignments([]);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-reset-${Date.now()}`,
        role: 'system',
        content: 'All item assignments have been reset.',
        timestamp: Date.now(),
      },
    ]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Top Navigation */}
      <Navbar
        currentReceipt={currentReceipt}
        onSelectSample={handleSelectSample}
        onOpenUpload={() => setIsUploadOpen(true)}
        onOpenShare={() => setIsShareOpen(true)}
        onReset={handleReset}
        isProcessing={isProcessing}
      />

      {/* Main Split-Screen Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-2 sm:p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 min-h-0">
        {/* Left Pane: Receipt Breakdown (5 cols on lg, 6 on xl) */}
        <div className="lg:col-span-6 xl:col-span-5 h-[580px] lg:h-[calc(100vh-110px)] rounded-3xl overflow-hidden border border-slate-800 bg-slate-900/40 shadow-xl flex flex-col">
          <ReceiptLeftPane
            receipt={currentReceipt}
            assignments={assignments}
            people={people}
            summary={summary}
            onTogglePerson={handleTogglePerson}
            onSplitWithAll={handleSplitWithAll}
            onDeleteItem={handleDeleteItem}
            onOpenAddItem={() => setIsAddItemOpen(true)}
            onUpdateTip={handleUpdateTip}
            onUpdateTax={handleUpdateTax}
            onUpdateDiscount={handleUpdateDiscount}
          />
        </div>

        {/* Right Pane: AI Chat & Real-Time Splitter (6 cols on lg, 7 on xl) */}
        <div className="lg:col-span-6 xl:col-span-7 h-[640px] lg:h-[calc(100vh-110px)] rounded-3xl overflow-hidden border border-slate-800 bg-slate-900/40 shadow-xl flex flex-col">
          <ChatRightPane
            receipt={currentReceipt}
            messages={messages}
            people={people}
            summary={summary}
            isProcessing={isProcessing}
            onSendMessage={handleSendMessage}
            onAddPerson={addPerson}
            onSetPayer={handleSetPayer}
            onRemovePerson={handleRemovePerson}
          />
        </div>
      </main>

      {/* Upload Image Modal */}
      <ReceiptUploader
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onReceiptParsed={handleReceiptParsed}
      />

      {/* Add Item Modal */}
      <AddItemModal
        isOpen={isAddItemOpen}
        onClose={() => setIsAddItemOpen(false)}
        onAddItem={handleAddItem}
        currency={currentReceipt.currency || '$'}
      />

      {/* Settlement / Share Modal */}
      <SettlementModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        receipt={currentReceipt}
        summary={summary}
      />
    </div>
  );
}
