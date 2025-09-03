import numpy as np
import librosa
import scipy.signal as signal
from scipy.fft import fft, fftfreq
import matplotlib.pyplot as plt
import io
import base64
from typing import Dict, Tuple, List, Optional
import logging

logger = logging.getLogger(__name__)

class AudioProcessor:
    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
    
    def load_audio(self, file_path: str) -> Tuple[np.ndarray, int]:
        """加载音频文件"""
        try:
            audio, sr = librosa.load(file_path, sr=self.sample_rate)
            return audio, sr
        except Exception as e:
            logger.error(f"Error loading audio: {e}")
            raise
    
    def extract_heart_sound_features(self, audio_data: np.ndarray, sr: int) -> Dict:
        """提取心音特征"""
        features = {}
        
        # 1. 预处理 - 带通滤波（心音主要在20-200Hz）
        nyquist = sr / 2
        low = 20 / nyquist
        high = 200 / nyquist
        b, a = signal.butter(4, [low, high], btype='band')
        filtered_audio = signal.filtfilt(b, a, audio_data)
        
        # 2. 包络检测
        envelope = self._extract_envelope(filtered_audio)
        
        # 3. 峰值检测（心跳）
        peaks, properties = signal.find_peaks(
            envelope, 
            distance=int(0.5 * sr),  # 最小心跳间隔0.5秒
            prominence=np.max(envelope) * 0.3
        )
        
        # 4. 计算心率
        if len(peaks) > 1:
            intervals = np.diff(peaks) / sr  # 转换为秒
            heart_rate = 60 / np.mean(intervals)  # BPM
            heart_rate_variability = np.std(intervals) * 1000  # ms
        else:
            heart_rate = 0
            heart_rate_variability = 0
        
        features['heart_rate'] = float(heart_rate)
        features['heart_rate_variability'] = float(heart_rate_variability)
        
        # 5. 频域分析
        freq_features = self._analyze_frequency_domain(filtered_audio, sr)
        features.update(freq_features)
        
        # 6. 节律规律性
        if len(peaks) > 2:
            rhythm_regularity = 1 - (np.std(intervals) / np.mean(intervals))
            rhythm_regularity = max(0, min(1, rhythm_regularity))
        else:
            rhythm_regularity = 0
        features['rhythm_regularity'] = float(rhythm_regularity)
        
        # 7. 信号质量评估
        signal_quality = self._assess_signal_quality(audio_data, filtered_audio)
        features['signal_quality'] = float(signal_quality)
        
        # 8. 波形数据（下采样用于可视化）
        downsampled_waveform = self._downsample_for_visualization(filtered_audio, sr)
        features['waveform_data'] = downsampled_waveform.tolist()
        
        # 9. 峰值数据
        features['peaks_data'] = {
            'positions': (peaks / sr).tolist(),  # 转换为时间（秒）
            'count': len(peaks)
        }
        
        return features
    
    def _extract_envelope(self, signal: np.ndarray) -> np.ndarray:
        """提取信号包络"""
        analytic_signal = np.abs(signal.hilbert(signal))
        return analytic_signal
    
    def _analyze_frequency_domain(self, audio: np.ndarray, sr: int) -> Dict:
        """频域分析"""
        # FFT
        n = len(audio)
        yf = fft(audio)
        xf = fftfreq(n, 1/sr)
        
        # 只取正频率部分
        positive_freq_idx = xf > 0
        xf = xf[positive_freq_idx]
        yf = np.abs(yf[positive_freq_idx])
        
        # 找到主频率
        dominant_freq_idx = np.argmax(yf)
        dominant_frequency = float(xf[dominant_freq_idx])
        
        # 计算频谱特征
        spectral_centroid = float(np.sum(xf * yf) / np.sum(yf))
        spectral_bandwidth = float(np.sqrt(np.sum(((xf - spectral_centroid) ** 2) * yf) / np.sum(yf)))
        
        # 计算能量分布
        freq_bands = [(20, 50), (50, 100), (100, 150), (150, 200)]
        energy_distribution = {}
        total_energy = np.sum(yf ** 2)
        
        for low, high in freq_bands:
            band_idx = (xf >= low) & (xf < high)
            band_energy = np.sum(yf[band_idx] ** 2)
            energy_distribution[f"{low}-{high}Hz"] = float(band_energy / total_energy)
        
        return {
            'dominant_frequency': dominant_frequency,
            'spectral_features': {
                'spectral_centroid': spectral_centroid,
                'spectral_bandwidth': spectral_bandwidth,
                'energy_distribution': energy_distribution
            }
        }
    
    def _assess_signal_quality(self, original: np.ndarray, filtered: np.ndarray) -> float:
        """评估信号质量"""
        # 信噪比估计
        noise = original - filtered
        signal_power = np.mean(filtered ** 2)
        noise_power = np.mean(noise ** 2)
        
        if noise_power > 0:
            snr = 10 * np.log10(signal_power / noise_power)
            # 将SNR映射到0-1范围
            quality = min(1.0, max(0.0, snr / 20))
        else:
            quality = 1.0
        
        return quality
    
    def _downsample_for_visualization(self, audio: np.ndarray, sr: int, target_points: int = 1000) -> np.ndarray:
        """下采样用于可视化"""
        factor = max(1, len(audio) // target_points)
        downsampled = audio[::factor]
        return downsampled
    
    def generate_spectrogram(self, audio_data: np.ndarray, sr: int) -> str:
        """生成频谱图并返回base64编码的图片"""
        plt.figure(figsize=(10, 6))
        
        # 计算频谱图
        D = librosa.amplitude_to_db(np.abs(librosa.stft(audio_data)), ref=np.max)
        
        # 绘制
        plt.subplot(2, 1, 1)
        plt.plot(np.linspace(0, len(audio_data)/sr, len(audio_data)), audio_data)
        plt.title('Waveform')
        plt.xlabel('Time (s)')
        plt.ylabel('Amplitude')
        
        plt.subplot(2, 1, 2)
        librosa.display.specshow(D, sr=sr, x_axis='time', y_axis='hz')
        plt.colorbar(format='%+2.0f dB')
        plt.title('Spectrogram')
        plt.tight_layout()
        
        # 保存到内存
        buf = io.BytesIO()
        plt.savefig(buf, format='png', dpi=100)
        buf.seek(0)
        plt.close()
        
        # 转换为base64
        image_base64 = base64.b64encode(buf.getvalue()).decode('utf-8')
        return f"data:image/png;base64,{image_base64}"