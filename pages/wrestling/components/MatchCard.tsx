import React from 'react';
import { useNavigate } from 'react-router-dom';
import * as T from '../../../types';
import { useData } from '../../../contexts/DataContext';
import * as Common from '../../../components/common';
import * as Icon from '../../../components/Icons';

export const MatchCard = ({ match }: { match: T.Match }) => {
    const navigate = useNavigate();
    const { characters, deleteMatch } = useData();
    const wrestlers = characters.filter(c => match.wrestlerIds.includes(c.id));
    const winner = characters.find(c => c.id === match.winnerId);

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (window.confirm(`Are you sure you want to delete match "${match.name}"?`)) {
            deleteMatch(match.id);
        }
    };

    return (
        <Common.Card className="group cursor-pointer flex flex-col" onClick={() => navigate(`/wrestling/match/${match.id}`)}>
            <div className="relative h-40 bg-gray-900 flex items-center justify-around overflow-hidden p-2">
                {wrestlers.map((w) => (
                    <div key={w.id} className="w-1/2 h-full flex flex-col items-center justify-end text-center relative">
                        {w.defaultImage && <img src={w.defaultImage} alt={w.nameEn} className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-50 transition-opacity" />}
                        <h4 className="font-bold text-white z-10 text-lg drop-shadow-lg">{w.nameEn}</h4>
                    </div>
                ))}
                <span className="absolute text-white text-5xl font-black z-10 drop-shadow-lg" style={{textShadow: '2px 2px 8px #000'}}>VS</span>
                 <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                    <button onClick={handleDelete} title="Delete Match" className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600"><Icon.DeleteIcon /></button>
                </div>
            </div>
             <div className="p-4 flex-grow flex flex-col">
                <h3 className="font-bold text-lg truncate flex-grow">{match.name}</h3>
                {winner ? 
                    <p className="text-sm text-green-500 font-semibold">Winner: {winner.nameEn}</p>
                    : <p className="text-sm text-yellow-500 font-semibold">No winner decided.</p>
                }
                <p className="text-xs text-gray-400 mt-1">{match.type} Match</p>
            </div>
        </Common.Card>
    );
};
