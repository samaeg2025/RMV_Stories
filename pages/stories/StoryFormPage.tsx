import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import * as T from '../../types';
import * as Common from '../../components/common';
import * as GeminiService from '../../services/geminiService';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const StoryFormPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { getStory, characters, addStory, updateStory, settings } = useData();
    const [isEditing, setIsEditing] = useState(false);
    const [storyToEdit, setStoryToEdit] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            setIsEditing(true);
            getStory(id).then(s => {
                setStoryToEdit(s);
                setLoading(false);
            });
        } else {
            setLoading(false);
        }
    }, [id, getStory]);

    const [title, setTitle] = useState('');
    const [language, setLanguage] = useState<T.Story['language']>('English');
    const [creationMethod, setCreationMethod] = useState<T.Story['creationMethod']>('Manual');
    const [characterIds, setCharacterIds] = useState<string[]>([]);
    const [genre, setGenre] = useState('');
    const [defaultImage, setDefaultImage] = useState('');
    const [additionalImages, setAdditionalImages] = useState<string[]>([]);
    const [content, setContent] = useState('');
    const [aiInstructions, setAiInstructions] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    useEffect(() => {
        if (storyToEdit) {
            setTitle(storyToEdit.title || '');
            setLanguage(storyToEdit.language || 'English');
            setCreationMethod(storyToEdit.creationMethod || 'Manual');
            setCharacterIds(storyToEdit.characterIds || []);
            setGenre(storyToEdit.genre || '');
            setDefaultImage(storyToEdit.defaultImage || '');
            setAdditionalImages(storyToEdit.additionalImages || []);
            setContent(storyToEdit.content || '');
            setAiInstructions(storyToEdit.aiInstructions || '');
        }
    }, [storyToEdit]);

    if (loading) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'default' | 'additional') => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            const base64Promises = files.map(fileToBase64);
            const base64Images = await Promise.all(base64Promises);
            if (type === 'default' && base64Images.length > 0) {
                setDefaultImage(base64Images[0]);
            } else {
                setAdditionalImages(prev => [...prev, ...base64Images]);
            }
        }
    };

    const handleGenerateStory = async () => {
        setIsGenerating(true);
        const selectedChars = characters.filter(c => characterIds.includes(c.id));
        const generatedContent = await GeminiService.generateStoryContent(
            settings.generalAIInstruction,
            { title, language, genre, aiInstructions },
            selectedChars
        );
        setContent(generatedContent);
        setIsGenerating(false);
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (isEditing && storyToEdit) {
            const storyData: T.Story = {
                id: id,
                title, language, creationMethod, characterIds, genre,
                defaultImage, additionalImages, content, aiInstructions,
                createdAt: storyToEdit.createdAt,
                comments: storyToEdit.comments
            };
            updateStory(storyData).then(() => {
                navigate(`/stories/${storyData.id}`);
            });
        } else {
            const storyData = {
                title, language, creationMethod, characterIds, genre,
                defaultImage, additionalImages, content, aiInstructions,
            };
            addStory(storyData).then(newStory => {
                navigate(`/stories/${newStory.id}`);
            });
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-8">
            <h1 className="text-3xl font-bold mb-6">{isEditing ? "Edit Story" : "Add New Story"}</h1>
            <form onSubmit={handleSubmit} className="space-y-6">
                <Common.Input label="Title" value={title} onChange={e => setTitle(e.target.value)} required />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Common.Select label="Language" value={language} onChange={e => setLanguage(e.target.value as T.Story['language'])}>
                        <option>English</option>
                        <option>Arabic</option>
                    </Common.Select>
                    <Common.Select label="Genre" value={genre} onChange={e => setGenre(e.target.value)} required>
                        <option value="">Select Genre</option>
                        <option>Fantasy</option>
                        <option>Sci-Fi</option>
                        <option>Mystery</option>
                        <option>Drama</option>
                        <option>Action</option>
                    </Common.Select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Characters</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {characters.filter(c => c.nameEn.trim() !== '').map(c => (
                        <label key={c.id} className={`flex items-center gap-2 p-2 rounded-md border ${characterIds.includes(c.id) ? 'bg-indigo-100 dark:bg-indigo-900 border-indigo-500' : 'bg-gray-50 dark:bg-gray-800'}`}>
                            <input 
                                type="checkbox" 
                                checked={characterIds.includes(c.id)}
                                onChange={() => {
                                    setCharacterIds(prev => 
                                        prev.includes(c.id) 
                                        ? prev.filter(cid => cid !== c.id) 
                                        : [...prev, c.id]
                                    )
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className="text-sm">{c.nameEn}</span>
                        </label>
                    ))}
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <Common.Input type="file" label="Default Story Image" accept="image/*" onChange={e => handleImageUpload(e, 'default')} />
                        {defaultImage && <img src={defaultImage} alt="Default" className="mt-2 h-24 w-auto rounded"/>}
                    </div>
                     <div>
                        <Common.Input type="file" label="Additional Story Images" multiple accept="image/*" onChange={e => handleImageUpload(e, 'additional')} />
                         <div className="flex gap-2 mt-2 flex-wrap">
                            {additionalImages.map((img, i) => <img key={i} src={img} alt={`Additional ${i}`} className="h-24 w-auto rounded"/>)}
                         </div>
                    </div>
                </div>

                <Common.Select label="Creation Method" value={creationMethod} onChange={e => setCreationMethod(e.target.value as T.Story['creationMethod'])}>
                    <option>Manual</option>
                    <option>AI</option>
                </Common.Select>

                {creationMethod === 'Manual' ? (
                    <Common.Textarea label="Story Content" value={content} onChange={e => setContent(e.target.value)} rows={15} />
                ) : (
                    <div className="space-y-4">
                        <Common.Textarea label="AI Instructions" value={aiInstructions} onChange={e => setAiInstructions(e.target.value)} placeholder="e.g., A short story about betrayal ending on a cliffhanger." />
                        <Common.Button type="button" onClick={handleGenerateStory} disabled={isGenerating}>
                            {isGenerating ? 'Generating...' : 'Generate Story with AI'}
                        </Common.Button>
                        {isGenerating && <div className="text-sm text-gray-500">Please wait, the AI is writing...</div>}
                        {content && (
                            <div className="p-4 border rounded-md bg-gray-50 dark:bg-gray-800">
                                <h3 className="font-semibold mb-2">Generated Content (Editable)</h3>
                                <Common.Textarea label="" value={content} onChange={e => setContent(e.target.value)} rows={15} />
                            </div>
                        )}
                    </div>
                )}
                
                <div className="flex justify-end gap-4">
                    <Common.Button type="button" variant="ghost" onClick={() => navigate(-1)}>Cancel</Common.Button>
                    <Common.Button type="submit" variant="primary">{isEditing ? 'Save Changes' : 'Create Story'}</Common.Button>
                </div>
            </form>
        </div>
    );
};

export default StoryFormPage;