import { GoogleGenAI, Type, Schema } from "@google/genai";
import { BattleSetup, DailyRecord } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Schema for a daily update properties
const dailyUpdateProperties = {
  adoptionChangeA: {
    type: Type.NUMBER,
    description: "Percentage point change for Idea A (can be negative). Typically between -1.5 and 4.0.",
  },
  adoptionChangeB: {
    type: Type.NUMBER,
    description: "Percentage point change for Idea B (can be negative). Typically between -1.5 and 4.0.",
  },
  headline: {
    type: Type.STRING,
    description: "A short, punchy news headline about the day's events.",
  },
  dramaSnippet: {
    type: Type.STRING,
    description: "A 1-2 sentence description of a specific event, viral tweet, or scandal causing the change.",
  },
  eventImpact: {
    type: Type.STRING,
    enum: ['NONE', 'A_BOOST', 'B_BOOST', 'A_CRASH', 'B_CRASH'],
    description: "The type of major event occurring, if any.",
  },
};

const dailyUpdateSchema: Schema = {
  type: Type.OBJECT,
  properties: dailyUpdateProperties,
  required: ["adoptionChangeA", "adoptionChangeB", "headline", "dramaSnippet", "eventImpact"],
};

const batchUpdateSchema: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: dailyUpdateProperties,
    required: ["adoptionChangeA", "adoptionChangeB", "headline", "dramaSnippet", "eventImpact"],
  }
};

/**
 * Helper to strip markdown code blocks if present
 */
const cleanJsonString = (text: string): string => {
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
};

export const simulateDay = async (
  setup: BattleSetup,
  currentDay: number,
  adoptionA: number,
  adoptionB: number,
  lastRecord?: DailyRecord
): Promise<{
  adoptionChangeA: number;
  adoptionChangeB: number;
  headline: string;
  dramaSnippet: string;
  eventImpact: string;
}> => {
  const model = "gemini-2.5-flash";

  const prompt = `
    Context: We are simulating a "Diffusion Battle" where two ideas compete for adoption in the "${setup.community}" community.
    The goal is to cross the 16% adoption threshold (The Chasm).
    
    Idea A: ${setup.ideaA} (Current Adoption: ${adoptionA.toFixed(1)}%)
    Idea B: ${setup.ideaB} (Current Adoption: ${adoptionB.toFixed(1)}%)
    Current Day: ${currentDay} of 30.

    Previous Day Headline (if any): ${lastRecord?.headline || "The battle begins."}

    Generate the results for Day ${currentDay}. 
    - This is a volatile race. Adoption can spike or drop based on viral events, influencers, or scandals.
    - As they get closer to 16%, the tension rises.
    - If one is very low, they might pull a desperate stunt.
    - Values should be realistic for a single day change (usually -1% to +4%, rarely higher unless viral).
    
    Return JSON matching the schema.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: dailyUpdateSchema,
        temperature: 0.8, // High creativity for drama
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(cleanJsonString(text));
  } catch (error) {
    console.error("Error simulating day:", error);
    // Fallback to random data if API fails to prevent app crash
    return {
      adoptionChangeA: Math.random() * 2,
      adoptionChangeB: Math.random() * 2,
      headline: "Market volatility continues amid API silence.",
      dramaSnippet: "Analysts are unsure what is happening today.",
      eventImpact: "NONE"
    };
  }
};

export const simulateRemainingDays = async (
  setup: BattleSetup,
  startDay: number,
  adoptionA: number,
  adoptionB: number,
  maxDays: number = 30
): Promise<Array<{
  adoptionChangeA: number;
  adoptionChangeB: number;
  headline: string;
  dramaSnippet: string;
  eventImpact: string;
}>> => {
  const model = "gemini-2.5-flash";
  const target = 16.0;

  const prompt = `
    Context: Diffusion Battle in "${setup.community}".
    Idea A: ${setup.ideaA} (${adoptionA.toFixed(1)}%)
    Idea B: ${setup.ideaB} (${adoptionB.toFixed(1)}%)
    Current Day: ${startDay}. Max Day: ${maxDays}.
    Target: ${target}%.

    Generate a JSON ARRAY of daily updates starting from Day ${startDay} to simulate the rest of the battle.
    
    CRITICAL RULES:
    1. Stop generating days IMMEDIATELY if either Idea A or Idea B crosses ${target}% adoption (accumulated).
    2. If no one wins, stop at Day ${maxDays}.
    3. Narrative Arc: Create a "Climax". Don't just drift. Make one side surge, or have a massive fail that lets the other catch up.
    4. Ensure at least one side eventually wins unless it's a total stalemate.
    5. Return ONLY the JSON array.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: batchUpdateSchema,
        temperature: 0.8,
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = JSON.parse(cleanJsonString(text));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error simulating batch:", error);
    return [];
  }
};

export const generateCommentary = async (setup: BattleSetup, winner: 'A' | 'B', days: number): Promise<string> => {
  const prompt = `
    The battle is over!
    Winner: ${winner === 'A' ? setup.ideaA : setup.ideaB}
    Community: ${setup.community}
    Duration: ${days} days.
    
    Write a short, exciting concluding paragraph summarizing why the winner succeeded in crossing the chasm first.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    return response.text || "The battle has concluded.";
  } catch (e) {
    return "The dust settles, and a winner is crowned.";
  }
};

export const generateAnalystInsight = async (
  setup: BattleSetup,
  currentDay: number,
  adoptionA: number,
  adoptionB: number,
  recentHeadline: string
): Promise<string> => {
  const prompt = `
    Context: Diffusion Battle simulation in "${setup.community}" between "${setup.ideaA}" (${adoptionA.toFixed(1)}%) and "${setup.ideaB}" (${adoptionB.toFixed(1)}%).
    Current Day: ${currentDay}.
    Latest News Headline: "${recentHeadline}".

    You are a savvy tech market analyst (like a mix of a VC and a tech journalist).
    Provide a ONE-SENTENCE, sharp, insight or prediction about the current momentum.
    - If it's close, mention the tension.
    - If one is pulling ahead, explain why briefly.
    - Be opinionated.
    
    Keep it under 20 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.7,
        maxOutputTokens: 50,
      }
    });
    return response.text || "Market volatility makes prediction difficult.";
  } catch (error) {
    return "Analysts are currently offline calculating projections.";
  }
};
