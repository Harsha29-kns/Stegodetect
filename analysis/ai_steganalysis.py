import math
import numpy as np
from PIL import Image

def _safe_entropy(hist_counts: np.ndarray) -> float:
    total = hist_counts.sum()
    if total == 0:
        return 0.0
    probs = hist_counts / total
    probs = probs[probs > 0]
    return float(-(probs * np.log2(probs)).sum())

def _bit_plane_ratio(channel_data: np.ndarray) -> float:
    # Ratio of LSB ones to zeros (0..1), 0.5 is most suspicious for LSB embedding
    lsb = channel_data & 1
    ones = np.count_nonzero(lsb)
    zeros = lsb.size - ones
    if ones + zeros == 0:
        return 0.0
    return ones / (ones + zeros)

def _neighbor_correlation(channel_data: np.ndarray) -> float:
    # Pearson correlation of adjacent pixels horizontally (absolute value)
    if channel_data.ndim != 2:
        return 0.0
    a = channel_data[:, :-1].astype(np.float32)
    b = channel_data[:, 1:].astype(np.float32)
    a_mean = a.mean()
    b_mean = b.mean()
    num = ((a - a_mean) * (b - b_mean)).sum()
    den = np.sqrt(((a - a_mean)**2).sum() * ((b - b_mean)**2).sum())
    if den == 0:
        return 0.0
    return float(abs(num / den))

def extract_image_features(image_path: str) -> dict:
    """
    Extract lightweight steganalysis features from an RGB image.
    Returns a dict of features.
    """
    image = Image.open(image_path).convert('RGB')
    pixels = np.asarray(image)

    features: dict[str, float] = {}
    channel_names = ['r', 'g', 'b']
    for idx, name in enumerate(channel_names):
        channel = pixels[:, :, idx]
        hist, _ = np.histogram(channel, bins=256, range=(0, 256))
        entropy = _safe_entropy(hist)
        ratio = _bit_plane_ratio(channel)
        corr = _neighbor_correlation(channel)
        # Basic even/odd imbalance metric (expected ~equal naturally)
        evens = int((channel % 2 == 0).sum())
        odds = channel.size - evens
        imbalance = 0.0
        if evens + odds > 0:
            imbalance = abs(evens - odds) / (evens + odds)

        features[f'entropy_{name}'] = entropy
        features[f'lsb_ratio_{name}'] = ratio
        features[f'neighbor_corr_{name}'] = corr
        features[f'eo_imbalance_{name}'] = float(imbalance)

    # Global stats
    gray = pixels.mean(axis=2)
    features['texture_std'] = float(np.std(gray))
    return features

def ai_suspicion_score(features: dict) -> dict:
    """
    Heuristic AI-style scorer combining features into a 0..100 suspicion score.
    Returns dict with score and contributing reasons.
    """
    reasons: list[str] = []
    score = 0.0

    # LSB ratio closeness to 0.5 elevates suspicion
    lsb_ratios = [features.get(k) for k in features.keys() if k.startswith('lsb_ratio_')]
    lsb_ratios = [r for r in lsb_ratios if isinstance(r, (int, float))]
    if lsb_ratios:
        avg_dev = float(np.mean([abs(r - 0.5) for r in lsb_ratios]))
        lsb_component = (0.5 - min(0.5, avg_dev)) * 120  # up to ~60 points
        score += lsb_component
        if lsb_component > 20:
            reasons.append('Balanced LSB distribution suggests possible embedding')

    # Lower neighbor correlation suggests more random noise (embedding)
    corrs = [features.get(k) for k in features.keys() if k.startswith('neighbor_corr_')]
    corrs = [c for c in corrs if isinstance(c, (int, float))]
    if corrs:
        inv_corr = float(np.mean([1.0 - c for c in corrs]))
        corr_component = inv_corr * 30  # up to 30 points
        score += corr_component
        if corr_component > 10:
            reasons.append('Reduced adjacent-pixel correlation')

    # Even/odd imbalance: natural images deviate; too balanced may indicate LSB overwrite
    imbalances = [features.get(k) for k in features.keys() if k.startswith('eo_imbalance_')]
    imbalances = [i for i in imbalances if isinstance(i, (int, float))]
    if imbalances:
        balance = 1.0 - float(np.mean(imbalances))
        balance_component = balance * 25  # up to 25 points
        score += balance_component
        if balance_component > 10:
            reasons.append('Even/odd parity appears unusually uniform')

    # Texture standard deviation: very low variance with high LSB randomness can be suspicious
    texture_std = features.get('texture_std', 0.0)
    if isinstance(texture_std, (int, float)):
        texture_component = max(0.0, (30.0 - min(30.0, texture_std))) / 30.0 * 15
        score += texture_component
        if texture_component > 5:
            reasons.append('Low texture variance with other anomalies')

    score = max(0.0, min(100.0, score))
    level = 'Low'
    if score >= 70:
        level = 'High'
    elif score >= 40:
        level = 'Medium'

    return {
        'score': round(float(score), 1),
        'level': level,
        'reasons': reasons
    }


