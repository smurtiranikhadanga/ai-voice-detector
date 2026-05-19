import os
import numpy as np
import librosa


def sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def load_audio(file_path, sample_rate=22050, max_duration=15.0):
    audio, sr = librosa.load(file_path, sr=sample_rate, mono=True, duration=max_duration)
    return audio, sr


def extract_features(audio, sr):
    mfcc = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=13)
    chroma = librosa.feature.chroma_stft(y=audio, sr=sr)
    centroid = librosa.feature.spectral_centroid(y=audio, sr=sr)
    zcr = librosa.feature.zero_crossing_rate(y=audio)

    feature_vector = np.concatenate([
        np.mean(mfcc, axis=1),
        np.std(mfcc, axis=1),
        np.mean(chroma, axis=1),
        np.mean(centroid, axis=1, keepdims=True),
        np.mean(zcr, axis=1, keepdims=True),
    ], axis=0)

    return np.nan_to_num(feature_vector)


def score_with_numpy(features):
    weights = np.linspace(-0.6, 0.6, features.shape[0])
    score = sigmoid(np.dot(weights, features) * 0.002 + 0.15)
    return float(score)


def score_with_tensorflow(features):
    try:
        import tensorflow as tf
    except ImportError:
        raise RuntimeError('TensorFlow is not installed.')

    model = tf.keras.Sequential([
        tf.keras.layers.InputLayer(input_shape=(features.shape[0],)),
        tf.keras.layers.Dense(32, activation='relu'),
        tf.keras.layers.Dense(16, activation='relu'),
        tf.keras.layers.Dense(1, activation='sigmoid'),
    ])

    weights = np.sin(np.linspace(0, 1, features.shape[0])) * 0.2
    bias = 0.1
    model.set_weights([
        np.tile(weights, (32, 1)).T.astype(np.float32),
        np.zeros((32,), dtype=np.float32),
        np.random.normal(0, 0.1, (32, 16)).astype(np.float32),
        np.zeros((16,), dtype=np.float32),
        np.random.normal(0, 0.1, (16, 1)).astype(np.float32),
        np.array([bias], dtype=np.float32),
    ])

    prediction = model(features.reshape(1, -1).astype(np.float32), training=False)
    return float(prediction.numpy()[0, 0])


def score_with_torch(features):
    try:
        import torch
    except ImportError:
        raise RuntimeError('PyTorch is not installed.')

    import torch.nn.functional as F

    tensor = torch.tensor(features, dtype=torch.float32).unsqueeze(0)
    weight1 = torch.sin(torch.linspace(-0.6, 0.6, tensor.shape[1])).unsqueeze(0)
    hidden = F.relu(torch.matmul(tensor, weight1.t()))
    weight2 = torch.randn(hidden.shape[1], 1) * 0.1
    logits = torch.matmul(hidden, weight2) + 0.1
    return float(torch.sigmoid(logits).item())


def analyze_audio(file_path):
    audio, sr = load_audio(file_path)
    features = extract_features(audio, sr)

    try:
        score = score_with_tensorflow(features)
        engine = 'TensorFlow'
    except RuntimeError:
        try:
            score = score_with_torch(features)
            engine = 'PyTorch'
        except RuntimeError:
            score = score_with_numpy(features)
            engine = 'NumPy'

    result = 'fake' if score >= 0.5 else 'real'
    confidence = int(score * 100)
    fake_pct = confidence if result == 'fake' else 100 - confidence
    threat = 'high' if score >= 0.8 else 'medium' if score >= 0.5 else 'low'

    return {
        'engine': engine,
        'result': result,
        'confidence': confidence,
        'fakePercentage': fake_pct,
        'realPercentage': 100 - fake_pct,
        'threat': threat,
    }
