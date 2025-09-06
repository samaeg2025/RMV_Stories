import React from 'react';
import { useData } from '../../contexts/DataContext';
import * as T from '../../types';
import * as Common from '../../components/common';
import { FONT_OPTIONS } from '../../constants';

const SettingsPage: React.FC = () => {
    const { settings, updateSettings, exportAllData } = useData();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        updateSettings({ ...settings, [name]: value });
    };

    return (
        <div className="max-w-4xl mx-auto p-8">
            <h1 className="text-3xl font-bold mb-6">Settings</h1>
            <div className="space-y-8">
                <Common.Card>
                    <div className="p-6">
                        <h2 className="text-xl font-bold mb-4">Appearance</h2>
                        <div className="space-y-4">
                            <Common.Select label="Theme" name="theme" value={settings.theme} onChange={handleChange}>
                                <option value="light">Light</option>
                                <option value="dark">Dark</option>
                            </Common.Select>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Common.Input label="Title Font Size" name="titleFontSize" value={settings.titleFontSize} onChange={handleChange} />
                                <Common.Input label="Body Font Size" name="bodyFontSize" value={settings.bodyFontSize} onChange={handleChange} />
                            </div>

                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Common.Select label="English Font" name="englishFont" value={settings.englishFont} onChange={handleChange}>
                                    {FONT_OPTIONS.english.map(font => <option key={font.value} value={font.value}>{font.label}</option>)}
                                </Common.Select>
                                <Common.Select label="Arabic Font" name="arabicFont" value={settings.arabicFont} onChange={handleChange}>
                                    {FONT_OPTIONS.arabic.map(font => <option key={font.value} value={font.value}>{font.label}</option>)}
                                </Common.Select>
                            </div>
                        </div>
                    </div>
                </Common.Card>

                <Common.Card>
                    <div className="p-6">
                        <h2 className="text-xl font-bold mb-4">AI Settings</h2>
                        <Common.Textarea 
                            label="General AI Instruction"
                            name="generalAIInstruction"
                            value={settings.generalAIInstruction}
                            onChange={handleChange}
                            rows={5}
                            placeholder="Set a general personality or instruction for the AI story generator."
                        />
                    </div>
                </Common.Card>
                
                <Common.Card>
                    <div className="p-6">
                        <h2 className="text-xl font-bold mb-4">Data Management</h2>
                        <div className="flex items-center gap-4">
                            <Common.Button onClick={exportAllData}>Export All Data</Common.Button>
                            <p className="text-sm text-gray-500">Download a JSON backup of all your stories, characters, and settings.</p>
                        </div>
                         <div className="mt-4">
                            <Common.Input label="Import Data" type="file" accept=".json" disabled />
                            <p className="text-xs text-gray-500 mt-1">Import functionality is coming soon.</p>
                        </div>
                    </div>
                </Common.Card>
            </div>
        </div>
    );
};

export default SettingsPage;