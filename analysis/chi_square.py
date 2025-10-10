import numpy as np
from PIL import Image
from scipy.stats import chisquare

def chi_square_attack(image_path: str, channel='r') -> float:
    """
    Performs a Chi-Square analysis on an image's color channel to detect LSB steganography.
    Returns the p-value. A low p-value (e.g., < 0.05) suggests non-random data.
    """
    try:
        image = Image.open(image_path).convert('RGB')
    except Exception as e:
        raise ValueError(f"Could not open or process image: {e}")

    channel_map = {'r': 0, 'g': 1, 'b': 2}
    if channel not in channel_map:
        raise ValueError("Channel must be 'r', 'g', or 'b'.")
    
    pixels = np.array(image)
    channel_data = pixels[:, :, channel_map[channel]].flatten()

    # Create pairs of values (e.g., 2k and 2k+1)
    pairs = {}
    for i in range(0, 256, 2):
        pairs[i] = 0

    for p in channel_data:
        # Ensure pixel value is within the valid range before pairing
        if p < 255:
            if p % 2 == 0:
                pairs[p] += 1
            else:
                pairs[p - 1] += 1
    
    observed_frequencies = np.array(list(pairs.values()))
    
    # Remove pairs where the frequency is zero to avoid issues with the test
    observed_frequencies = observed_frequencies[observed_frequencies > 0]
    
    if len(observed_frequencies) < 2:
        return 1.0 # Not enough data for a meaningful test

    # --- THIS IS THE FIX ---
    # Instead of calculating the expected frequencies manually, which can introduce
    # floating-point errors, we let the chisquare function do it internally.
    # This is the correct statistical approach and avoids the precision error.
    chi2, p_value = chisquare(f_obs=observed_frequencies)
    
    # Handle the case where p_value might be NaN (Not a Number)
    return p_value if not np.isnan(p_value) else 1.0