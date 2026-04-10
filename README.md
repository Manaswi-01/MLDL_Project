# VishingDetect — AI Voice Fraud Detector

A full-stack web app that detects AI-generated (deepfake) audio using a hybrid CNN-LSTM ensemble model. Upload any audio clip and get an instant verdict with a confidence score.

---

## Tech Stack

- **Frontend** — React + Vite, Tailwind CSS v4, WaveSurfer.js
- **Backend** — Node.js, Express, Multer
- **ML Model** — Python, TensorFlow/Keras, Librosa
- **Architecture** — Hybrid CNN-LSTM trained on Mel-Spectrogram features

---

## Project Structure

```
├── frontend/          # React app (Vite)
│   └── src/
│       ├── App.jsx
│       └── App.css
├── backend/           # Express API server
│   ├── server.js
│   └── uploads/       # Temp storage for uploaded audio
├── ml_model/          # Python inference scripts
│   ├── predict.py
│   ├── vishing_detector.keras
│   └── scaling_params.pkl
```

---

## How It Works

1. User uploads a WAV/MP3/M4A audio file via the frontend
2. The file is sent to the Express backend (`POST /api/detect`)
3. Backend spawns a Python process running `predict.py`
4. The script extracts a Mel-Spectrogram (128×87) from the audio
5. The hybrid CNN-LSTM model runs inference and returns a score (0–1)
6. Score > 0.5 → **Deepfake**, Score ≤ 0.5 → **Real**
7. Result is returned to the frontend with label, score, and risk level

---

## Getting Started

### Prerequisites

- Node.js v18+
- Python 3.10+
- pip packages: `tensorflow`, `librosa`, `numpy`

Install Python dependencies:

```bash
pip install tensorflow librosa numpy
```

### Run the Backend

```bash
cd backend
npm install
node server.js
```

Backend runs on `http://localhost:5000`

### Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

---

## API

**POST** `/api/detect`

- Body: `multipart/form-data` with field `audio` (audio file)
- Response:

```json
{
  "filename": "sample.wav",
  "label": "Deepfake",
  "score": 0.87,
  "risk": "High"
}
```

---

## Model Details

- Input: Mel-Spectrogram (128 mel bands × 87 time frames) from a 2-second audio clip
- Architecture: Parallel CNN branch (spatial features) + LSTM branch (temporal features), outputs merged via dense layers
- Output: Sigmoid score — probability of the audio being AI-generated
- Scaler: Min-max normalization params saved in `scaling_params.pkl`

---

## Notes

- Audio is trimmed/padded to exactly 2 seconds to match training conditions
- Uploaded files are deleted from the server immediately after inference
- The backend uses `py` as the Python command — change to `python` or `python3` in `server.js` if needed on your system
