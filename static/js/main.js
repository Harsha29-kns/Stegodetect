document.addEventListener('DOMContentLoaded', function () {
    // --- Drag and Drop Logic ---
    function setupDropZone(dropZoneId, fileInputId, fileListId) {
        const dropZone = document.getElementById(dropZoneId);
        const fileInput = document.getElementById(fileInputId);
        const fileList = document.getElementById(fileListId);

        dropZone.addEventListener('click', () => fileInput.click());
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });
        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            fileInput.files = e.dataTransfer.files;
            updateFileList(fileInput, fileList);
        });
        fileInput.addEventListener('change', () => {
            updateFileList(fileInput, fileList);
        });
    }

    function updateFileList(fileInput, fileList) {
        fileList.innerHTML = '';
        if (fileInput.files.length > 0) {
            const list = document.createElement('ul');
            list.className = 'list-unstyled';
            for (const file of fileInput.files) {
                const item = document.createElement('li');
                item.className = 'small text-muted';
                item.textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
                list.appendChild(item);
            }
            fileList.appendChild(list);
        }
    }

    setupDropZone('encode-drop-zone', 'encode-files', 'encode-file-list');
    setupDropZone('decode-drop-zone', 'decode-files', 'decode-file-list');

    // --- Form Submission Logic ---
    const encodeForm = document.getElementById('encode-form');
    const decodeForm = document.getElementById('decode-form');
    const resultsArea = document.getElementById('results-area');
    const resultsContent = document.getElementById('results-content');
    const loadingSpinner = document.getElementById('loading-spinner');

    encodeForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        showLoading();
        
        try {
            const response = await fetch('/encode', { method: 'POST', body: formData });
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'An unknown error occurred.');
            }
            
            displayEncodeResult(result);
        } catch (error) {
            displayError(error.message);
        }
    });

    decodeForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        showLoading();

        try {
            const response = await fetch('/decode', { method: 'POST', body: formData });
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.error || 'An unknown error occurred.');
            }
            
            displayDecodeResult(result);
        } catch (error) {
            displayError(error.message);
        }
    });
    
    // --- Display Logic ---
    function showLoading() {
        resultsArea.style.display = 'block';
        loadingSpinner.style.display = 'flex';
        resultsContent.innerHTML = '';
    }

    function hideLoading() {
        loadingSpinner.style.display = 'none';
    }

    function displayError(message) {
        hideLoading();
        resultsContent.innerHTML = `<div class="alert alert-danger">${message}</div>`;
    }

    function displayEncodeResult(result) {
        hideLoading();
        resultsContent.innerHTML = `
            <div class="alert alert-success">
                <h4>Encoding Successful!</h4>
                <p>Your file(s) are ready for download.</p>
                <a href="${result.download_url}" class="btn btn-success" download>Download Results</a>
            </div>
        `;
    }

    function displayDecodeResult(report) {
        hideLoading(); // This is the key step to hide the main spinner
        let reportHtml = '<h2>Analysis Report</h2>';
        for (const filename in report) {
            const fileReport = report[filename];
            const findings = fileReport.findings;
            const chi = fileReport.steganalysis.chi_square;
            
            const badgeClass = findings.status === 'Success' ? 'bg-success' : 'bg-warning text-dark';
            const suspicionClass = chi.suspicion === 'High' ? 'text-danger fw-bold' : 'text-success';

            // This section correctly generates the report without adding an extra spinner
            reportHtml += `
                <div class="card mb-4">
                    <div class="card-header"><h4>File: ${filename}</h4></div>
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-6">
                                <h5><span class="badge ${badgeClass}">${findings.status}</span> Decoding Result</h5>
                                <hr>
                                ${findings.status === 'Success' ? `
                                    <p><strong>Algorithm:</strong> ${findings.algorithm}</p>
                                    <p><strong>Cipher:</strong> ${findings.cipher}</p>
                                    <p><strong>Password Found:</strong> <span class="text-danger fw-bold">${findings.password}</span></p>
                                    <p><strong>Extracted Data:</strong></p>
                                    <pre>${escapeHtml(findings.data)}</pre>
                                ` : `<p>${findings.message}</p>`}
                            </div>
                            <div class="col-md-6">
                                <h5>🕵️ Steganalysis</h5>
                                <hr>
                                <p><strong>Chi-Square Test (LSB):</strong> <span class="${suspicionClass}">${chi.suspicion} Suspicion</span></p>
                                <p class="small text-muted" title="${chi.details}">P-Value: ${chi.p_value}</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
        resultsContent.innerHTML = reportHtml;
    }

    function escapeHtml(text) {
        // A null or undefined check in case findings.data is empty
        if (!text) {
            return '';
        }
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
});