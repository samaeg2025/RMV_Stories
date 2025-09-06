import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import * as T from '../../types';
import * as Common from '../../components/common';

const MatchFormPage = () => {
    const navigate = useNavigate();
    const { addMatch, sortedCharacters } = useData();
    const [name, setName] = useState('');
    const [type, setType] = useState<T.Match['type']>('Single');
    const [mode, setMode] = useState<T.Match['mode']>('Manual');
    const [wrestlerIds, setWrestlerIds] = useState<string[]>([]);
    const [speed, setSpeed] = useState<T.Match['speed']>('Normal');

    const handleWrestlerSelect = (id: string) => {
        const maxWrestlers = type === 'Single' ? 2 : 4;
        setWrestlerIds(prev => {
            if (prev.includes(id)) {
                return prev.filter(wid => wid !== id);
            }
            if (prev.length < maxWrestlers) {
                return [...prev, id];
            }
            return prev;
        });
    };

    const handleRandomSelect = () => {
        const maxWrestlers = type === 'Single' ? 2 : 4;
        const shuffled = [...sortedCharacters].sort(() => 0.5 - Math.random());
        setWrestlerIds(shuffled.slice(0, maxWrestlers).map(c => c.id));
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit) return;
        
        const matchData = {
            name,
            type,
            mode,
            wrestlerIds,
            speed,
        };
        addMatch(matchData).then(newMatch => {
            navigate(`/wrestling/match/${newMatch.id}`);
        });
    };

    const maxWrestlers = type === 'Single' ? 2 : 4;
    const canSubmit = name.trim() !== '' && wrestlerIds.length === maxWrestlers;

    return (
        <div className="max-w-4xl mx-auto p-8">
            <h1 className="text-3xl font-bold mb-6">Create New Match</h1>
            <form onSubmit={handleSubmit} className="space-y-6">
                <Common.Input label="Match Name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Clash of Titans" required />
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Common.Select label="Type" value={type} onChange={e => { setType(e.target.value as T.Match['type']); setWrestlerIds([]); }}>
                        <option>Single</option>
                        <option>Tag Team</option>
                    </Common.Select>
                     <Common.Select label="Mode" value={mode} onChange={e => setMode(e.target.value as T.Match['mode'])}>
                        <option>Manual</option>
                        <option>AI</option>
                    </Common.Select>
                    <Common.Select label="Speed" value={speed} onChange={e => setSpeed(e.target.value as T.Match['speed'])}>
                        <option>Slow</option>
                        <option>Normal</option>
                        <option>Fast</option>
                    </Common.Select>
                </div>

                <div>
                    <div className="flex justify-between items-center mb-1">
                         <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Select Wrestlers ({wrestlerIds.length} / {maxWrestlers})
                        </label>
                        <Common.Button type="button" variant="ghost" onClick={handleRandomSelect}>Select Random</Common.Button>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
                        {sortedCharacters.map(char => (
                            <div 
                                key={char.id}
                                onClick={() => handleWrestlerSelect(char.id)}
                                className={`p-2 rounded-lg text-center cursor-pointer border-2 ${wrestlerIds.includes(char.id) ? 'border-indigo-500 bg-indigo-100 dark:bg-indigo-900' : 'border-transparent hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                            >
                                <img src={char.defaultImage} alt={char.nameEn} className="w-16 h-16 rounded-full mx-auto object-cover mb-2" />
                                <span className="text-sm font-semibold">{char.nameEn}</span>
                            </div>
                        ))}
                    </div>
                </div>
                
                <div className="flex justify-end gap-4">
                    <Common.Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Common.Button>
                    <Common.Button type="submit" variant="primary" disabled={!canSubmit}>
                        {canSubmit ? "Create Match" : `Select ${maxWrestlers - wrestlerIds.length} more wrestler(s)`}
                    </Common.Button>
                </div>
            </form>
        </div>
    );
};

export default MatchFormPage;