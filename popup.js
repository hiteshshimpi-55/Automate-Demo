class PopupController {
  constructor() {
    this.isRecording = false;
    this.recordingStartTime = null;
    this.timerInterval = null;
    this.recordings = [];
    
    this.initializeElements();
    this.bindEvents();
    this.loadRecordings();
    this.updateUI();
  }
  
  initializeElements() {
    this.startBtn = document.getElementById('start-recording');
    this.stopBtn = document.getElementById('stop-recording');
    this.statusText = document.getElementById('status-text');
    this.timer = document.getElementById('timer');
    this.recordingStatus = document.getElementById('recording-status');
    this.recordingList = document.getElementById('recording-list');
    this.settingsBtn = document.getElementById('settings-btn');
    this.helpBtn = document.getElementById('help-btn');
    this.importBtn = document.getElementById('import-btn');
    this.importFile = document.getElementById('import-file');
  }
  
  bindEvents() {
    this.startBtn.addEventListener('click', () => this.startRecording());
    this.stopBtn.addEventListener('click', () => this.stopRecording());
    this.settingsBtn.addEventListener('click', () => this.openSettings());
    this.helpBtn.addEventListener('click', () => this.openHelp());
    this.importBtn.addEventListener('click', () => this.importFile.click());
    this.importFile.addEventListener('change', (e) => this.handleImport(e));
    
    // Use event delegation for dynamically created buttons
    this.recordingList.addEventListener('click', (e) => {
      if (e.target.classList.contains('play-btn')) {
        const recordingId = e.target.getAttribute('data-id');
        this.playRecording(recordingId);
      } else if (e.target.classList.contains('delete-btn')) {
        const recordingId = e.target.getAttribute('data-id');
        this.deleteRecording(recordingId);
      }
    });
  }
  
  async startRecording() {
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Inject content script if not already injected
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
      
      // Send start recording message to content script
      await chrome.tabs.sendMessage(tab.id, { action: 'startRecording' });
      
      this.isRecording = true;
      this.recordingStartTime = Date.now();
      this.startTimer();
      this.updateUI();
      
      // Store recording state
      await chrome.storage.local.set({ isRecording: true, recordingStartTime: this.recordingStartTime });
      
    } catch (error) {
      console.error('Failed to start recording:', error);
      this.showError('Failed to start recording. Please refresh the page and try again.');
    }
  }
  
  async stopRecording() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      console.log('Stopping recording on tab:', tab.id);
      
      // Send stop recording message to content script
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'stopRecording' });
      console.log('Stop recording response:', response);
      
      if (response && response.recording) {
        console.log('Recording data received, saving...');
        // Save the recording
        await this.saveRecording(response.recording);
      } else {
        console.error('No recording data received from content script');
        this.showError('No recording data received. Please try again.');
      }
      
      this.isRecording = false;
      this.recordingStartTime = null;
      this.stopTimer();
      this.updateUI();
      
      // Clear recording state
      await chrome.storage.local.remove(['isRecording', 'recordingStartTime']);
      
    } catch (error) {
      console.error('Failed to stop recording:', error);
      this.showError('Failed to stop recording. Please try again.');
    }
  }
  
  startTimer() {
    this.timerInterval = setInterval(() => {
      if (this.recordingStartTime) {
        const elapsed = Date.now() - this.recordingStartTime;
        const seconds = Math.floor(elapsed / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        
        const timeString = [
          hours.toString().padStart(2, '0'),
          (minutes % 60).toString().padStart(2, '0'),
          (seconds % 60).toString().padStart(2, '0')
        ].join(':');
        
        this.timer.textContent = timeString;
      }
    }, 1000);
  }
  
  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.timer.textContent = '00:00:00';
  }
  
  updateUI() {
    if (this.isRecording) {
      this.recordingStatus.className = 'recording-status recording-active';
      this.statusText.textContent = 'Recording...';
      this.timer.classList.remove('hidden');
      this.startBtn.classList.add('hidden');
      this.stopBtn.classList.remove('hidden');
    } else {
      this.recordingStatus.className = 'recording-status recording-inactive';
      this.statusText.textContent = 'Ready to Record';
      this.timer.classList.add('hidden');
      this.startBtn.classList.remove('hidden');
      this.stopBtn.classList.add('hidden');
    }
  }
  
  async loadRecordings() {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getRecordings'
      });
      
      if (response && response.success) {
        this.recordings = response.data || [];
        this.renderRecordings();
      } else {
        console.error('Failed to load recordings:', response?.error);
        this.recordings = [];
        this.renderRecordings();
      }
    } catch (error) {
      console.error('Failed to load recordings:', error);
      this.recordings = [];
      this.renderRecordings();
    }
  }
  
  async saveRecording(recording) {
    try {
      console.log('Saving recording in popup:', recording);
      
      // Use background script's saveRecording method
      const response = await chrome.runtime.sendMessage({
        action: 'saveRecording',
        recording: recording
      });
      
      console.log('Save recording response:', response);
      
      if (response && response.success) {
        console.log('Recording saved successfully, reloading...');
        // Reload recordings from storage
        await this.loadRecordings();
      } else {
        console.error('Failed to save recording:', response?.error);
        this.showError('Failed to save recording.');
      }
      
    } catch (error) {
      console.error('Failed to save recording:', error);
      this.showError('Failed to save recording.');
    }
  }
  
  renderRecordings() {
    if (this.recordings.length === 0) {
      this.recordingList.innerHTML = `
        <div class="recording-item">
          <div class="recording-info">
            <div class="recording-name">No recordings yet</div>
            <div class="recording-meta">Start recording to see your demos here</div>
          </div>
        </div>
      `;
      return;
    }
    
    this.recordingList.innerHTML = this.recordings.map(recording => `
      <div class="recording-item" data-id="${recording.id}">
        <div class="recording-info">
          <div class="recording-name">${recording.title}</div>
          <div class="recording-meta">
            ${recording.interactionCount} interactions • ${this.formatDuration(recording.duration)}
          </div>
        </div>
        <div class="recording-actions">
          <button class="btn btn-small btn-secondary play-btn" data-id="${recording.id}">Play</button>
          <button class="btn btn-small btn-secondary delete-btn" data-id="${recording.id}">Delete</button>
        </div>
      </div>
    `).join('');
  }
  
  formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }
  
  async playRecording(recordingId) {
    try {
      const recording = this.recordings.find(r => r.id === recordingId);
      if (!recording) return;
      
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Send replay message through background script
      const response = await chrome.runtime.sendMessage({
        action: 'replayRecording',
        recordingId: recordingId,
        tabId: tab.id
      });
      
      if (response && response.success) {
        // Close popup
        window.close();
      } else {
        this.showError('Failed to play recording. Please refresh the page and try again.');
      }
      
    } catch (error) {
      console.error('Failed to play recording:', error);
      this.showError('Failed to play recording. Please refresh the page and try again.');
    }
  }
  
  async deleteRecording(recordingId) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'deleteRecording',
        recordingId: recordingId
      });
      
      if (response && response.success) {
        // Reload recordings from storage
        await this.loadRecordings();
      } else {
        this.showError('Failed to delete recording.');
      }
    } catch (error) {
      console.error('Failed to delete recording:', error);
      this.showError('Failed to delete recording.');
    }
  }
  
  openSettings() {
    // TODO: Implement settings page
    console.log('Settings clicked');
  }
  
  openHelp() {
    // TODO: Implement help page
    console.log('Help clicked');
  }
  
  async handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      const recordingData = JSON.parse(text);
      
      console.log('Importing recording:', recordingData);
      
      // Send to background script for import
      const response = await chrome.runtime.sendMessage({
        action: 'importRecording',
        recordingData: recordingData
      });
      
      if (response && response.success) {
        console.log('Recording imported successfully');
        // Reload recordings
        await this.loadRecordings();
        this.showSuccess('Recording imported successfully!');
      } else {
        console.error('Failed to import recording:', response?.error);
        this.showError('Failed to import recording: ' + (response?.error || 'Unknown error'));
      }
      
    } catch (error) {
      console.error('Import error:', error);
      this.showError('Failed to import recording: Invalid file format');
    }
    
    // Reset file input
    event.target.value = '';
  }
  
  showError(message) {
    // Simple error display - could be enhanced with a proper notification system
    alert(message);
  }
  
  showSuccess(message) {
    // Simple success display - could be enhanced with a proper notification system
    alert(message);
  }
  
  async initialize() {
    // Check if recording is already in progress
    try {
      const result = await chrome.storage.local.get(['isRecording', 'recordingStartTime']);
      if (result.isRecording && result.recordingStartTime) {
        this.isRecording = true;
        this.recordingStartTime = result.recordingStartTime;
        this.startTimer();
        this.updateUI();
      }
    } catch (error) {
      console.error('Failed to initialize popup:', error);
    }
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.popupController = new PopupController();
  window.popupController.initialize();
});
