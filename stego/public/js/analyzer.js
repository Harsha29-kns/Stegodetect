// UPDATED FILE

// UI Logic to toggle between manual and wordlist inputs
document.querySelectorAll('input[name="decodeMethod"]').forEach(radio => {
    radio.addEventListener('change', function() {
        const isManual = this.value === 'manual';
        document.getElementById('manual-section').style.display = isManual ? 'block' : 'none';
        document.getElementById('wordlist-section').style.display = isManual ? 'none' : 'block';
        // Clear inputs when switching
        document.getElementById('password').value = '';
        document.getElementById('wordlist').value = '';
    });
});


// Form submission logic
document.getElementById('decode-form').addEventListener('submit', async function(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);
    const resultDiv = document.getElementById('result');

    resultDiv.innerHTML = 'Analyzing... This may take a moment. ⏳';
    resultDiv.className = 'result-box'; // Reset styling

    // We don't need to specify the fileType anymore for this example
    const apiEndpoint = `/api/decode/image`;

    try {
        const response = await fetch(apiEndpoint, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            // Handle specific error from wordlist failure
            throw result;
        }
        
        // --- Display Success and Report ---
        let reportHtml = '<h3>Steganalysis Report</h3>';
        if (result.detectionReport) {
            const report = result.detectionReport;
            reportHtml += `<p><strong>Predicted Algorithm:</strong> ${report.algorithm}<br>
                           <strong>Confidence:</strong> ${report.confidence}<br>
                           <strong>Details:</strong> ${report.details}</p>`;
        } else {
            reportHtml += '<p>No specific algorithm detected.</p>';
        }

        let messageHtml = `<h3>✅ Extraction Successful!</h3>`;
        if (result.password) {
            messageHtml += `<p><strong>Password Found:</strong> ${result.password}</p>`;
        }
        messageHtml += `<p><strong>Message:</strong> ${result.message}</p>`;

        resultDiv.innerHTML = reportHtml + messageHtml;
        resultDiv.classList.add('success');


    } catch (error) {
        // --- Display Error and Report ---
        let reportHtml = '<h3>Steganalysis Report</h3>';
        if (error.detectionReport) {
            const report = error.detectionReport;
             reportHtml += `<p><strong>Predicted Algorithm:</strong> ${report.algorithm}<br>
                           <strong>Confidence:</strong> ${report.confidence}<br>
                           <strong>Details:</strong> ${report.details}</p>`;
        } else {
             reportHtml += '<p>Analysis could not be completed.</p>';
        }

        const errorHtml = `<h3>❌ Error</h3><p>${error.error || 'An unknown error occurred.'}</p>`;

        resultDiv.innerHTML = reportHtml + errorHtml;
        resultDiv.classList.add('error');
    }
});