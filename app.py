import json
import os
from datetime import datetime
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename

from model import analyze_audio, load_model

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_FOLDER = BASE_DIR / 'uploads'
HISTORY_FILE = BASE_DIR / 'server_history.json'
ALLOWED_EXTENSIONS = {'wav', 'mp3', 'ogg', 'flac', 'm4a'}

UPLOAD_FOLDER.mkdir(exist_ok=True)

app = Flask(__name__, static_folder='.', static_url_path='')
app.config['UPLOAD_FOLDER'] = str(UPLOAD_FOLDER)

trained_model = load_model()
if trained_model is not None:
    print('Loaded trained model for inference.')
else:
    print('No trained model found. Falling back to default inference.')


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def load_history():
    if HISTORY_FILE.exists():
        with open(HISTORY_FILE, 'r', encoding='utf-8') as handle:
            return json.load(handle)
    return []


def save_history(history):
    with open(HISTORY_FILE, 'w', encoding='utf-8') as handle:
        json.dump(history, handle, indent=2)


@app.route('/')
def index():
    return app.send_static_file('index.html')


@app.route('/<path:path>')
def serve_static(path):
    if (BASE_DIR / path).exists():
        return send_from_directory(BASE_DIR, path)
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/api/detect', methods=['POST'])
def api_detect():
    if 'audio_file' not in request.files:
        return jsonify({'error': 'No audio file provided.'}), 400

    file = request.files['audio_file']
    if file.filename == '' or not allowed_file(file.filename):
        return jsonify({'error': 'Invalid or missing audio file.'}), 400

    filename = secure_filename(file.filename)
    save_path = UPLOAD_FOLDER / filename
    file.save(save_path)

    result = analyze_audio(str(save_path), model=trained_model)
    timestamp = datetime.utcnow().isoformat() + 'Z'
    record = {
        'id': filename + '_' + timestamp.replace(':', '-'),
        'fileName': filename,
        'result': result['result'],
        'percentage': result['fakePercentage'],
        'confidence': result['confidence'],
        'date': timestamp,
        'duration': 0,
        'threat': result['threat'],
        'engine': result['engine'],
    }

    history = load_history()
    history.insert(0, record)
    save_history(history[:100])

    return jsonify(record)


@app.route('/api/history', methods=['GET'])
def api_history():
    return jsonify(load_history())


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
