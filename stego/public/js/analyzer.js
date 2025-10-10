// UI Logic to toggle between manual and wordlist inputs
document.querySelectorAll('input[name="attackType"]').forEach(radio => {
    radio.addEventListener('change', function() {
        const isManual = this.value === 'manual';
        document.getElementById('manual-section').style.display = isManual ? 'block' : 'none';
        document.getElementById('wordlist-section').style.display = isManual ? 'none' : 'block';
        if (!isManual) {
             document.getElementById('password').value = ''; // Clear password field
        }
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

    // Determine the API endpoint based on the selected file type
    const fileType = formData.get('fileType');
    const apiEndpoint = `/api/decode/${fileType}`;

    try {
        const response = await fetch(apiEndpoint, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw result; // Throw the JSON error response from the server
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
        if (result.password) { // This will be true if wordlist attack was successful
            messageHtml += `<p><strong>Password Found:</strong> ${result.password}</p>`;
        }
        messageHtml += `<p><strong>Message:</strong></p><pre>${result.message}</pre>`;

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