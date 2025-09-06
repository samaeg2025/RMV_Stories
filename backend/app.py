import os
import json
import uuid
from datetime import datetime
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables from .env file
load_dotenv()

# --- App Initialization ---
app = Flask(__name__)
# This is crucial to prevent "Failed to fetch" errors from the browser
CORS(app) 

# --- Gemini API Configuration ---
try:
    api_key = os.getenv("API_KEY")
    if not api_key:
        raise ValueError("API_KEY not found in .env file. Please create a .env file in the 'backend' directory with your Google Gemini API key.")
    genai.configure(api_key=api_key)
    # Using the recommended model
    ai_model = genai.GenerativeModel('gemini-2.5-flash')
except Exception as e:
    print(f"Error configuring GenerativeAI: {e}")
    ai_model = None

# --- Data File Management ---
DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
if not os.path.exists(DATA_DIR):
    os.makedirs(DATA_DIR)

FILES = {
    "stories": os.path.join(DATA_DIR, 'stories.json'),
    "characters": os.path.join(DATA_DIR, 'characters.json'),
    "matches": os.path.join(DATA_DIR, 'matches.json'),
    "tournaments": os.path.join(DATA_DIR, 'tournaments.json'),
    "settings": os.path.join(DATA_DIR, 'settings.json'),
}

def read_json(file_path, default_data):
    try:
        if not os.path.exists(file_path):
            with open(file_path, 'w') as f:
                json.dump(default_data, f, indent=4)
            return default_data
        with open(file_path, 'r') as f:
            return json.load(f)
    except (IOError, json.JSONDecodeError):
        return default_data

def write_json(file_path, data):
    with open(file_path, 'w') as f:
        json.dump(data, f, indent=4)

# --- API Routes ---

# Settings
@app.route('/api/settings', methods=['GET'])
def get_settings():
    settings = read_json(FILES['settings'], {})
    return jsonify(settings)

@app.route('/api/settings', methods=['POST'])
def update_settings():
    data = request.json
    write_json(FILES['settings'], data)
    return jsonify(data)

# Generic CRUD for resources (stories, characters, etc.)
def create_resource_routes(resource_name, default_value):
    @app.route(f'/api/{resource_name}', methods=['GET'], endpoint=f'get_{resource_name}')
    def get_all():
        data = read_json(FILES[resource_name], default_value)
        return jsonify(data)

    @app.route(f'/api/{resource_name}/<item_id>', methods=['GET'], endpoint=f'get_{resource_name}_item')
    def get_one(item_id):
        items = read_json(FILES[resource_name], default_value)
        item = next((i for i in items if i['id'] == item_id), None)
        return jsonify(item) if item else ('', 404)

    @app.route(f'/api/{resource_name}', methods=['POST'], endpoint=f'create_{resource_name}_item')
    def create():
        items = read_json(FILES[resource_name], default_value)
        new_item = request.json
        new_item['id'] = str(uuid.uuid4())
        new_item['createdAt'] = datetime.utcnow().isoformat() + 'Z'
        # Add resource-specific defaults
        if resource_name == 'stories':
            new_item['comments'] = []
        if resource_name == 'characters':
            new_item.setdefault('titles', [])
            new_item.setdefault('matchesWon', 0)
            new_item.setdefault('matchesLost', 0)
        if resource_name == 'matches':
             new_item.setdefault('log', [])
             new_item.setdefault('story', '')
             new_item.setdefault('comments', [])
        
        items.append(new_item)
        write_json(FILES[resource_name], items)
        return jsonify(new_item), 201

    @app.route(f'/api/{resource_name}/<item_id>', methods=['PUT'], endpoint=f'update_{resource_name}_item')
    def update(item_id):
        items = read_json(FILES[resource_name], default_value)
        updated_item_data = request.json
        for i, item in enumerate(items):
            if item['id'] == item_id:
                items[i] = updated_item_data
                write_json(FILES[resource_name], items)
                return jsonify(updated_item_data)
        return ('', 404)

    @app.route(f'/api/{resource_name}/<item_id>', methods=['DELETE'], endpoint=f'delete_{resource_name}_item')
    def delete(item_id):
        items = read_json(FILES[resource_name], default_value)
        new_items = [i for i in items if i['id'] != item_id]
        if len(new_items) < len(items):
            write_json(FILES[resource_name], new_items)
            return jsonify({'success': True}), 200
        return ('', 404)

# Create routes for all resources
create_resource_routes('stories', [])
create_resource_routes('characters', [])
create_resource_routes('matches', [])
create_resource_routes('tournaments', [])

# AI Generation Routes
@app.route('/api/ai/generate-story', methods=['POST'])
def generate_story():
    if not ai_model:
        return jsonify({"error": "AI model not initialized"}), 500
    data = request.json
    base_instruction = data.get('baseInstruction')
    story_details = data.get('story')
    characters = data.get('characters', [])

    character_desc = ", ".join([c['nameEn'] for c in characters])
    prompt = f"""
    {base_instruction}

    Write a story with the following details:
    Title: {story_details.get('title')}
    Language: {story_details.get('language')}
    Genre: {story_details.get('genre')}
    Characters: {character_desc}
    Specific Instructions: {story_details.get('aiInstructions')}

    Please generate the story content now.
    """
    try:
        response = ai_model.generate_content(prompt)
        return jsonify({"text": response.text})
    except Exception as e:
        return jsonify({"error": f"AI generation failed: {str(e)}"}), 500


@app.route('/api/ai/generate-match-story', methods=['POST'])
def generate_match_narrative():
    if not ai_model:
        return jsonify({"error": "AI model not initialized"}), 500
    data = request.json
    base_instruction = data.get('baseInstruction')
    match_name = data.get('matchName')
    wrestlers = data.get('wrestlers', [])
    match_log = data.get('matchLog', '')

    wrestler_names = " and ".join([w['nameEn'] for w in wrestlers])
    prompt = f"""
    {base_instruction}

    You are a wrestling commentator. Write a dramatic, play-by-play story for a wrestling match.
    Match Title: "{match_name}"
    Wrestlers: {wrestler_names}
    
    Here is the log of key moments in the match:
    {match_log}

    Based on this log, write a compelling narrative describing the action.
    """
    try:
        response = ai_model.generate_content(prompt)
        return jsonify({"text": response.text})
    except Exception as e:
        return jsonify({"error": f"AI generation failed: {str(e)}"}), 500


if __name__ == '__main__':
    app.run(debug=True, host='127.0.0.1', port=5000)