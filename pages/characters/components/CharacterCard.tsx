import React from 'react';
import { useNavigate } from 'react-router-dom';
import * as T from '../../../types';
import { useData } from '../../../contexts/DataContext';
import * as Icon from '../../../components/Icons';
import * as Common from '../../../components/common';

export const CharacterCard = ({ character }: { character: T.Character }) => {
    const navigate = useNavigate();
    const { deleteCharacter } = useData();

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (window.confirm(`Are you sure you want to delete "${character.nameEn}"? This action cannot be undone.`)) {
            deleteCharacter(character.id);
        }
    };

    const handleEdit = (e: React.MouseEvent) => {
      e.stopPropagation();
      navigate(`/characters/edit/${character.id}`);
    }

    return (
        <Common.Card className="group cursor-pointer" onClick={() => navigate(`/characters/${character.id}`)}>
            <div className="relative h-64 bg-gray-300 dark:bg-gray-700">
                {character.defaultImage && <img src={character.defaultImage} alt={character.nameEn} className="w-full h-full object-cover object-top" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-4">
                     <h2 className="text-2xl font-bold text-white">{character.nameEn}</h2>
                     <p className="text-lg text-gray-200">{character.nameAr}</p>
                </div>
                <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={handleEdit} className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600"><Icon.EditIcon /></button>
                    <button onClick={handleDelete} className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600"><Icon.DeleteIcon /></button>
                </div>
            </div>
            <div className="p-4">
                 <div className="flex justify-between items-center text-sm">
                    <div className="text-red-500 font-semibold">Power: {character.power}</div>
                    <div className="text-yellow-500 font-semibold">Rank: {character.rank}</div>
                    <div className="font-semibold">{character.matchesWon}W / {character.matchesLost}L</div>
                </div>
            </div>
        </Common.Card>
    );
};
