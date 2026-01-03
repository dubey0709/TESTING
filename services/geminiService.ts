
import { GoogleGenAI, Type } from "@google/genai";
import { BatteryRecord } from "../types";

// Followed SDK guidelines to initialize with process.env.API_KEY directly
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeInventory = async (records: BatteryRecord[]): Promise<string> => {
  if (records.length === 0) return "No records available for analysis.";

  const recordSummary = records.map(r => 
    `SN: ${r.serialNumber}, Status: ${r.status}, Station: ${r.stationId}, Time: ${r.timestamp}`
  ).join("\n");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze the following daily battery inventory scan logs:
        
        ${recordSummary}
        
        Provide a concise, professional executive summary (max 3-4 sentences). 
        Identify any patterns (e.g., specific stations with high 'Faulty' rates or repetitive scans) and offer a suggested action for maintenance.
      `,
      config: {
        temperature: 0.7,
      },
    });

    return response.text || "Unable to generate analysis at this time.";
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "The AI assistant is currently offline. Please check back later.";
  }
};
