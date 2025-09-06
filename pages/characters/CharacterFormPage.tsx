import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import * as T from '../../types';
import * as Common from '../../components/common';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const CharacterFormPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { getCharacter, addCharacter, updateCharacter } = useData();
    const [isEditing, setIsEditing] = useState(false);
    const [charToEdit, setCharToEdit] = useState<T.Character | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            setIsEditing(true);
            getCharacter(id).then(c => {
                setCharToEdit(c || null);
                setLoading(false);
            });
        } else {
            setLoading(false);
        }
    }, [id, getCharacter]);

    const [formState, setFormState] = useState({
        nameEn: '',
        nameAr: '',
        description: '',
        defaultImage: '',
        additionalImages: [],
        partner: '',
        enemy: '',
        rank: 0,
        power: 50,
    });

    useEffect(() => {
        if (charToEdit) {
            setFormState({
                nameEn: charToEdit.nameEn || '',
                nameAr: (charToEdit as any).nameAr || '',
                description: (charToEdit as any).description || '',
                defaultImage: charToEdit.defaultImage || '',
                additionalImages: (charToEdit as any).additionalImages || [],
                partner: (charToEdit as any).partner || '',
                enemy: (charToEdit as any).enemy || '',
                rank: (charToEdit as any).rank || 0,
                power: charToEdit.power || 50,
            });
        }
    }, [charToEdit]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormState(prev => ({ ...prev, [name]: value }));
    };
    
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'default' | 'additional') => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const base64Promises = files.map(fileToBase64);
            const base64Images = await Promise.all(base64Promises);
            if (type === 'default' && base64Images.length > 0) {
                setFormState(prev => ({...prev, defaultImage: base64Images[0]}));
            } else {
                setFormState(prev => ({...prev, additionalImages: [...prev.additionalImages, ...base64Images]}));
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (isEditing && charToEdit) {
            const charData: T.Character = {
                id: id,
                ...formState,
                rank: Number(formState.rank),
                power: Number(formState.power),
                createdAt: charToEdit.createdAt,
                titles: charToEdit.titles,
                matchesWon: charToEdit.matchesWon,
                matchesLost: charToEdit.matchesLost,
            };
            updateCharacter(charData).then(() => {
                navigate(`/characters/${charData.id}`);
            });
        } else {
            const charData = {
                ...formState,
                rank: Number(formState.rank),
                power: Number(formState.power),
            };
            addCharacter(charData).then(newChar => {
                navigate(`/characters/${newChar.id}`);
            });
        }
    };

    if (loading) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    return (
        <div className="max-w-4xl mx-auto p-8">
            <h1 className="text-3xl font-bold mb-6">{isEditing ? "Edit Character" : "Add New Character"}</h1>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Common.Input label="English Name" name="nameEn" value={formState.nameEn} onChange={handleChange} required />
                    <Common.Input label="Arabic Name" name="nameAr" value={formState.nameAr} onChange={handleChange} dir="rtl" required />
                </div>
                <Common.Textarea label="Description / Bio" name="description" value={formState.description} onChange={handleChange} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <Common.Input type="file" label="Default Character Image" accept="image/*" onChange={e => handleImageUpload(e, 'default')} />
                        {formState.defaultImage && <img src={formState.defaultImage} alt="Default" className="mt-2 h-24 w-auto rounded"/>}
                    </div>
                     <div>
                        <Common.Input type="file" label="Additional Images" multiple accept="image/*" onChange={e => handleImageUpload(e, 'additional')} />
                         <div className="flex gap-2 mt-2 flex-wrap">
                            {formState.additionalImages.map((img, i) => <img key={i} src={img} alt={`Additional ${i}`} className="h-24 w-auto rounded"/>)}
                         </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Common.Input label="Power" name="power" type="number" value={formState.power} onChange={handleChange} />
                    <Common.Input label="Rank" name="rank" type="number" value={formState.rank} onChange={handleChange} />
                </div>
                
                <div className="flex justify-end gap-4">
                    <Common.Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Common.Button>
                    <Common.Button type="submit" variant="primary">{isEditing ? 'Save Changes' : 'Create Character'}</Common.Button>
                </div>
            </form>
        </div>
    )
};

export default CharacterFormPage;