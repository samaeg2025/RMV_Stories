import { Character, Story } from '../types';
import api from './apiService';

export const generateStoryContent = async (
  baseInstruction: string,
  story: Partial<Story>,
  characters: Character[]
): Promise<string> => {
  try {
    const response = await api.post<{ text: string }>('ai/generate-story', {
        baseInstruction,
        story,
        characters
    });
    return response.text;
  } catch (error) {
    console.error("Error generating story content:", error);
    return `Error from AI: ${error instanceof Error ? error.message : 'An unknown error occurred'}`;
  }
};


export const generateMatchStory = async (
    baseInstruction: string,
    matchName: string,
    wrestlers: Character[],
    matchLog: string
): Promise<string> => {
   try {
    const response = await api.post<{ text: string }>('ai/generate-match-story', {
        baseInstruction,
        matchName,
        wrestlers,
        matchLog
    });
    return response.text;
  } catch (error) {
    console.error("Error generating match story:", error);
    return `Error from AI: ${error instanceof Error ? error.message : 'An unknown error occurred'}`;
  }
}
