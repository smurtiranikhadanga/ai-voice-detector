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
