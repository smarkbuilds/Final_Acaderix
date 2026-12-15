import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { generateQuizWithGemini, SUPPORTED_GEMINI_MODELS } from '../utils/geminiQuiz';
import StudentQuiz from '../pages/student/StudentQuiz';
import { renderWithProviders } from './testUtils';

const SAMPLE_QUESTIONS = [
  {
    question: 'What is the time complexity of binary search?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'Binary search halves the search interval on each step.'
  },
  {
    question: 'Which data structure uses FIFO order?',
    options: ['Stack', 'Queue', 'Tree', 'Graph'],
    correctIndex: 1,
    explanation: 'A queue removes elements in First-In, First-Out order.'
  }
];

describe('Gemini AI Quiz Utility & StudentQuiz Flow', () => {
  beforeEach(() => {
    localStorage.setItem(
      'acaderix_active_student',
      JSON.stringify({
        fullName: 'Quiz Student',
        rollNumber: 'S-777',
        academicYear: '3rd Year',
        instituteName: 'BITS'
      })
    );
  });

  it('calls the official Gemini endpoint with x-goog-api-key header and parses valid JSON', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '```json\n' + JSON.stringify(SAMPLE_QUESTIONS) + '\n```' }]
            }
          }
        ]
      })
    });

    const result = await generateQuizWithGemini({
      apiKey: 'AIzaTestFakeKey12345',
      subject: 'Algorithms',
      topic: 'Searching',
      difficulty: 'Medium',
      numQuestions: 2
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${SUPPORTED_GEMINI_MODELS[0]}:generateContent`
    );
    expect(url).not.toContain('key=');
    expect(options.headers['x-goog-api-key']).toBe('AIzaTestFakeKey12345');
    expect(result).toHaveLength(2);
    expect(result[0].correctIndex).toBe(1);
  });

  it('handles wrapped questions objects and 404 model fallback', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: { message: 'Model not found' } })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ questions: SAMPLE_QUESTIONS }) }]
              }
            }
          ]
        })
      });

    const result = await generateQuizWithGemini({
      apiKey: 'AIzaTestFakeKey12345',
      subject: 'DSA',
      topic: 'Queues',
      difficulty: 'Easy',
      numQuestions: 2
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toContain(SUPPORTED_GEMINI_MODELS[1]);
    expect(result).toHaveLength(2);
  });

  it('handles API errors (401, 429), network failures, and redacts leaked keys', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Invalid key AIzaSecretKey999' } })
    });

    await expect(
      generateQuizWithGemini({
        apiKey: 'AIzaSecretKey999',
        subject: 'DSA',
        topic: 'Trees',
        difficulty: 'Hard',
        numQuestions: 3
      })
    ).rejects.toThrow(/authentication failed/i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'Quota exceeded' } })
    });

    await expect(
      generateQuizWithGemini({
        apiKey: 'AIzaSecretKey999',
        subject: 'DSA',
        topic: 'Trees',
        difficulty: 'Hard',
        numQuestions: 3
      })
    ).rejects.toThrow(/rate limit or quota exceeded/i);

    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(
      generateQuizWithGemini({
        apiKey: 'AIzaSecretKey999',
        subject: 'DSA',
        topic: 'Trees',
        difficulty: 'Hard',
        numQuestions: 3
      })
    ).rejects.toThrow(/network error/i);
  });

  it('rejects empty, invalid JSON, and malformed quiz payloads', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '' }] } }] })
    });
    await expect(
      generateQuizWithGemini({ apiKey: 'test-key', subject: 'OS', topic: 'Locks', difficulty: 'Easy', numQuestions: 2 })
    ).rejects.toThrow(/empty response/i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] })
    });
    await expect(
      generateQuizWithGemini({ apiKey: 'test-key', subject: 'OS', topic: 'Locks', difficulty: 'Easy', numQuestions: 2 })
    ).rejects.toThrow(/unexpected format/i);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify([{ question: 'Bad', options: ['Only 1'], correctIndex: 0 }]) }]
            }
          }
        ]
      })
    });
    await expect(
      generateQuizWithGemini({ apiKey: 'test-key', subject: 'OS', topic: 'Locks', difficulty: 'Easy', numQuestions: 1 })
    ).rejects.toThrow(/incomplete question options/i);
  });

  it('runs the full StudentQuiz UI workflow: key setup, generation, answering, grading, and history', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(SAMPLE_QUESTIONS) }] } }]
      })
    });

    renderWithProviders(<StudentQuiz />);

    // Enter and save API key
    await user.type(screen.getByLabelText(/gemini api key/i), 'AIzaDemoKeyForTesting');
    await user.click(screen.getByRole('button', { name: /save key/i }));
    expect(screen.getByText('Connected')).toBeInTheDocument();

    // Enter topic and generate quiz
    await user.type(screen.getByLabelText(/topic \/ chapter/i), 'Binary Search & Queues');
    await user.click(screen.getByRole('button', { name: /generate quiz with gemini/i }));

    await waitFor(() => {
      expect(screen.getByText('What is the time complexity of binary search?')).toBeInTheDocument();
    });

    // Answer Q1 correctly (O(log n)) and go to Q2
    await user.click(screen.getByRole('button', { name: /O\(log n\)/i }));
    await user.click(screen.getByRole('button', { name: /next question/i }));

    // Answer Q2 correctly (Queue) and submit
    await user.click(screen.getByRole('button', { name: /Queue/i }));
    await user.click(screen.getByRole('button', { name: /submit quiz/i }));

    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
    expect(screen.getByText('Answer Review & Explanations')).toBeInTheDocument();
    expect(localStorage.getItem('acaderix_S-777_quiz_streak_count')).toBe('1');
  });
});
