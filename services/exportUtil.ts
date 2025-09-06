import { Settings, Story, Character, Match, Tournament } from '../types';

export type AppData = {
    settings: Settings;
    stories: Story[];
    characters: Character[];
    matches: Match[];
    tournaments: Tournament[];
}

export const exportData = (data: AppData) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rmv-stories-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
};
