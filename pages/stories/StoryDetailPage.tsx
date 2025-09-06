import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import * as T from '../../types';
import { CommentsSection } from '../../components/CommentsSection';
import NotFoundPage from '../common/NotFoundPage';

const StoryDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { stories, characters, updateStory } = useData();
    const story = stories.find(s => s.id === id);

    const handleAddComment = (text: string) => {
        if (!story) return;
        const newComment: T.Comment = {
            id: Date.now().toString(),
            author: "User", // Or some user system if implemented
            text,
            createdAt: new Date().toISOString()
        };
        updateStory({ ...story, comments: [...story.comments, newComment] });
    };

    if (!story) return <NotFoundPage message="Story not found." />;

    const storyCharacters = characters.filter(c => story.characterIds.includes(c.id));
    const paragraphs = story.content.split('\n').filter(p => p.trim() !== '');
    const images = story.additionalImages;

    const contentWithImages = paragraphs.reduce<React.ReactNode[]>((acc, paragraph, index) => {
        acc.push(<p key={`p-${index}`} className="mb-4 leading-relaxed" style={{color: 'var(--body-color)', fontSize: 'var(--body-font-size)'}}>{paragraph}</p>);
        // Interleave images between paragraphs
        if (images[index + 1]) {
            acc.push(<img key={`img-${index}`} src={images[index + 1]} alt={`Story scene ${index + 1}`} className="my-6 rounded-lg shadow-lg mx-auto" />);
        }
        return acc;
    }, []);

    return (
        <div className="max-w-5xl mx-auto p-8">
            <h1 className="text-center font-bold mb-4" style={{color: 'var(--title-color)', fontSize: 'var(--title-font-size)'}}>{story.title}</h1>
            <p className="text-center text-gray-500 dark:text-gray-400 mb-8">Genre: {story.genre} | Language: {story.language}</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {story.defaultImage && <img src={story.defaultImage} alt="Main" className="rounded-lg shadow-xl w-full h-auto object-cover"/>}
                {images[0] && <img src={images[0]} alt="Secondary" className="rounded-lg shadow-xl w-full h-auto object-cover"/>}
            </div>
            
            <div className="prose dark:prose-invert max-w-none">
                {contentWithImages}
            </div>

            <div className="mt-12">
                <h3 className="text-2xl font-bold mb-4">Characters in this Story</h3>
                <div className="flex flex-wrap gap-4">
                    {storyCharacters.map(char => (
                         <Link to={`/characters/${char.id}`} key={char.id} className="flex items-center gap-3 bg-gray-100 dark:bg-gray-800 p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700">
                            <img src={char.defaultImage} alt={char.nameEn} className="w-10 h-10 rounded-full object-cover"/>
                            <span className="font-semibold">{char.nameEn}</span>
                        </Link>
                    ))}
                </div>
            </div>

            <CommentsSection comments={story.comments} onAddComment={handleAddComment} />
        </div>
    );
};

export default StoryDetailPage;
