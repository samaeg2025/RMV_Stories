import React from 'react';
import { useNavigate } from 'react-router-dom';
import * as Common from '../../components/common';

const TournamentFormPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="max-w-4xl mx-auto p-8 text-center">
            <h1 className="text-3xl font-bold mb-6">Create New Tournament</h1>
            <p className="text-gray-500 mb-8">This feature is currently under development. Stay tuned!</p>
            <Common.Button onClick={() => navigate('/wrestling/tournaments')} variant="primary">Back to Tournaments</Common.Button>
        </div>
    );
};

export default TournamentFormPage;
