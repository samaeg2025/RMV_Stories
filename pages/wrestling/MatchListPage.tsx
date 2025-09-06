import React, { useMemo, useState } from 'react';
import { useData } from '../../contexts/DataContext';
import { MatchCard } from './components/MatchCard';

const MatchListPage: React.FC = () => {
    const { matches, ready } = useData();
    const [searchTerm, setSearchTerm] = useState("");

    const filteredMatches = useMemo(() => 
        matches.filter(match => 
            match.name.toLowerCase().includes(searchTerm.toLowerCase())
        ).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [matches, searchTerm]);

    if (!ready) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    return (
        <>
            {filteredMatches.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredMatches.map(match => <MatchCard key={match.id} match={match} />)}
                </div>
            ) : (
                <p className="text-gray-500 mt-8 text-center">
                    No saved matches found. 
                    {searchTerm ? " Try adjusting your search." : " Create one to get started!"}
                </p>
            )}
        </>
    );
};

export default MatchListPage;
