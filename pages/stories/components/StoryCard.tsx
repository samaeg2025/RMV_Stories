import React from 'react';
import { useNavigate } from 'react-router-dom';
import * as T from '../../../types';
import { useData } from '../../../contexts/DataContext';
import * as Icon from '../../../components/Icons';
import * as Common from '../../../components/common';

export const StoryCard = ({ story }: { story: T.Story }) => {
    const navigate = useNavigate();
    const { deleteStory } = useData();

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (window.confirm(`Are you sure you want to delete "${story.title}"?`)) {
            deleteStory(story.id);
        }
    };

    const handleEdit = (e: React.MouseEvent) => {
      e.stopPropagation();
      navigate(`/stories/edit/${story.id}`);
    }

    return (
      <Common.Card className="flex flex-col group cursor-pointer" onClick={() => navigate(`/stories/${story.id}`)}>
          <div className="relative h-48 bg-gray-300 dark:bg-gray-700">
              {story.defaultImage && <img src={story.defaultImage} alt={story.title} className="w-full h-full object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
              <div className="absolute bottom-0 left-0 p-4">
                  <h2 className="text-xl font-bold text-white line-clamp-2">{story.title}</h2>
              </div>
              <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={handleEdit} className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600"><Icon.EditIcon /></button>
                  <button onClick={handleDelete} className="p-2 bg-red-500 text-white rounded-full hover:bg-red-600"><Icon.DeleteIcon /></button>
              </div>
          </div>
          <div className="p-4 flex-grow">
              <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-3">
                  {story.content || "No content yet."}
              </p>
          </div>
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
               <button className="w-full text-indigo-600 dark:text-indigo-400 font-semibold text-sm">Read More</button>
          </div>
      </Common.Card>
    );
  };
