/* ==========================================================================
   CONTACT SECTION PAYLOAD UPLOAD & DISPATCH TRANSMISSION ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --- Custom Holographic Dropdown Selector ---
  const subjectSelect = document.getElementById('form-subject-select');
  const selectTrigger = document.getElementById('select-trigger');
  const selectOptionsList = document.getElementById('select-options-list');
  const optionItems = selectOptionsList ? selectOptionsList.querySelectorAll('li') : [];
  const hiddenSubjectInput = document.getElementById('form-subject');
  const subjectOtherWrapper = document.getElementById('subject-other-wrapper');
  const subjectOtherInput = document.getElementById('form-subject-other');

  if (selectTrigger && selectOptionsList) {
    // Toggle dropdown
    selectTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      subjectSelect.classList.toggle('active');
    });

    // Handle option clicks
    optionItems.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = item.getAttribute('data-value');

        // Update trigger text
        const triggerText = selectTrigger.querySelector('.trigger-text');
        if (triggerText) triggerText.textContent = val;

        // Update selected class
        optionItems.forEach(opt => opt.classList.remove('selected'));
        item.classList.add('selected');

        // Set hidden input value
        if (hiddenSubjectInput) {
          hiddenSubjectInput.value = val;
          // Dispatch input event for validation
          hiddenSubjectInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // Close dropdown
        subjectSelect.classList.remove('active');

        // Conditional text input check
        if (val === 'Other') {
          if (subjectOtherWrapper) {
            subjectOtherWrapper.classList.remove('hidden');
            if (subjectOtherInput) {
              subjectOtherInput.required = true;
              subjectOtherInput.focus();
            }
          }
        } else {
          if (subjectOtherWrapper) {
            subjectOtherWrapper.classList.add('hidden');
            if (subjectOtherInput) {
              subjectOtherInput.required = false;
              subjectOtherInput.value = '';
            }
          }
        }
      });
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
      if (subjectSelect) subjectSelect.classList.remove('active');
    });
  }

  // --- Upload Terminal Dropzone and File Management ---
  const dropzone = document.getElementById('payload-upload-zone');
  const fileInput = document.getElementById('file-uploader');
  const fileQueue = document.getElementById('upload-files-queue');

  let queuedFilesList = [];

  if (dropzone && fileInput && fileQueue) {
    // Drag and drop border highlights
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
      }, false);
    });

    // Drop event listener
    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      handleSelectedFiles(files);
    });

    // Input change event listener
    fileInput.addEventListener('change', (e) => {
      const files = e.target.files;
      handleSelectedFiles(files);
    });

    function formatBytes(bytes, decimals = 2) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const dm = decimals < 0 ? 0 : decimals;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }

    function handleSelectedFiles(files) {
      const allowedExtensions = ['png', 'jpg', 'jpeg', 'pdf', 'zip'];
      const maxSizeBytes = 10 * 1024 * 1024; // 10MB

      Array.from(files).forEach((file) => {
        const fileExt = file.name.split('.').pop().toLowerCase();

        // Extension validation
        if (!allowedExtensions.includes(fileExt)) {
          alert(`File format not supported: ${file.name}. Only PNG, JPG, PDF, and ZIP payloads allowed.`);
          return;
        }

        // Size validation
        if (file.size > maxSizeBytes) {
          alert(`Payload file limit exceeded: ${file.name} is larger than 10MB.`);
          return;
        }

        // Duplicate validation
        if (queuedFilesList.some(f => f.name === file.name && f.size === file.size)) {
          return;
        }

        // Add to array
        queuedFilesList.push(file);

        // Create UI card
        createFilePreviewCard(file);
      });
    }

    function createFilePreviewCard(file) {
      const fileId = 'file_' + Math.random().toString(36).substr(2, 9);

      // Determine file icon
      let icon = '📄';
      const ext = file.name.split('.').pop().toLowerCase();
      if (['png', 'jpg', 'jpeg'].includes(ext)) {
        icon = '🖼️';
      } else if (ext === 'zip') {
        icon = '📦';
      }

      // Create element
      const card = document.createElement('div');
      card.className = 'file-preview-card';
      card.id = fileId;

      card.innerHTML = `
        <div class="file-preview-info">
          <span class="file-preview-icon">${icon}</span>
          <div class="file-preview-details">
            <span class="file-preview-name">${file.name}</span>
            <span class="file-preview-size">${formatBytes(file.size)}</span>
            <div class="file-upload-progress-container">
              <div class="file-upload-progress-bar" id="progress_${fileId}"></div>
            </div>
          </div>
        </div>
        <button type="button" class="btn-remove-file" aria-label="Remove file">✕</button>
      `;

      // Append to queue list
      fileQueue.appendChild(card);

      // Add remove handler
      const removeBtn = card.querySelector('.btn-remove-file');
      removeBtn.addEventListener('click', () => {
        // Remove from UI
        card.remove();
        // Remove from file list
        queuedFilesList = queuedFilesList.filter(f => f.name !== file.name || f.size !== file.size);
      });

      // Simulate premium quantum upload animation (0 to 100% over 800ms)
      const progressBar = card.querySelector(`#progress_${fileId}`);
      let width = 0;
      const interval = setInterval(() => {
        if (width >= 100) {
          clearInterval(interval);
          progressBar.style.backgroundColor = 'var(--accent-green)';
          progressBar.parentElement.style.opacity = '0.3'; // fade bar out
        } else {
          width += 5;
          progressBar.style.width = width + '%';
        }
      }, 40);
    }
  }

  // --- Connect Form Submit Transmission Logic ---
  const contactForm = document.getElementById('portfolio-contact-form');
  const statusMsg = document.getElementById('form-status-msg');

  if (contactForm && statusMsg) {
    contactForm.addEventListener('submit', (event) => {
      event.preventDefault(); // Intercept default dispatch

      // Reset statuses
      statusMsg.className = 'form-status-indicator';
      statusMsg.textContent = '';
      statusMsg.style.color = '';

      // Read values
      const nameVal = document.getElementById('form-name').value.trim();
      const emailVal = document.getElementById('form-email').value.trim();
      const phoneVal = document.getElementById('form-phone').value.trim();
      const subjectVal = document.getElementById('form-subject').value.trim();
      const subjectOtherVal = document.getElementById('form-subject-other').value.trim();
      const messageVal = document.getElementById('form-message').value.trim();

      // Validation check
      if (!nameVal || !emailVal || !subjectVal || !messageVal) {
        statusMsg.textContent = 'TRANSMISSION ERROR: REQUIRED PARAMETERS DEFICIENT.';
        statusMsg.classList.add('error');
        return;
      }

      if (subjectVal === 'Other' && !subjectOtherVal) {
        statusMsg.textContent = 'TRANSMISSION ERROR: CUSTOM SUBJECT NOT SPECIFIED.';
        statusMsg.classList.add('error');
        return;
      }

      // Display simulated terminal uploading status
      statusMsg.textContent = 'INITIALIZING SECURE QUANTUM DISPATCH TRANSMISSION...';
      statusMsg.classList.add('success');
      statusMsg.style.color = 'var(--text-muted)';

      const submitBtn = document.getElementById('btn-submit-transmission');
      const originalBtnHTML = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'DISPATCHING PAYLOAD... <span class="btn-glow-arrow">→</span>';

      // Construct FormData payload
      const formData = new FormData();
      formData.append('name', nameVal);
      formData.append('email', emailVal);
      formData.append('phone', phoneVal);
      formData.append('subject', subjectVal);
      formData.append('subject_other', subjectOtherVal);
      formData.append('message', messageVal);

      queuedFilesList.forEach(file => {
        formData.append('attachments', file);
      });

      // Initialize XMLHttp Request
      const xhr = new XMLHttpRequest();
      xhr.open('POST', 'http://localhost:5000/api/submissions', true);

      // Track upload progress
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          statusMsg.textContent = `TRANSMITTING SECURE PAYLOAD... ${percent}%`;

          // Update all file progress bars in queue
          document.querySelectorAll('.file-upload-progress-bar').forEach(bar => {
            bar.style.width = percent + '%';
            bar.style.backgroundColor = 'var(--accent-blue)';
            bar.parentElement.style.opacity = '1';
          });
        }
      });

      // Handle response completion
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText);
            if (response.success) {
              // Clear all inputs
              contactForm.reset();

              // Reset Custom Selector Trigger text
              const triggerText = document.getElementById('select-trigger').querySelector('.trigger-text');
              if (triggerText) triggerText.textContent = 'Select Subject directive...';

              // Clear Selected class in dropdown list
              const optionItemsList = document.getElementById('select-options-list').querySelectorAll('li');
              optionItemsList.forEach(opt => opt.classList.remove('selected'));

              // Hide the custom other input wrapper
              if (subjectOtherWrapper) {
                subjectOtherWrapper.classList.add('hidden');
                subjectOtherInput.required = false;
              }

              // Clear file upload deck
              if (fileQueue) fileQueue.innerHTML = '';
              queuedFilesList = [];

              // Display dispatch completion success indicator
              statusMsg.style.color = 'var(--accent-green)';
              statusMsg.textContent = `TRANSMISSION SECURED SUCCESSFUL. WELCOME, ${nameVal.toUpperCase()}. DIRECTIVE DISPATCHED.`;
              statusMsg.className = 'form-status-indicator success';

              submitBtn.disabled = false;
              submitBtn.innerHTML = 'TRANSMITTED SUCCESSFULLY ✓';
            } else {
              throw new Error(response.error || 'Unknown server uplink deficiency.');
            }
          } catch (err) {
            statusMsg.style.color = 'var(--accent-red)';
            statusMsg.textContent = `TRANSMISSION FAILURE: ${err.message}`;
            statusMsg.className = 'form-status-indicator error';
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'RE-INITIALIZE TRANSMISSION <span class="btn-glow-arrow">→</span>';
          }
        } else {
          statusMsg.style.color = 'var(--accent-red)';
          statusMsg.textContent = `TRANSMISSION FAILURE: Server responded with status ${xhr.status}`;
          statusMsg.className = 'form-status-indicator error';
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'RE-INITIALIZE TRANSMISSION <span class="btn-glow-arrow">→</span>';
        }

        // Reset submit button text state after 4 seconds
        setTimeout(() => {
          submitBtn.innerHTML = originalBtnHTML;
        }, 4000);
      };

      // Handle connection errors
      xhr.onerror = () => {
        statusMsg.style.color = 'var(--accent-red)';
        statusMsg.textContent = 'TRANSMISSION FAILURE: CONNECTION TO SERVER DEFICIENT.';
        statusMsg.className = 'form-status-indicator error';
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'RE-INITIALIZE TRANSMISSION <span class="btn-glow-arrow">→</span>';

        setTimeout(() => {
          submitBtn.innerHTML = originalBtnHTML;
        }, 4000);
      };

      // Send dispatch payload
      xhr.send(formData);
    });
  }
});
