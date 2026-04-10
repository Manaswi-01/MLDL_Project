import sys
import os

# Suppress TensorFlow logging to keep the output clean for Node.js
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3' 

import traceback
import librosa
import numpy as np
import tensorflow as tf
import pickle

# 1. Setup Paths
# This ensures the script finds the files regardless of where you run it from
BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, 'vishing_detector.keras')
SCALER_PATH = os.path.join(BASE_DIR, 'scaling_params.pkl')

# 2. Load the Hybrid Model and Scaler
try:
    model = tf.keras.models.load_model(MODEL_PATH)
    with open(SCALER_PATH, 'rb') as f:
        scaler = pickle.load(f)
except Exception as e:
    # If loading fails, print 0.0 so the backend doesn't hang
    print(0.0)
    sys.exit(1)

def run_prediction(file_path):
    try:
        # 3. Load Audio
        # Duration MUST match your Colab training (2.0 seconds)
        y, sr = librosa.load(file_path, duration=2.0)
        
        # 4. Feature Extraction (Mel-Spectrogram)
        mel_spec = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=128)
        mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)
        
        # 5. Standardize Shape to (128, 87)
        # 87 frames is the standard for a 2-second clip at default hop_length
        if mel_spec_db.shape[1] < 87:
            mel_spec_db = np.pad(mel_spec_db, ((0,0), (0, 87 - mel_spec_db.shape[1])))
        else:
            mel_spec_db = mel_spec_db[:, :87]
            
        # 6. Reshape for the Hybrid Architecture (1, 128, 87, 1)
        input_data = mel_spec_db.reshape(1, 128, 87, 1)
        
        # 7. Apply Scaling
        input_data = (input_data - scaler['min']) / (scaler['max'] - scaler['min'])
        
        # 8. Run Inference
        # The model automatically pipes this to both the CNN and LSTM branches
        prediction = model.predict(input_data, verbose=0)[0][0]
        
        # 9. Output only the numeric result for the Node.js server
        print(float(prediction))

    except Exception as e:
        # Fallback to 0.0 on error to prevent backend crashes
        print(0.0)

if __name__ == "__main__":
    # Check if a file path was provided as a command line argument
    if len(sys.argv) > 1:
        run_prediction(sys.argv[1])
    else:
        print(0.0)