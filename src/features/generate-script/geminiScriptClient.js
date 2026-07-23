import { GoogleGenAI, Type } from '@google/genai';
import masterPrompt from './Headscript_1/script_1.txt?raw';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GOOGLE_SCRIPT_API_KEY });

// export const GEMINI_SCRIPT_MODEL = 'gemini-2.5-flash';
export const GEMINI_SCRIPT_MODEL = 'gemini-2.5-flash-lite';

export async function generateScriptWithGemini(topic) {
  const response = await ai.models.generateContent({
    model: GEMINI_SCRIPT_MODEL,
    contents: [{ parts: [{ text: JSON.stringify(topic) }] }],
    config: {
      systemInstruction: masterPrompt,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          planet: { type: Type.STRING },
          rashi: { type: Type.STRING },
          house: { type: Type.STRING },
          title: { type: Type.STRING },
          youtube_description: { type: Type.STRING },
          thumbnail_text: { type: Type.STRING },
          image_keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          hook: { type: Type.STRING },
          intro: { type: Type.STRING },
          script: { type: Type.STRING },
          ending: { type: Type.STRING },
          comment_cta: { type: Type.STRING },
        },
        required: [
          'planet',
          'rashi',
          'house',
          'title',
          'youtube_description',
          'thumbnail_text',
          'image_keywords',
          'hook',
          'intro',
          'script',
          'ending',
          'comment_cta',
        ],
      },
    },
  });

  return JSON.parse(response.text);
}
