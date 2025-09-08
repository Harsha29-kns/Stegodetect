import base64
import json
from hashlib import sha256
from Crypto.Cipher import AES, ChaCha20
from Crypto.Random import get_random_bytes
from Crypto.Util.Padding import pad, unpad

SUPPORTED_CIPHERS = ["AES-256 (CBC)", "ChaCha20"]
DELIMITER = "::"

def encrypt_message(message: str, password: str, cipher_name: str) -> str:
    key = sha256(password.encode()).digest()
    data = message.encode()
    
    if cipher_name == "AES-256 (CBC)":
        iv = get_random_bytes(AES.block_size)
        cipher = AES.new(key, AES.MODE_CBC, iv)
        padded_data = pad(data, AES.block_size)
        ciphertext = cipher.encrypt(padded_data)
        # Store cipher, iv, and ciphertext together
        payload = {
            "cipher": cipher_name,
            "iv": base64.b64encode(iv).decode(),
            "ciphertext": base64.b64encode(ciphertext).decode()
        }
    elif cipher_name == "ChaCha20":
        cipher = ChaCha20.new(key=key) # Uses a random nonce by default
        ciphertext = cipher.encrypt(data)
        payload = {
            "cipher": cipher_name,
            "nonce": base64.b64encode(cipher.nonce).decode(),
            "ciphertext": base64.b64encode(ciphertext).decode()
        }
    else:
        raise ValueError("Unsupported Cipher")
        
    return json.dumps(payload)

def decrypt_message(payload_str: str, password: str, expected_cipher: str) -> str | None:
    try:
        payload = json.loads(payload_str)
        cipher_name = payload.get("cipher")

        # Optimization: if the stored cipher doesn't match what we're trying, skip
        if cipher_name != expected_cipher:
            return None

        key = sha256(password.encode()).digest()
        ciphertext = base64.b64decode(payload["ciphertext"])

        if cipher_name == "AES-256 (CBC)":
            iv = base64.b64decode(payload["iv"])
            cipher = AES.new(key, AES.MODE_CBC, iv)
            decrypted_padded = cipher.decrypt(ciphertext)
            return unpad(decrypted_padded, AES.block_size).decode('utf-8', errors='replace')
        
        elif cipher_name == "ChaCha20":
            nonce = base64.b64decode(payload["nonce"])
            cipher = ChaCha20.new(key=key, nonce=nonce)
            return cipher.decrypt(ciphertext).decode('utf-8', errors='replace')
            
        return None
    except (json.JSONDecodeError, ValueError, KeyError, TypeError, UnicodeDecodeError):
        # ValueError from unpad means wrong key
        return None