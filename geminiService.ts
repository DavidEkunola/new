
import { GoogleGenAI } from "@google/genai";
import { PredictionData } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

/**
 * Fetches football predictions from major sources with a heavy focus on Statarea.com
 * as requested for a "full list of all matches".
 */
export const fetchTodayPredictions = async (): Promise<PredictionData[]> => {
  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  
  const prompt = `
    Using Google Search, perform an exhaustive crawl of https://www.statarea.com/predictions to get a complete list of ALL football matches predicted for today (${dateStr}).
    Also supplement this data with:
    - https://www.forebet.com/en/football-predictions
    - https://www.forebet.com/en/football-tips-and-predictions-for-tomorrow
    - https://footystats.org/predictions

    GOAL: I need the most comprehensive list possible, aiming for 100-200 fixtures across all global leagues available on these pages.

    For every single match found, extract these specific tips:
    1. Win/Draw/Win (1, X, or 2)
    2. HT/FT (Half Time / Full Time, e.g., 1/1, X/1, 2/2)
    3. Correct Score (The most likely one)
    4. Total Corners (e.g., Over 8.5 or Over 9.5)
    5. GG2+ (Both Teams To Score AND Over 2.5 Goals: Yes/No)
    6. Over 4.5 Goals (Yes/No)
    7. Both Halves Over 1.5 Goals (Yes/No)
    8. Multiple Correct Scores (Top 3 most probable scores)

    MANDATORY: If a match is finished or currently live, you MUST find the actual score/result and include it in the "actual" field.

    Return the result as a strict JSON array of objects inside a markdown code block:
    [
      {
        "homeTeam": "string",
        "awayTeam": "string",
        "league": "string",
        "date": "YYYY-MM-DD",
        "time": "HH:mm",
        "winDrawWin": "string",
        "htFt": "string",
        "correctScore": "string",
        "totalCorners": "string",
        "gg2Plus": "string",
        "over45": "string",
        "bothHalvesO15": "string",
        "multipleCorrectScores": ["score1", "score2", "score3"],
        "actual": {
          "winDrawWin": "actual result if finished",
          "htFt": "actual ht/ft if finished",
          "correctScore": "actual score if finished",
          "totalCorners": "total corners",
          "gg2Plus": "Yes/No",
          "over45": "Yes/No",
          "bothHalvesO15": "Yes/No"
        }
      }
    ]

    Focus on accuracy and high-volume data extraction from Statarea.com specifically.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1, // Lower temperature for more stable JSON output
      },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    } else {
      console.warn("Could not find valid JSON in AI response.");
      return [];
    }
  } catch (error: any) {
    console.error("Error fetching predictions:", error);
    // Graceful error message for the UI
    throw new Error(error.message || "The AI engine failed to retrieve data from sports portals. This is often a transient error, please try again in a moment.");
  }
};
