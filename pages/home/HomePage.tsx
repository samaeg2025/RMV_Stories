import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '../../contexts/DataContext';
import { StoryCard } from '../stories/components/StoryCard';
import * as Icon from '../../components/Icons';
import * as Common from '../../components/common';

const HomePage: React.FC = () => {
    const { stories, ready } = useData();
    const [searchTerm, setSearchTerm] = useState("");
    
    const filteredStories = useMemo(() => 
        stories.filter(story => 
            story.title.toLowerCase().includes(searchTerm.toLowerCase())
        ), [stories, searchTerm]);

    if (!ready) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Stories</h1>
                <Link to="/stories/new">
                    <Common.Button variant="primary"><Icon.PlusIcon /> Add Story</Common.Button>
                </Link>
            </div>
            {filteredStories.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {filteredStories.map(story => <StoryCard key={story.id} story={story} />)}
                </div>
            ) : (
                <div className="text-center py-16 text-gray-500">
                    <p>No stories found.</p>
                    {searchTerm && <p>Try adjusting your search.</p>}
                </div>
            )}
        </div>
    );
};

export default HomePage;
