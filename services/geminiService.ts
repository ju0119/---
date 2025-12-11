import { GoogleGenAI } from "@google/genai";
import { StockHolding } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Using Gemini Search Grounding to find current stock prices
export const updateStockPrices = async (holdings: StockHolding[]): Promise<Partial<StockHolding>[]> => {
  if (!process.env.API_KEY) {
    console.warn("API Key is missing for Gemini");
    return [];
  }

  const symbols = holdings.map(h => h.symbol).join(', ');
  
  // Prompt engineered to get structured data back via text parsing since responseSchema doesn't work with tools
  const prompt = `
    Find the latest real-time stock price for the following symbols: ${symbols}.
    Please provide the output strictly as a JSON array of objects.
    Each object should have:
    - "symbol": The string symbol provided
    - "price": The numeric price found (number only)
    
    Example format:
    \`\`\`json
    [
      {"symbol": "2330.TW", "price": 1050},
      {"symbol": "AAPL", "price": 235.5}
    ]
    \`\`\`
    Only return the JSON code block.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        // Intentionally not using responseSchema/MimeType as it conflicts with googleSearch tool
      }
    });

    const text = response.text || "";
    
    // Extract JSON from markdown code block
    const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/```\n([\s\S]*?)\n```/);
    let jsonStr = jsonMatch ? jsonMatch[1] : text;
    // Clean up any non-json characters if necessary
    jsonStr = jsonStr.trim();

    const updates = JSON.parse(jsonStr) as { symbol: string, price: number }[];
    
    return updates.map(u => ({
      symbol: u.symbol,
      currentPrice: u.price,
      lastUpdated: new Date().toISOString()
    }));

  } catch (error) {
    console.error("Failed to update stock prices via Gemini:", error);
    return [];
  }
};

export const getFinancialAdvice = async (summary: string): Promise<string> => {
  if (!process.env.API_KEY) return "請設定 API Key 以獲取 AI 建議。";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `身為一位專業的財務顧問，請根據以下使用者的財務摘要提供簡短、條列式的繁體中文建議 (3點以內)：\n\n${summary}`,
    });
    return response.text || "目前無法產生建議。";
  } catch (error) {
    console.error("Gemini advice error:", error);
    return "連線錯誤，無法獲取建議。";
  }
};
