// Main JavaScript file for PDFTools Pro

// Global variables
let currentFile = null;
let currentTool = 'select';
let annotations = [];
let pdfDocument = null;
let currentPage = 1;
let totalPages = 1;
let scale = 1.0;

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    initializeTooltips();
    initializeProgressBars();
});

// Event Listeners
function initializeEventListeners() {
    // File upload handling
    const uploadZones = document.querySelectorAll('.upload-zone');
    uploadZones.forEach(zone => {
        zone.addEventListener('dragover', handleDragOver);
        zone.addEventListener('drop', handleDrop);
        zone.addEventListener('dragleave', handleDragLeave);
        zone.addEventListener('click', () => {
            const fileInput = zone.querySelector('input[type="file"]');
            if (fileInput) fileInput.click();
        });
    });

    // Form submissions
    const forms = document.querySelectorAll('form[data-ajax="true"]');
    forms.forEach(form => {
        form.addEventListener('submit', handleAjaxForm);
    });

    // PDF viewer tools
    const toolButtons = document.querySelectorAll('.tool-btn');
    toolButtons.forEach(btn => {
        btn.addEventListener('click', handleToolSelect);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

// Drag and Drop Handling
function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    const zone = e.currentTarget;
    zone.classList.remove('dragover');
    
    const files = Array.from(e.dataTransfer.files);
    const pdfFiles = files.filter(file => file.type === 'application/pdf');
    
    if (pdfFiles.length > 0) {
        handleFileUpload(pdfFiles);
    } else {
        showToast('Please upload only PDF files', 'error');
    }
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('dragover');
}

// File Upload
function handleFileUpload(files) {
    const formData = new FormData();
    
    files.forEach((file, index) => {
        formData.append(`file_${index}`, file);
    });
    
    showProgress('Uploading files...', 0);
    
    fetch('/api/upload', {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': getCSRFToken()
        }
    })
    .then(response => response.json())
    .then(data => {
        hideProgress();
        if (data.success) {
            showToast(`${files.length} file(s) uploaded successfully`, 'success');
            setTimeout(() => location.reload(), 1000);
        } else {
            showToast(data.message || 'Upload failed', 'error');
        }
    })
    .catch(error => {
        hideProgress();
        console.error('Upload error:', error);
        showToast('Upload failed', 'error');
    });
}

// AJAX Form Handling
function handleAjaxForm(e) {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button[type="submit"]');
    
    // Disable submit button
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner"></span> Processing...';
    }
    
    fetch(form.action, {
        method: form.method,
        body: formData,
        headers: {
            'X-CSRFToken': getCSRFToken()
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showToast(data.message || 'Operation completed successfully', 'success');
            if (data.redirect) {
                setTimeout(() => window.location.href = data.redirect, 1000);
            }
        } else {
            showToast(data.message || 'Operation failed', 'error');
        }
    })
    .catch(error => {
        console.error('Form error:', error);
        showToast('Operation failed', 'error');
    })
    .finally(() => {
        // Re-enable submit button
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = submitBtn.dataset.originalText || 'Submit';
        }
    });
}

// PDF Viewer Functions
function loadPDF(fileId) {
    showProgress('Loading PDF...', 0);
    
    fetch(`/api/files/${fileId}/content`)
    .then(response => response.arrayBuffer())
    .then(data => {
        return pdfjsLib.getDocument({data: data}).promise;
    })
    .then(pdf => {
        pdfDocument = pdf;
        totalPages = pdf.numPages;
        currentPage = 1;
        renderPage(currentPage);
        updatePageControls();
        hideProgress();
    })
    .catch(error => {
        console.error('PDF loading error:', error);
        showToast('Failed to load PDF', 'error');
        hideProgress();
    });
}

function renderPage(pageNum) {
    if (!pdfDocument) return;
    
    const canvas = document.getElementById('pdfCanvas');
    const ctx = canvas.getContext('2d');
    
    pdfDocument.getPage(pageNum).then(page => {
        const viewport = page.getViewport({scale: scale});
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        const renderContext = {
            canvasContext: ctx,
            viewport: viewport
        };
        
        page.render(renderContext).promise.then(() => {
            renderAnnotations(pageNum);
        });
    });
}

function renderAnnotations(pageNum) {
    const canvas = document.getElementById('pdfCanvas');
    const container = canvas.parentElement;
    
    // Clear existing annotations
    container.querySelectorAll('.annotation').forEach(el => el.remove());
    
    // Render annotations for current page
    annotations.filter(ann => ann.page_number === pageNum).forEach(annotation => {
        const div = document.createElement('div');
        div.className = 'annotation';
        div.style.left = annotation.position.x + 'px';
        div.style.top = annotation.position.y + 'px';
        div.style.width = annotation.position.width + 'px';
        div.style.height = annotation.position.height + 'px';
        
        if (annotation.content) {
            div.title = annotation.content;
        }
        
        div.addEventListener('click', () => editAnnotation(annotation));
        container.appendChild(div);
    });
}

// Tool Selection
function handleToolSelect(e) {
    const tool = e.currentTarget.dataset.tool;
    if (!tool) return;
    
    // Update active tool
    document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active'));
    e.currentTarget.classList.add('active');
    currentTool = tool;
    
    // Update cursor
    const canvas = document.getElementById('pdfCanvas');
    if (canvas) {
        canvas.style.cursor = getCursorForTool(tool);
    }
}

function getCursorForTool(tool) {
    switch (tool) {
        case 'select': return 'default';
        case 'text': return 'text';
        case 'highlight': return 'crosshair';
        case 'note': return 'crosshair';
        case 'signature': return 'crosshair';
        default: return 'default';
    }
}

// Annotation Management
function addAnnotation(x, y, width, height, type, content) {
    const annotation = {
        id: generateId(),
        file_id: currentFile,
        page_number: currentPage,
        type: type,
        content: content,
        position: { x, y, width, height },
        style: { color: '#007bff', fontSize: 12 }
    };
    
    // Save to server
    fetch('/api/annotations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken()
        },
        body: JSON.stringify(annotation)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            annotations.push(data.annotation);
            renderAnnotations(currentPage);
            showToast('Annotation added', 'success');
        }
    })
    .catch(error => {
        console.error('Annotation error:', error);
        showToast('Failed to add annotation', 'error');
    });
}

function editAnnotation(annotation) {
    const modal = document.getElementById('annotationModal');
    if (!modal) return;
    
    // Populate modal with annotation data
    document.getElementById('annotationContent').value = annotation.content || '';
    document.getElementById('annotationType').value = annotation.type;
    
    // Show modal
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();
}

// Progress and Toast Functions
function showProgress(message, percent) {
    const progressModal = document.getElementById('progressModal');
    const progressBar = document.getElementById('progressBar');
    const progressMessage = document.getElementById('progressMessage');
    
    if (progressModal && progressBar && progressMessage) {
        progressMessage.textContent = message;
        progressBar.style.width = percent + '%';
        progressBar.setAttribute('aria-valuenow', percent);
        
        const modal = new bootstrap.Modal(progressModal);
        modal.show();
    }
}

function hideProgress() {
    const progressModal = document.getElementById('progressModal');
    if (progressModal) {
        const modal = bootstrap.Modal.getInstance(progressModal);
        if (modal) modal.hide();
    }
}

function showToast(message, type = 'info') {
    // Create toast element
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'} border-0`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                <i class="fas fa-${type === 'error' ? 'exclamation-triangle' : type === 'success' ? 'check-circle' : 'info-circle'} me-2"></i>
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    const bsToast = new bootstrap.Toast(toast, { delay: 5000 });
    bsToast.show();
    
    // Remove toast after it's hidden
    toast.addEventListener('hidden.bs.toast', () => {
        toast.remove();
    });
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

// Utility Functions
function getCSRFToken() {
    const token = document.querySelector('meta[name="csrf-token"]');
    return token ? token.getAttribute('content') : '';
}

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
}

// Keyboard Shortcuts
function handleKeyboardShortcuts(e) {
    if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
            case 's':
                e.preventDefault();
                saveDocument();
                break;
            case 'z':
                e.preventDefault();
                if (e.shiftKey) {
                    redo();
                } else {
                    undo();
                }
                break;
            case '=':
            case '+':
                e.preventDefault();
                zoomIn();
                break;
            case '-':
                e.preventDefault();
                zoomOut();
                break;
        }
    }
    
    // Page navigation
    switch (e.key) {
        case 'ArrowLeft':
            if (e.altKey) {
                e.preventDefault();
                previousPage();
            }
            break;
        case 'ArrowRight':
            if (e.altKey) {
                e.preventDefault();
                nextPage();
            }
            break;
    }
}

// Page Navigation
function previousPage() {
    if (currentPage > 1) {
        currentPage--;
        renderPage(currentPage);
        updatePageControls();
    }
}

function nextPage() {
    if (currentPage < totalPages) {
        currentPage++;
        renderPage(currentPage);
        updatePageControls();
    }
}

function updatePageControls() {
    const pageInput = document.getElementById('currentPageInput');
    const totalPagesSpan = document.getElementById('totalPages');
    const prevBtn = document.getElementById('prevPageBtn');
    const nextBtn = document.getElementById('nextPageBtn');
    
    if (pageInput) pageInput.value = currentPage;
    if (totalPagesSpan) totalPagesSpan.textContent = totalPages;
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
}

// Zoom Functions
function zoomIn() {
    scale = Math.min(scale * 1.2, 3.0);
    renderPage(currentPage);
    updateZoomControls();
}

function zoomOut() {
    scale = Math.max(scale / 1.2, 0.5);
    renderPage(currentPage);
    updateZoomControls();
}

function resetZoom() {
    scale = 1.0;
    renderPage(currentPage);
    updateZoomControls();
}

function updateZoomControls() {
    const zoomDisplay = document.getElementById('zoomDisplay');
    if (zoomDisplay) {
        zoomDisplay.textContent = Math.round(scale * 100) + '%';
    }
}

// Document Operations
function saveDocument() {
    if (!currentFile) return;
    
    showProgress('Saving document...', 0);
    
    const saveData = {
        file_id: currentFile,
        annotations: annotations
    };
    
    fetch('/api/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken()
        },
        body: JSON.stringify(saveData)
    })
    .then(response => response.json())
    .then(data => {
        hideProgress();
        if (data.success) {
            showToast('Document saved successfully', 'success');
        } else {
            showToast('Failed to save document', 'error');
        }
    })
    .catch(error => {
        hideProgress();
        console.error('Save error:', error);
        showToast('Failed to save document', 'error');
    });
}

// Initialize tooltips
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Initialize progress bars
function initializeProgressBars() {
    const progressBars = document.querySelectorAll('.progress-bar[data-animate="true"]');
    progressBars.forEach(bar => {
        const value = bar.getAttribute('aria-valuenow');
        setTimeout(() => {
            bar.style.width = value + '%';
        }, 500);
    });
}

// File conversion function
function convertFile(fileId, format) {
    showProgress('Converting file...', 0);
    
    fetch('/api/convert', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken()
        },
        body: JSON.stringify({
            file_id: fileId,
            output_format: format
        })
    })
    .then(response => response.json())
    .then(data => {
        hideProgress();
        if (data.success) {
            showToast('Conversion started successfully', 'success');
            // Poll for completion
            pollTaskStatus(data.task_id);
        } else {
            showToast(data.message || 'Conversion failed', 'error');
        }
    })
    .catch(error => {
        hideProgress();
        console.error('Conversion error:', error);
        showToast('Conversion failed', 'error');
    });
}

// Poll task status
function pollTaskStatus(taskId) {
    const pollInterval = setInterval(() => {
        fetch(`/api/tasks/${taskId}/status`)
        .then(response => response.json())
        .then(data => {
            if (data.status === 'completed') {
                clearInterval(pollInterval);
                showToast('Task completed successfully', 'success');
                location.reload();
            } else if (data.status === 'failed') {
                clearInterval(pollInterval);
                showToast('Task failed: ' + (data.error_message || 'Unknown error'), 'error');
            }
            // Update progress if available
            if (data.progress !== undefined) {
                updateTaskProgress(data.progress);
            }
        })
        .catch(error => {
            console.error('Polling error:', error);
            clearInterval(pollInterval);
        });
    }, 2000);
}

function updateTaskProgress(progress) {
    const progressBar = document.getElementById('taskProgressBar');
    if (progressBar) {
        progressBar.style.width = progress + '%';
        progressBar.setAttribute('aria-valuenow', progress);
    }
}