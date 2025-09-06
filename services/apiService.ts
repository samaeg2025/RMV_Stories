import * as T from '../types';

const API_BASE_URL = 'http://127.0.0.1:5000/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  // Handle cases where the response body might be empty (e.g., for DELETE)
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.indexOf("application/json") !== -1) {
      return response.json();
  }
  return {} as T;
}

export const apiService = {
  // Characters
  listCharacters: () => request<T.Character[]>('/characters'),
  getCharacter: (id: string) => request<T.Character>(`/characters/${id}`),
  createCharacter: (character: Partial<T.Character>) => request<T.Character>('/characters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(character),
  }),
  updateCharacter: (id: string, character: T.Character) => request<T.Character>(`/characters/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(character),
  }),
  deleteCharacter: (id: string) => request<void>(`/characters/${id}`, {
    method: 'DELETE',
  }),

  // Matches
  listMatches: () => request<T.Match[]>('/matches'),
  getMatch: (id: string) => request<T.Match>(`/matches/${id}`),
  createMatch: (match: Partial<T.Match>) => request<T.Match>('/matches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(match),
  }),
  updateMatch: (id: string, match: T.Match) => request<T.Match>(`/matches/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(match),
  }),
  deleteMatch: (id: string) => request<void>(`/matches/${id}`, {
    method: 'DELETE',
  }),

  // Stories
  listStories: () => request<any[]>('/stories'),
  getStory: (id: string) => request<any>(`/stories/${id}`),
  createStory: (story: any) => request<any>('/stories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(story),
  }),
  updateStory: (id: string, story: any) => request<any>(`/stories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(story),
  }),
  deleteStory: (id: string) => request<void>(`/stories/${id}`, {
    method: 'DELETE',
  }),

  // Settings
  getSettings: () => request<any>('/settings'),
  updateSettings: (settings: any) => request<any>('/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  }),

  // AI
  generateMatchStory: (matchName: string, wrestlers: T.Character[], matchLog: string) => request<{ text: string }>('/ai/generate-match-story', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      baseInstruction: 'You are a wrestling commentator. Write a dramatic, play-by-play story for a wrestling match.',
      matchName,
      wrestlers,
      matchLog,
    }),
  }),
};
