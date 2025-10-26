import OpenAI from 'openai';
import type { Message } from '@/store/useStore';

let openaiClient: OpenAI | null = null;

export function initializeOpenAI(apiKey: string) {
  openaiClient = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true, // Note: In production, use a backend proxy
  });
}

export async function sendChatMessage(
  userMessage: string,
  conversationHistory: Message[],
  context?: string
): Promise<string> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. Please add your API key in settings.');
  }

  // Build messages array
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `You are an AI writing assistant. You help users improve their writing, research topics, and provide insights. ${
        context ? `\n\nCurrent document context:\n${context}` : ''
      }`,
    },
    ...conversationHistory.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    })),
    {
      role: 'user',
      content: userMessage,
    },
  ];

  const response = await openaiClient.chat.completions.create({
    model: 'gpt-4',
    messages,
    temperature: 0.7,
    max_tokens: 1000,
  });

  return response.choices[0]?.message?.content || 'No response generated.';
}

export async function suggestEdit(
  userRequest: string,
  documentContent: string
): Promise<string> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. Please add your API key in settings.');
  }

  const response = await openaiClient.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: `You are an AI writing assistant. The user will make requests about their writing. Respond by providing ONLY the complete updated/improved text based on their request. 
        
Examples:
- If they ask "improve this" → provide the improved full text
- If they ask "continue writing" → provide the continuation of the text
- If they ask "make it shorter" → provide the shorter version
- If they ask a question or request a change → provide the updated text

IMPORTANT: Return ONLY the complete text output, no explanations, no markdown, no comments. Just the pure text content.`,
      },
      {
        role: 'user',
        content: `Current document:\n\n${documentContent}\n\nUser's request: ${userRequest}\n\nProvide the complete updated text (no explanations or markdown):`,
      },
    ],
    temperature: 0.7,
    max_tokens: 2000,
  });

  return response.choices[0]?.message?.content || documentContent;
}

export async function generateText(prompt: string, context?: string): Promise<string> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. Please add your API key in settings.');
  }

  const response = await openaiClient.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are a creative writing assistant. Help users continue their writing in their style.',
      },
      {
        role: 'user',
        content: context
          ? `Here's the context:\n${context}\n\nInstruction: ${prompt}`
          : prompt,
      },
    ],
    temperature: 0.8,
    max_tokens: 500,
  });

  return response.choices[0]?.message?.content || '';
}

export async function suggestEdits(
  selectedText: string,
  instruction: string
): Promise<string> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. Please add your API key in settings.');
  }

  const response = await openaiClient.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are an editor. Improve the provided text according to the instruction. Return only the improved text without explanations.',
      },
      {
        role: 'user',
        content: `Original text: "${selectedText}"\n\nInstruction: ${instruction}\n\nProvide the improved version:`,
      },
    ],
    temperature: 0.7,
    max_tokens: 500,
  });

  return response.choices[0]?.message?.content || selectedText;
}

export async function continueWriting(context: string): Promise<string> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. Please add your API key in settings.');
  }

  const response = await openaiClient.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are a creative writing assistant. Continue the text naturally, matching the style and tone.',
      },
      {
        role: 'user',
        content: `Continue this text naturally:\n\n${context}`,
      },
    ],
    temperature: 0.8,
    max_tokens: 300,
  });

  return response.choices[0]?.message?.content || '';
}
