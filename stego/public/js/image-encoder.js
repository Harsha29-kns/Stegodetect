document.getElementById('encode-form').addEventListener('submit', async function(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);
    const resultDiv = document.getElementById('result');

    resultDiv.textContent = 'Processing... Please wait.';

    try {
        const response = await fetch('/api/encode/image', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to generate image.');
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        
        resultDiv.innerHTML = '';
        const link = document.createElement('a');
        link.href = url;
        link.download = 'stego-image.png';
        link.textContent = 'Download Stego-Image';
        link.className = 'button';
        resultDiv.appendChild(link);

    } catch (error) {
        resultDiv.textContent = `Error: ${error.message}`;
        resultDiv.style.color = 'red';
    }
});