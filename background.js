// Background service worker for the Automate Demo Platform extension

class BackgroundService {
  constructor() {
    this.initialize();
  }
  
  initialize() {
    // Listen for extension installation
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === 'install') {
        this.handleInstall();
      } else if (details.reason === 'update') {
        this.handleUpdate(details.previousVersion);
      }
    });
    
    // Listen for messages from content scripts and popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });
    
    // Listen for tab updates
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdate(tabId, changeInfo, tab);
    });
    
    // Listen for tab removal
    chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
      this.handleTabRemoved(tabId, removeInfo);
    });
  }
  
  handleInstall() {
    console.log('Automate Demo Platform extension installed');
    
    // Set default storage values
    chrome.storage.local.set({
      recordings: [],
      settings: {
        recordingQuality: 'high',
        autoSave: true,
        maxRecordings: 50,
        enableAnalytics: true
      },
      version: chrome.runtime.getManifest().version
    });
    
    // Open welcome page (optional)
    // chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
  
  handleUpdate(previousVersion) {
    console.log(`Automate Demo Platform updated from ${previousVersion} to ${chrome.runtime.getManifest().version}`);
    
    // Handle any migration logic here
    this.migrateData(previousVersion);
  }
  
  async migrateData(previousVersion) {
    try {
      // Example migration logic
      const result = await chrome.storage.local.get(['recordings', 'settings']);
      
      // Migrate recordings if needed
      if (result.recordings) {
        const migratedRecordings = result.recordings.map(recording => {
          // Add any new fields or transform existing data
          return {
            ...recording,
            version: chrome.runtime.getManifest().version
          };
        });
        
        await chrome.storage.local.set({ recordings: migratedRecordings });
      }
      
      // Migrate settings if needed
      if (result.settings) {
        const defaultSettings = {
          recordingQuality: 'high',
          autoSave: true,
          maxRecordings: 50,
          enableAnalytics: true
        };
        
        const migratedSettings = { ...defaultSettings, ...result.settings };
        await chrome.storage.local.set({ settings: migratedSettings });
      }
      
    } catch (error) {
      console.error('Failed to migrate data:', error);
    }
  }
  
  handleMessage(message, sender, sendResponse) {
    switch (message.action) {
      case 'getRecordingState':
        this.getRecordingState(sendResponse);
        break;
        
      case 'updateRecordingState':
        this.updateRecordingState(message.data, sendResponse);
        break;
        
      case 'saveRecording':
        this.saveRecording(message.recording, sendResponse);
        break;
        
      case 'getRecordings':
        this.getRecordings(sendResponse);
        break;
        
      case 'deleteRecording':
        this.deleteRecording(message.recordingId, sendResponse);
        break;
        
      case 'getSettings':
        this.getSettings(sendResponse);
        break;
        
      case 'updateSettings':
        this.updateSettings(message.settings, sendResponse);
        break;
        
      case 'exportRecording':
        this.exportRecording(message.recordingId, sendResponse);
        break;
        
      case 'importRecording':
        this.importRecording(message.recordingData, sendResponse);
        break;
        
      case 'replayRecording':
        this.replayRecording(message.recordingId, message.tabId, sendResponse);
        break;
        
      default:
        console.warn('Unknown message action:', message.action);
        sendResponse({ success: false, error: 'Unknown action' });
    }
  }
  
  async getRecordingState(sendResponse) {
    try {
      const result = await chrome.storage.local.get(['isRecording', 'recordingStartTime', 'currentRecording']);
      sendResponse({
        success: true,
        data: {
          isRecording: result.isRecording || false,
          recordingStartTime: result.recordingStartTime || null,
          currentRecording: result.currentRecording || null
        }
      });
    } catch (error) {
      console.error('Failed to get recording state:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async updateRecordingState(data, sendResponse) {
    try {
      await chrome.storage.local.set({
        isRecording: data.isRecording,
        recordingStartTime: data.recordingStartTime,
        currentRecording: data.currentRecording
      });
      
      sendResponse({ success: true });
    } catch (error) {
      console.error('Failed to update recording state:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async saveRecording(recording, sendResponse) {
    try {
      console.log('Saving recording:', recording);
      
      // Get existing recordings
      const result = await chrome.storage.local.get(['recordings']);
      const recordings = result.recordings || [];
      console.log('Existing recordings count:', recordings.length);
      
      // Add new recording
      const recordingData = {
        id: Date.now().toString(),
        title: recording.metadata.title || `Demo ${recordings.length + 1}`,
        url: recording.metadata.url,
        timestamp: recording.metadata.timestamp,
        duration: recording.metadata.duration,
        interactionCount: recording.interactions.length,
        data: recording,
        created: Date.now()
      };
      
      recordings.unshift(recordingData);
      console.log('New recordings count:', recordings.length);
      
      // Enforce maximum recordings limit
      const settings = await this.getSettingsSync();
      const maxRecordings = settings.maxRecordings || 50;
      if (recordings.length > maxRecordings) {
        recordings.splice(maxRecordings);
      }
      
      // Save recordings
      await chrome.storage.local.set({ recordings });
      console.log('Recordings saved to storage successfully');
      
      // Clear current recording state
      await chrome.storage.local.remove(['isRecording', 'recordingStartTime', 'currentRecording']);
      
      sendResponse({ success: true, recordingId: recordingData.id });
      
    } catch (error) {
      console.error('Failed to save recording:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async getRecordings(sendResponse) {
    try {
      const result = await chrome.storage.local.get(['recordings']);
      const recordings = result.recordings || [];
      console.log('Retrieved recordings from storage:', recordings.length);
      sendResponse({
        success: true,
        data: recordings
      });
    } catch (error) {
      console.error('Failed to get recordings:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async deleteRecording(recordingId, sendResponse) {
    try {
      const result = await chrome.storage.local.get(['recordings']);
      const recordings = result.recordings || [];
      
      const filteredRecordings = recordings.filter(r => r.id !== recordingId);
      
      await chrome.storage.local.set({ recordings: filteredRecordings });
      
      sendResponse({ success: true });
      
    } catch (error) {
      console.error('Failed to delete recording:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async getSettings(sendResponse) {
    try {
      const result = await chrome.storage.local.get(['settings']);
      sendResponse({
        success: true,
        data: result.settings || {}
      });
    } catch (error) {
      console.error('Failed to get settings:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async getSettingsSync() {
    try {
      const result = await chrome.storage.local.get(['settings']);
      return result.settings || {};
    } catch (error) {
      console.error('Failed to get settings:', error);
      return {};
    }
  }
  
  async updateSettings(settings, sendResponse) {
    try {
      const currentSettings = await this.getSettingsSync();
      const updatedSettings = { ...currentSettings, ...settings };
      
      await chrome.storage.local.set({ settings: updatedSettings });
      
      sendResponse({ success: true });
      
    } catch (error) {
      console.error('Failed to update settings:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async exportRecording(recordingId, sendResponse) {
    try {
      const result = await chrome.storage.local.get(['recordings']);
      const recordings = result.recordings || [];
      const recording = recordings.find(r => r.id === recordingId);
      
      if (!recording) {
        sendResponse({ success: false, error: 'Recording not found' });
        return;
      }
      
      // Create export data
      const exportData = {
        version: chrome.runtime.getManifest().version,
        exportedAt: new Date().toISOString(),
        recording: recording.data
      };
      
      // Create download
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      // Trigger download
      chrome.downloads.download({
        url: url,
        filename: `demo-${recording.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.json`,
        saveAs: true
      });
      
      sendResponse({ success: true });
      
    } catch (error) {
      console.error('Failed to export recording:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async importRecording(recordingData, sendResponse) {
    try {
      // Validate import data
      if (!recordingData.recording || !recordingData.recording.metadata) {
        sendResponse({ success: false, error: 'Invalid recording data' });
        return;
      }
      
      // Get existing recordings
      const result = await chrome.storage.local.get(['recordings']);
      const recordings = result.recordings || [];
      
      // Add imported recording
      const importedRecording = {
        id: Date.now().toString(),
        title: recordingData.recording.metadata.title || 'Imported Demo',
        url: recordingData.recording.metadata.url,
        timestamp: recordingData.recording.metadata.timestamp,
        duration: recordingData.recording.metadata.duration,
        interactionCount: recordingData.recording.interactions.length,
        data: recordingData.recording,
        created: Date.now(),
        imported: true
      };
      
      recordings.unshift(importedRecording);
      
      // Save recordings
      await chrome.storage.local.set({ recordings });
      
      sendResponse({ success: true, recordingId: importedRecording.id });
      
    } catch (error) {
      console.error('Failed to import recording:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  async replayRecording(recordingId, tabId, sendResponse) {
    try {
      console.log('Replay request received for recording:', recordingId);
      
      // Get the recording data
      const result = await chrome.storage.local.get(['recordings']);
      const recordings = result.recordings || [];
      const recording = recordings.find(r => r.id === recordingId);
      
      if (!recording) {
        console.error('Recording not found:', recordingId);
        sendResponse({ success: false, error: 'Recording not found' });
        return;
      }
      
      // Get the target tab
      let targetTabId = tabId;
      if (!targetTabId) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        targetTabId = tab.id;
      }
      
      console.log('Target tab ID:', targetTabId);
      
      // Ensure content script is injected
      try {
        await chrome.scripting.executeScript({
          target: { tabId: targetTabId },
          files: ['content.js']
        });
        console.log('Content script injected successfully');
      } catch (error) {
        console.warn('Content script might already be injected:', error);
      }
      
      // Send replay message to content script
      await chrome.tabs.sendMessage(targetTabId, { 
        action: 'replayRecording', 
        recording: recording.data 
      });
      
      console.log('Replay message sent to content script');
      sendResponse({ success: true });
      
    } catch (error) {
      console.error('Failed to replay recording:', error);
      sendResponse({ success: false, error: error.message });
    }
  }
  
  handleTabUpdate(tabId, changeInfo, tab) {
    // Handle tab updates if needed
    if (changeInfo.status === 'complete' && tab.url) {
      // Tab finished loading
      console.log('Tab updated:', tab.url);
    }
  }
  
  handleTabRemoved(tabId, removeInfo) {
    // Clean up any tab-specific data if needed
    console.log('Tab removed:', tabId);
  }
}

// Initialize background service
new BackgroundService();
