from abc import ABC, abstractmethod

class BaseSteganography(ABC):
    """Abstract base class for all steganography algorithms."""
    
    @abstractmethod
    def hide(self, input_path: str, payload: str, output_path: str):
        """Hides a payload within an input file and saves it to the output file."""
        pass

    @abstractmethod
    def unhide(self, input_path: str) -> str | None:
        """Extracts a payload from a steganographic file."""
        pass