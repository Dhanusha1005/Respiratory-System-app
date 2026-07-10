from flask import Flask, request, jsonify
import tensorflow as tf
import numpy as np
import librosa
import os
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Upload folder
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Load trained model
model = tf.keras.models.load_model("model/respiratory_cnn_model.keras")

# Classes
classes = ["healthy", "upper", "lower", "obstructive", "covid"]


# Home route
@app.route("/")
def home():
    return "Respiratory Disease Detection API is running"


# Feature extraction function
def extract_features(file_path):

    audio, sr = librosa.load(file_path, sr=22050)

    mel = librosa.feature.melspectrogram(
        y=audio,
        sr=sr,
        n_mels=128
    )

    log_mel = librosa.power_to_db(mel)

    log_mel = librosa.util.fix_length(log_mel, size=32, axis=1)

    log_mel = log_mel[:64, :32]

    log_mel = np.expand_dims(log_mel, axis=-1)

    log_mel = np.expand_dims(log_mel, axis=0)

    return log_mel


# Prediction route
@app.route("/predict", methods=["POST"])
def predict():

    if "audio" not in request.files:
        return jsonify({"error": "No file uploaded"})

    file = request.files["audio"]

    filepath = os.path.join(UPLOAD_FOLDER, file.filename)

    file.save(filepath)

    # Extract features
    features = extract_features(filepath)

    # Predict
    prediction = model.predict(features)

    predicted_class = classes[np.argmax(prediction)]

    confidence = float(np.max(prediction))

    # Delete uploaded file
    os.remove(filepath)

    return jsonify({
        "prediction": predicted_class,
        "confidence": confidence
    })


if __name__ == "__main__":
    app.run(debug=True)