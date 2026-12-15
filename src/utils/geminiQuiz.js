/**
 * Google Gemini Quiz Generator Helper
 * Calls the official Gemini REST API (or an optional configured backend proxy)
 * and validates the structured MCQ response.
 */

const API_KEY_STORAGE = 'acaderix_gemini_api_key';

// Verified against Google Gemini API documentation (gemini-2.0-flash shut down Jun 2026;
// gemini-2.5-flash deprecated Dec 2026 and auto-routed to gemini-3.5-flash-lite).
export const SUPPORTED_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const REQUEST_TIMEOUT_MS = 25000;

export function getSavedGeminiKey() {
  try {
    const stored = localStorage.getItem(API_KEY_STORAGE);
    if (stored) return stored;
  } catch {
    // Ignore storage errors
  }
  return import.meta.env.VITE_GEMINI_API_KEY || '';
}

export function saveGeminiKey(apiKey) {
  try {
    localStorage.setItem(API_KEY_STORAGE, apiKey.trim());
  } catch (err) {
    console.error('Could not save Gemini API key:', err.message);
  }
}

export function clearSavedGeminiKey() {
  try {
    localStorage.removeItem(API_KEY_STORAGE);
  } catch (err) {
    console.error('Could not remove Gemini API key:', err.message);
  }
}

function extractQuestionsArray(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object') {
    if (Array.isArray(parsed.questions)) return parsed.questions;
    if (Array.isArray(parsed.quiz)) return parsed.quiz;
    if (Array.isArray(parsed.items)) return parsed.items;
  }
  return null;
}

function validateQuizQuestions(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('No quiz questions were generated. Please try a different topic.');
  }

  return items.map((q, idx) => {
    if (!q || typeof q !== 'object') {
      throw new Error('Gemini returned malformed question data. Please try again.');
    }

    const questionText = typeof q.question === 'string' ? q.question.trim() : '';
    const options = Array.isArray(q.options)
      ? q.options.map((opt) => String(opt ?? '').trim()).filter(Boolean)
      : [];
    const correctIndex = Number(q.correctIndex);

    if (!questionText || options.length !== 4 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      throw new Error('Gemini returned incomplete question options. Please regenerate the quiz.');
    }

    return {
      id: `q-${idx + 1}`,
      question: questionText,
      options,
      correctIndex,
      explanation:
        typeof q.explanation === 'string' && q.explanation.trim()
          ? q.explanation.trim()
          : 'Review this concept in your subject notes.'
    };
  });
}

function mapHttpError(status, apiMessage) {
  const safeDetail = typeof apiMessage === 'string' ? apiMessage.replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]') : '';

  if (status === 400) {
    return safeDetail && !/api key/i.test(safeDetail)
      ? `Invalid quiz request: ${safeDetail}`
      : 'Invalid Gemini API key or request format. Please check your key and try again.';
  }
  if (status === 401 || status === 403) {
    return 'Authentication failed. Please verify your Gemini API key has access enabled.';
  }
  if (status === 429) {
    return 'Gemini API rate limit or quota exceeded. Please wait a moment and try again.';
  }
  if (status >= 500) {
    return 'Gemini AI service is temporarily unavailable. Please retry in a few seconds.';
  }
  return safeDetail || `Gemini API error (HTTP ${status}).`;
}

/**
 * Generate a multiple-choice quiz via Gemini REST API (or configured proxy).
 * @param {{ apiKey: string, subject: string, topic: string, difficulty: string, numQuestions: number, signal?: AbortSignal }} params
 */
export async function generateQuizWithGemini({
  apiKey,
  subject,
  topic,
  difficulty,
  numQuestions,
  signal
}) {
  const proxyUrl = (import.meta.env.VITE_GEMINI_PROXY_URL || '').trim();
  const cleanKey = (apiKey || '').trim();

  if (!proxyUrl && !cleanKey) {
    throw new Error('Please enter your Gemini API key first.');
  }

  const promptText = `
Create a ${difficulty} level multiple-choice quiz for a college student.
Subject: ${subject || 'General Computer Science'}
Topic: ${topic || subject || 'Core Concepts'}
Number of questions: ${numQuestions}

Return ONLY a valid JSON array (no extra text) where each item has this exact structure:
[
  {
    "question": "Clear question text?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Short 1-2 sentence explanation of the correct answer."
  }
]
Make sure every question has exactly 4 distinct options and correctIndex is an integer from 0 to 3.
`.trim();

  const requestBody = {
    contents: [{ parts: [{ text: promptText }] }],
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json'
    }
  };

  // If a backend proxy URL is configured, route through it instead of sending keys from browser
  if (proxyUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, topic, difficulty, numQuestions, payload: requestBody }),
        signal: signal || controller.signal
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(mapHttpError(response.status, errorData?.error?.message));
      }
      const data = await response.json();
      if (Array.isArray(data?.questions)) {
        return validateQuizQuestions(data.questions);
      }
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return parseGeminiResponseText(rawText);
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Quiz generation timed out. Please retry.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  let lastError = null;

  for (const model of SUPPORTED_GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey
        },
        body: JSON.stringify(requestBody),
        signal: signal || controller.signal
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        lastError = new Error(mapHttpError(response.status, errorData?.error?.message));
        // Fall back to secondary model only when model endpoint is unavailable
        if (
          response.status === 404 &&
          model !== SUPPORTED_GEMINI_MODELS[SUPPORTED_GEMINI_MODELS.length - 1]
        ) {
          continue;
        }
        throw lastError;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return parseGeminiResponseText(rawText);
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error('Quiz generation timed out. Please check your connection and retry.');
      }
      if (err instanceof TypeError) {
        throw new Error('Network error while contacting Gemini API. Check your internet connection.');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError || new Error('Failed to connect to Gemini API.');
}

function parseGeminiResponseText(rawText) {
  if (!rawText || !rawText.trim()) {
    throw new Error('Gemini returned an empty response. Please try generating again.');
  }

  const cleanedJson = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleanedJson);
  } catch {
    throw new Error('Gemini returned an unexpected format. Please try generating again.');
  }

  const questionsArray = extractQuestionsArray(parsed);
  return validateQuizQuestions(questionsArray);
}
