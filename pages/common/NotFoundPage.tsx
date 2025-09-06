import React from 'react';
import { Link } from 'react-router-dom';
import * as Common from '../../components/common';

interface NotFoundPageProps {
    message?: string;
}

const NotFoundPage: React.FC<NotFoundPageProps> = ({ message = "The page you are looking for does not exist." }) => {
    return (
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-10rem)] text-center p-8">
            <h1 className="text-6xl font-bold text-indigo-600 mb-4">404</h1>
            <h2 className="text-2xl font-semibold mb-2">Page Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">{message}</p>
            <Link to="/">
                <Common.Button variant="primary">Go to Homepage</Common.Button>
            </Link>
        </div>
    );
};

export default NotFoundPage;
