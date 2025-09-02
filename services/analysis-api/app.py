from fastapi import FastAPI, UploadFile, File
from fastapi.responses import JSONResponse
import numpy as np
import librosa
import io
import soundfile as sf

app = FastAPI()

@app.get("/health")
def health():
    return {"ok": True}

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    data = await file.read()
    # Decode from uploaded bytes (try libsndfile first, then librosa)
    try:
        y, sr = sf.read(io.BytesIO(data))
        if y.ndim > 1:
            y = np.mean(y, axis=1)
    except Exception:
        y, sr = librosa.load(io.BytesIO(data), sr=None, mono=True)
    y = y.astype(np.float32)
    duration = len(y) / float(sr)
    # Simple heart-rate proxy via spectral peak (placeholder)
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    # Basic SNR proxy using RMS
    rms = librosa.feature.rms(y=y)[0]
    snr_proxy = float(20 * np.log10(np.maximum(np.mean(rms) / (np.std(rms) + 1e-9), 1e-6)))
    # Mel-spectrogram for frontend plotting
    S = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=64)
    S_db = librosa.power_to_db(S, ref=np.max)
    # Downsample for payload
    S_small = S_db[:, :: max(1, S_db.shape[1] // 256)]
    waveform_ds = y[:: max(1, len(y)//2000)].tolist()
    return JSONResponse({
        "sr": sr,
        "duration_sec": duration,
        "heart_rate_bpm_proxy": float(tempo),
        "snr_proxy_db": snr_proxy,
        "waveform": waveform_ds,
        "mel": [row.tolist() for row in S_small]
    })

