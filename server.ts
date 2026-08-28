import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 25mb limit for receipt photos
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is missing.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API: Parse Receipt Image using Gemini Vision
app.post('/api/parse-receipt', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Image base64 data is required' });
    }

    const ai = getGeminiClient();

    // Clean base64 string if it contains data URI header
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');

    const prompt = `You are an expert receipt OCR and parsing assistant. 
Analyze this receipt image and extract the itemized data accurately into structured JSON.
Rules:
1. Extract the merchant/store name.
2. Extract the date/time if present.
3. Extract each line item with exact item name, quantity (default to 1 if not specified), total item price (quantity * unit price), and reasonable category (e.g. Appetizer, Mains, Drinks, Dessert, Sides, Other).
4. Extract subtotal, tax, tip (if already on receipt), discounts, service fees, and final grand total.
5. If subtotal is not printed, sum the item prices.
6. If tax or tip is not printed, default them to 0.
7. Ensure all number values are positive numbers rounded to 2 decimal places.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchantName: { type: Type.STRING, description: 'Name of the restaurant or store' },
            date: { type: Type.STRING, description: 'Date and time of transaction if visible' },
            currency: { type: Type.STRING, description: 'Currency symbol like $ or €' },
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: 'Name of the item' },
                  quantity: { type: Type.NUMBER, description: 'Quantity of items' },
                  price: { type: Type.NUMBER, description: 'Total price for this line item' },
                  category: { type: Type.STRING, description: 'Item category' },
                },
                required: ['name', 'price'],
              },
            },
            subtotal: { type: Type.NUMBER, description: 'Subtotal before tax & tip' },
            tax: { type: Type.NUMBER, description: 'Sales tax amount' },
            tip: { type: Type.NUMBER, description: 'Tip amount if printed on receipt' },
            discount: { type: Type.NUMBER, description: 'Discount or coupon amount' },
            serviceFee: { type: Type.NUMBER, description: 'Service charge or delivery fee' },
            total: { type: Type.NUMBER, description: 'Grand total on the receipt' },
          },
          required: ['merchantName', 'items', 'subtotal', 'total'],
        },
      },
    });

    const parsedText = response.text?.trim();
    if (!parsedText) {
      throw new Error('Gemini returned an empty response');
    }

    const data = JSON.parse(parsedText);

    // Normalize IDs and fallback calculations
    const items = (data.items || []).map((item: any, index: number) => ({
      id: `item-${Date.now()}-${index + 1}`,
      name: item.name || `Item ${index + 1}`,
      price: typeof item.price === 'number' ? item.price : 0,
      quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
      category: item.category || 'General',
    }));

    const calculatedSubtotal = items.reduce((sum: number, it: any) => sum + (it.price || 0), 0);
    const subtotal = data.subtotal || calculatedSubtotal;
    const tax = data.tax || 0;
    const tip = data.tip || 0;
    const discount = data.discount || 0;
    const serviceFee = data.serviceFee || 0;
    const total = data.total || (subtotal + tax + tip + serviceFee - discount);

    res.json({
      id: `receipt-${Date.now()}`,
      merchantName: data.merchantName || 'Receipt',
      date: data.date || new Date().toLocaleString(),
      currency: data.currency || '$',
      items,
      subtotal: Number(subtotal.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      tip: Number(tip.toFixed(2)),
      tipType: 'percentage',
      tipPercentage: subtotal > 0 && tip > 0 ? Number(((tip / subtotal) * 100).toFixed(0)) : 18,
      discount: Number(discount.toFixed(2)),
      serviceFee: Number(serviceFee.toFixed(2)),
      total: Number(total.toFixed(2)),
    });
  } catch (error: any) {
    console.error('Error parsing receipt:', error);
    res.status(500).json({ error: error.message || 'Failed to parse receipt image' });
  }
});

// API: Process Natural Language Split Command via Gemini
app.post('/api/chat-split', async (req, res) => {
  try {
    const {
      message,
      receipt,
      assignments = [],
      people = [],
      history = [],
    } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    const ai = getGeminiClient();

    const currentPeopleSummary = people.map((p: any) => `ID: "${p.id}", Name: "${p.name}"${p.isPayer ? ' (Payer)' : ''}`).join('\n') || 'None yet';
    
    // Map items with current assigned people
    const itemsSummary = (receipt?.items || []).map((item: any) => {
      const assignment = (assignments || []).find((a: any) => a.itemId === item.id);
      const assignedNames = (assignment?.personIds || [])
        .map((pid: string) => people.find((p: any) => p.id === pid)?.name)
        .filter(Boolean)
        .join(', ') || 'Unassigned';
      return `Item ID: "${item.id}" | "${item.name}" (Qty: ${item.quantity || 1}, Price: $${item.price}) -> Assigned to: [${assignedNames}]`;
    }).join('\n');

    const systemPrompt = `You are an intelligent bill-splitting AI assistant.
Your goal is to parse natural language splitting instructions from the user and accurately update the bill item assignments, people list, tip, tax, and payer settings.

CURRENT RECEIPT ITEMS:
${itemsSummary}

CURRENT PEOPLE IN THE GROUP:
${currentPeopleSummary}

RECEIPT TOTALS:
Subtotal: $${receipt?.subtotal || 0}, Tax: $${receipt?.tax || 0}, Tip: $${receipt?.tip || 0}, Total: $${receipt?.total || 0}

INSTRUCTIONS FOR UNDERSTANDING USER COMMANDS:
1. "Dhruv had the nachos" -> Assign the Nachos item to Dhruv. (If Dhruv does not exist in people list, create him).
2. "Sarah and Sue shared the pizza" -> Assign the pizza item to BOTH Sarah and Sue.
3. "Everyone shared the appetizer / drinks / guacamole" -> Assign that item to ALL existing people in the group.
4. "Alex had 2 beers and the burger" -> Assign the beers item and burger item to Alex.
5. "Remove pizza from Sue" -> Remove Sue from the pizza item assignment.
6. "Dhruv paid the bill" or "I paid" (if user name given) -> Set that person as the upfront payer.
7. "Set tip to 20%" or "Tip is $15" -> Update the tip percentage or tip amount.
8. "Add a new dish: Espresso $4 for Dhruv" -> Add the new item to the receipt and assign it to Dhruv.
9. Match item names flexibly using fuzzy logic (e.g. "nachos" matches "Loaded Queso Nachos", "margarita" matches "Classic Lime Margarita").
10. Always provide a friendly, concise conversational explanation of what you updated in the 'assistantReply' field, highlighting who got what and the updated amounts.
11. Return 2-3 relevant 'suggestedFollowUps' prompts the user might say next (e.g. "Assign remaining unassigned items", "Dhruv paid the bill", "Set tip to 20%").`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: systemPrompt },
            { text: `User message: "${message}"` },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            assistantReply: {
              type: Type.STRING,
              description: 'A helpful, clear conversational response explaining what was assigned or answered.',
            },
            newPeopleToAdd: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'List of newly discovered person names mentioned by the user who are not yet in the people list.',
            },
            itemAssignments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  itemId: { type: Type.STRING, description: 'The exact item ID from the receipt list' },
                  itemName: { type: Type.STRING, description: 'The item name for reference' },
                  action: {
                    type: Type.STRING,
                    description: '"assign" (replaces or sets assigned people), "add_person" (adds to existing assigned people), "unassign" (removes people), "split_everyone" (assigns to all known people)',
                  },
                  personNames: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Person names to assign or remove for this item',
                  },
                },
                required: ['itemId', 'action', 'personNames'],
              },
              description: 'Assignment actions to execute on receipt items.',
            },
            updatedTip: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, description: '"percentage" or "fixed"' },
                value: { type: Type.NUMBER, description: 'Tip percentage (e.g. 18) or dollar amount (e.g. 20)' },
              },
            },
            updatedTax: { type: Type.NUMBER, description: 'Updated tax amount if user changed it' },
            updatedDiscount: { type: Type.NUMBER, description: 'Updated discount amount if user specified' },
            payerName: { type: Type.STRING, description: 'Name of the person who paid the total upfront bill' },
            newItemsToAdd: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  quantity: { type: Type.NUMBER },
                  category: { type: Type.STRING },
                  assignedToNames: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['name', 'price'],
              },
            },
            suggestedFollowUps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 smart follow-up suggestions for the chat',
            },
          },
          required: ['assistantReply'],
        },
      },
    });

    const parsedText = response.text?.trim();
    if (!parsedText) {
      throw new Error('Gemini returned empty chat response');
    }

    const aiResult = JSON.parse(parsedText);
    res.json(aiResult);
  } catch (error: any) {
    console.error('Error in chat split:', error);
    res.status(500).json({ error: error.message || 'Failed to process chat command' });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BillSplit AI server running on http://localhost:${PORT}`);
  });
}

startServer();
