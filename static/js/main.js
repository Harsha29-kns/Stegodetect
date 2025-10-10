document.addEventListener('DOMContentLoaded', function () {
    // Theme Toggle
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        const preferred = localStorage.getItem('theme') || 'auto';
        applyTheme(preferred);
        themeToggle.addEventListener('click', () => {
            const current = localStorage.getItem('theme') || 'auto';
            const next = current === 'dark' ? 'light' : (current === 'light' ? 'auto' : 'dark');
            localStorage.setItem('theme', next);
            applyTheme(next);
            showToast(`Theme: ${next}`);
        });
    }

    function applyTheme(mode){
        if (mode === 'dark') {
            document.documentElement.style.colorScheme = 'dark';
        } else if (mode === 'light') {
            document.documentElement.style.colorScheme = 'light';
        } else {
            document.documentElement.style.colorScheme = 'light dark';
        }
    }
    // --- Drag and Drop Logic ---
    function setupDropZone(dropZoneId, fileInputId, fileListId) {
        const dropZone = document.getElementById(dropZoneId);
        const fileInput = document.getElementById(fileInputId);
        const fileList = document.getElementById(fileListId);

        if (!dropZone || !fileInput || !fileList) return;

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
            list.className = 'list-unstyled mb-0';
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
    const musicGenerateForm = document.getElementById('music-generate-form');
    const musicEncodeForm = document.getElementById('music-encode-form');
    const resultsArea = document.getElementById('results-area');
    const resultsContent = document.getElementById('results-content');
    const loadingIndicator = document.getElementById('loading-indicator');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    let progressInterval;

    encodeForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        startProgress("Encoding...");

        const activeTab = document.querySelector('#nav-tab .nav-link.active');
        if (activeTab.id === 'nav-text-tab') {
            formData.delete('secret_file');
        } else {
            formData.delete('secret_text');
        }

        try {
            const response = await fetch('/encode', { method: 'POST', body: formData });
            completeProgress();
            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.error || 'An unknown error occurred.');
            }
            const result = await response.json();
            displayEncodeResult(result);
        } catch (error) {
            completeProgress();
            displayError(error.message);
        }
    });

    decodeForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const formData = new FormData(this);
        startProgress("Analyzing...");

        try {
            const response = await fetch('/decode', { method: 'POST', body: formData });
            if (!response.ok) {
                // Try to parse JSON error, but fall back to status text
                try {
                    const result = await response.json();
                    throw new Error(result.error || `Request failed (${response.status})`);
                } catch (_) {
                    throw new Error(`Request failed (${response.status})`);
                }
            }
            // Attempt to parse JSON safely
            let result;
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                result = await response.json();
            } else {
                const text = await response.text();
                try { result = JSON.parse(text); } catch { throw new Error('Unexpected response format'); }
            }
            displayDecodeResult(result);
        } catch (error) {
            displayError(error.message || 'Analysis failed');
        } finally {
            completeProgress();
        }
    });

    // --- Music: Generate WAV ---
    if (musicGenerateForm) {
        musicGenerateForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const duration = Number(document.getElementById('music-duration').value || 8);
            const tempo = Number(document.getElementById('music-tempo').value || 100);
            try {
                const res = await fetch(`/generate_audio?duration=${encodeURIComponent(duration)}&tempo=${encodeURIComponent(tempo)}`);
                if (!res.ok) throw new Error('Failed to generate audio');
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const name = `music_${Date.now()}.wav`;
                document.getElementById('music-generate-result').innerHTML = `
                    <audio controls src="${url}" class="w-100"></audio>
                    <div class="mt-2"><a class="btn btn-sm btn-outline-primary" href="${url}" download="${name}">Download WAV</a></div>
                `;
            } catch (err) {
                showToast(err.message || 'Audio generate failed', 'danger');
            }
        });
    }

    // --- Music: Encode (Audio Only) ---
    if (musicEncodeForm) {
        musicEncodeForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            const formData = new FormData();
            const fileInput = document.getElementById('music-file');
            if (fileInput.files.length === 0) return showToast('Please select a music file', 'danger');
            formData.append('files[]', fileInput.files[0]);
            formData.append('algorithm', document.getElementById('music-algorithm').value);
            formData.append('cipher', document.getElementById('music-cipher').value);
            formData.append('password', document.getElementById('music-password').value);

            // Tabs: prefer text if active else file
            const active = document.querySelector('#music-encode-form .nav-link.active');
            if (active && active.id === 'music-text-tab') {
                formData.append('secret_text', document.getElementById('music-secret-text').value);
            } else {
                const secFile = document.getElementById('music-secret-file');
                if (secFile.files.length) formData.append('secret_file', secFile.files[0]);
            }

            try {
                const response = await fetch('/encode', { method: 'POST', body: formData });
                if (!response.ok) {
                    const res = await response.json().catch(()=>({error:'Request failed'}));
                    throw new Error(res.error || 'Music encode failed');
                }
                const result = await response.json();
                document.getElementById('music-encode-result').innerHTML = `
                    <div class="alert alert-success">
                        <h6>Music Encoding Successful</h6>
                        <a href="${result.download_url}" class="btn btn-sm btn-primary" download>Download Stego Audio</a>
                    </div>`;
                showToast('Music encoded');
            } catch (err) {
                showToast(err.message || 'Music encode failed', 'danger');
            }
        });
    }
    
    // --- Display & Progress Logic ---
    function startProgress(actionText = "Processing...") {
        resultsArea.style.display = 'block';
        loadingIndicator.style.display = 'block';
        resultsContent.innerHTML = '';
        let width = 0;
        clearInterval(progressInterval);
        progressInterval = setInterval(() => {
            width += 1;
            if (width >= 99) {
                clearInterval(progressInterval);
            }
            const percent = Math.round(width);
            progressBar.style.width = percent + '%';
            progressBar.setAttribute('aria-valuenow', percent);
            progressText.textContent = `${actionText} ${percent}%`;
        }, 50);
    }

    function completeProgress() {
        clearInterval(progressInterval);
        progressBar.style.width = '100%';
        progressBar.setAttribute('aria-valuenow', 100);
        progressText.textContent = "Complete: 100%";
        setTimeout(() => {
            loadingIndicator.style.display = 'none';
        }, 500);
    }

    function displayError(message) {
        resultsContent.innerHTML = `<div class="alert alert-danger mt-4">${message}</div>`;
        showToast(message, 'danger');
    }

    function displayEncodeResult(result) {
        resultsContent.innerHTML = `
            <div class="alert alert-success">
                <h4>Encoding Successful!</h4>
                <p>Your compressed and encrypted payload has been hidden.</p>
                <a href="${result.download_url}" class="btn btn-primary" download>Download Results</a>
            </div>
        `;
    }

    function displayDecodeResult(report) {
        let reportHtml = '<h2>Analysis Report</h2>';
        for (const filename in report) {
            const fileReport = report[filename];
            const findings = fileReport.findings;
            const chi = fileReport.steganalysis.chi_square || {}; // Ensure chi is an object
            const ai = fileReport.ai || {};

            // --- THIS IS THE FIX ---
            // It correctly builds the steganalysis part of the report, even if there was an error.
            let steganalysisHtml = '';
            if (chi.error) {
                steganalysisHtml = `<p class="text-danger"><strong>Chi-Square Test Error:</strong> ${escapeHtml(chi.error)}</p>`;
            } else {
                const suspicion = chi.suspicion || 'N/A';
                const suspicionClass = suspicion === 'High' ? 'text-danger fw-bold' : (suspicion === 'Low' ? 'text-success' : '');
                steganalysisHtml = `
                    <p><strong>Chi-Square Test (LSB):</strong> <span class="${suspicionClass}">${suspicion} Suspicion</span></p>
                    <p class="small text-muted" title="${chi.details || ''}">P-Value: ${chi.p_value || 'N/A'}</p>
                `;
            }
            // --- END OF FIX ---

            const badgeClass = findings.status === 'Success' ? 'bg-success' : 'bg-secondary';
            let aiHtml = '';
            if (ai.error) {
                aiHtml = `<p class="text-danger"><strong>AI Analysis Error:</strong> ${escapeHtml(ai.error)}</p>`;
            } else if (ai.level) {
                const lvl = escapeHtml(ai.level);
                aiHtml = `
                    <p><strong>AI Suspicion:</strong> <span class="badge ${lvl==='High'?'bg-danger':(lvl==='Medium'?'bg-warning text-dark':'bg-success')}">${lvl}</span>
                    ${ai.score !== undefined ? `&nbsp;<span class="text-muted small">(${ai.score}/100)</span>` : ''}</p>
                    ${Array.isArray(ai.reasons) && ai.reasons.length ? `<ul>${ai.reasons.map(r=>`<li>${escapeHtml(r)}</li>`).join('')}</ul>` : '<p class="small text-muted">No dominant reasons</p>'}
                    <details><summary>Show features</summary>
                        <table class="table table-sm table-bordered"><thead><tr><th>Feature</th><th>Value</th></tr></thead><tbody>
                        ${ai.features ? Object.entries(ai.features).map(([k,v])=>`<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(String(v))}</td></tr>`).join('') : ''}
                        </tbody></table>
                    </details>
                `;
            }
            
            // Add audio-specific analysis
            let audioHtml = '';
            if (fileReport.spectrogram) {
                audioHtml = `
                    <div class="mt-3">
                        <h6>Audio Spectrogram</h6>
                        <img src="data:image/png;base64,${fileReport.spectrogram}" class="img-fluid" alt="Audio Spectrogram">
                    </div>
                `;
            }
            
            let dataHtml = '';
            if (findings.status === 'Success') {
                if (findings.meta.type === 'text') {
                    dataHtml = `<p><strong>Extracted Data:</strong></p><pre class="bg-dark text-white p-2 rounded">${escapeHtml(findings.data)}</pre>`;
                } else {
                    const byteCharacters = atob(findings.data);
                    const byteNumbers = new Array(byteCharacters.length);
                    for (let i = 0; i < byteCharacters.length; i++) {
                        byteNumbers[i] = byteCharacters.charCodeAt(i);
                    }
                    const byteArray = new Uint8Array(byteNumbers);
                    const blob = new Blob([byteArray]);
                    const url = URL.createObjectURL(blob);
                    
                    dataHtml = `<p><strong>Extracted File:</strong></p>
                                <a href="${url}" download="${escapeHtml(findings.meta.filename || 'recovered-file')}" class="btn btn-sm btn-outline-primary">
                                    Download ${escapeHtml(findings.meta.filename || 'recovered-file')}
                                </a>`;
                }
            } else {
                const alertClass = (chi.suspicion === 'High') ? 'alert-warning' : 'alert-info';
                dataHtml = `<div class="alert ${alertClass}">${findings.message}</div>`;
            }

            reportHtml += `
                <div class="card mb-4">
                    <div class="card-header"><h4>File: ${filename}</h4></div>
                    <div class="card-body">
                        <div class="row">
                            <div class="col-md-7">
                                <h5><span class="badge ${badgeClass}">${findings.status}</span> Decoding Result</h5>
                                <hr>
                                ${findings.status === 'Success' ? `
                                    <p><strong>Algorithm:</strong> ${findings.algorithm}</p>
                                    <p><strong>Cipher:</strong> ${findings.cipher}</p>
                                    <p><strong>Password Found:</strong> <span class="text-success fw-bold">${findings.password}</span></p>
                                    ${dataHtml}
                                ` : dataHtml}
                            </div>
                            <div class="col-md-5">
                                <h5>🕵️ Steganalysis</h5>
                                <hr>
                                ${steganalysisHtml}
                                <hr>
                                ${aiHtml}
                                ${audioHtml}
                                <div class="mt-3">
                                    <button class="btn btn-outline-secondary btn-sm" onclick='downloadReport(${JSON.stringify(filename)}, ${JSON.stringify(fileReport)})'>Download Report</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
        resultsContent.innerHTML = reportHtml;
    }

    window.downloadReport = async function(filename, fileReport) {
        try {
            const response = await fetch('/report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename, report: fileReport })
            });
            if (!response.ok) {
                const res = await response.json();
                throw new Error(res.error || 'Failed to generate report');
            }
            const res = await response.json();
            const a = document.createElement('a');
            a.href = res.download_url;
            a.download = '';
            a.click();
            showToast('Report generated');
        } catch (e) {
            displayError(e.message);
        }
    }

    function showToast(message, variant = 'primary'){
        const container = document.getElementById('toast-container');
        if (!container) return;
        const el = document.createElement('div');
        el.className = 'toast align-items-center border-0 show mt-2';
        el.setAttribute('role', 'alert');
        el.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">${escapeHtml(message)}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>`;
        container.appendChild(el);
        setTimeout(() => el.remove(), 3000);
    }

    function escapeHtml(text) {
        if (typeof text !== 'string') return '';
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
});