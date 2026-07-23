import OpenAI from 'openai';
import masterPrompt from './Headscript_1/script_1.txt?raw';

const client = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
});

// export const OPENAI_SCRIPT_MODEL = 'gpt-5.4-nano';
export const OPENAI_SCRIPT_MODEL = 'gpt-5.6-terra';
// export const OPENAI_SCRIPT_MODEL = 'gpt-5.6-sol';
// export const OPENAI_SCRIPT_MODEL = 'gpt-5.5';

export async function generateScriptWithOpenAI(topic) {
  const response = await client.responses.create({
    model: OPENAI_SCRIPT_MODEL,
    input: [
      { role: 'system', content: masterPrompt },
      { role: 'user', content: JSON.stringify(topic) },
    ],
    text: {
      format: { type: 'json_object' },
      verbosity: 'medium',
    },
    reasoning: {
      effort: 'medium',
    },
  });

  return JSON.parse(response.output_text);
}
