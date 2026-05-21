# AI Voice Detector

This project is a modern AI voice detection platform with a frontend UI, Flask backend, Streamlit analytics dashboard, and machine learning audio analysis.

## Tech Stack
- Frontend: HTML5, CSS3, JavaScript
- Backend: Flask
- Analytics: Streamlit
- Machine Learning: TensorFlow, PyTorch, scikit-learn
- Audio Processing: Librosa, NumPy, Pandas
- Visualization: Matplotlib, Chart.js
- Dataset inspiration: ASVspoof, FakeAVCeleb

## Setup
1. Create a virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
2. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
3. Run the Flask backend:
   ```powershell
   python app.py
   ```
4. Run the Streamlit dashboard in another terminal:
   ```powershell
   streamlit run streamlit_app.py
   ```

## How It Works
- `app.py` serves the frontend and exposes `/api/detect` for audio classification.
- `model.py` performs audio loading, feature extraction, and returns a prediction using TensorFlow, PyTorch, or NumPy.
- `streamlit_app.py` provides an analytics dashboard with charts and audio upload.
- The frontend can continue to work as a static app or integrate with the Flask backend.

## Notes
- The ML pipeline is a demo placeholder for fast prototyping.
- Use real ASVspoof or FakeAVCeleb datasets for production model training.
- `uploads/` is created automatically when Flask receives audio uploads.
- Use `train.py` to train a `scikit-learn` classifier from labeled metadata and audio files.

## Training with a Real Dataset
1. Prepare a metadata CSV/TSV file with columns like `file,label`.
2. Place the target audio files under a local dataset folder.
3. Run:
   ```powershell
   python train.py --metadata path\to\metadata.csv --audio_dir path\to\audio_dir
   ```
4. Start the backend again and it will automatically load `trained_model.pkl` if present.
