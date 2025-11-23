import { GoogleGenAI, Type } from "@google/genai";
import { PortfolioPosition, AIAnalysisResult } from "../types";

// Initialize Gemini Client
// We assume process.env.API_KEY is available.
// In a real generic app, we'd handle missing keys more gracefully in UI.
const apiKey = process.env.API_KEY || ''; 
const ai = new GoogleGenAI({ apiKey });

export const analyzePortfolio = async (positions: PortfolioPosition[]): Promise<AIAnalysisResult> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure your environment.");
  }

  // Sanitize data for the model (remove internal IDs, keep relevant financial data)
  const portfolioSummary = positions.map(p => ({
    asset: p.assetId,
    value: Math.round(p.currentValue),
    allocation: Math.round(p.allocationPercent * 100) / 100 + '%',
    pnl: Math.round(p.unrealizedPnLPercent) + '%'
  }));

  const prompt = `
    You are a senior cryptocurrency portfolio manager. Analyze the following portfolio distribution JSON.
    Provide a risk assessment (1-10), a brief executive summary, 3 potential opportunities for rebalancing or diversification, and 3 major risks based on current market narratives (assume current market context).
    
    Portfolio:
    ${JSON.stringify(portfolioSummary)}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskScore: { type: Type.NUMBER, description: "Risk score from 1 (Safe) to 10 (Degen)" },
            summary: { type: Type.STRING, description: "Executive summary of the portfolio health" },
            opportunities: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of 3 strategic opportunities"
            },
            risks: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of 3 identified risks"
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as AIAnalysisResult;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    // Fallback mock response for demo stability if API fails
    return {
      riskScore: 5,
      summary: "AI Service currently unavailable. Please check your API Key connection.",
      opportunities: ["Diversify into stablecoins", "Look for Layer 2 opportunities", "Consider staking ETH"],
      risks: ["High volatility exposure", "Concentration risk", "Regulatory uncertainty"]
    };
  }
};