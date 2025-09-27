// Script to add the playback.json recording to Chrome extension storage
// Run this in the browser console on any page where the extension is loaded

async function addRecordingToStorage() {
  // The recording data from playback.json
  const recordingData = {
    "metadata": {
      "recordingId": "1759002059484",
      "url": "http://127.0.0.1:5500/test.html",
      "title": "Automate Demo Platform - Test Page",
      "timestamp": "2025-09-27T19:40:59.484Z",
      "duration": 18977,
      "version": "1.0"
    },
    "interactions": [
      // ... (all the interactions from your playback.json file)
      // This would be the full interactions array
    ]
  };

  try {
    // Get existing recordings
    const result = await chrome.storage.local.get(['recordings']);
    const recordings = result.recordings || [];
    
    // Create the recording entry
    const recordingEntry = {
      id: Date.now().toString(),
      title: recordingData.metadata.title || 'Imported Demo',
      url: recordingData.metadata.url,
      timestamp: recordingData.metadata.timestamp,
      duration: recordingData.metadata.duration,
      interactionCount: recordingData.interactions.length,
      data: recordingData,
      created: Date.now(),
      imported: true
    };
    
    // Add to recordings
    recordings.unshift(recordingEntry);
    
    // Save to storage
    await chrome.storage.local.set({ recordings });
    
    console.log('Recording added successfully!', recordingEntry);
    return recordingEntry;
    
  } catch (error) {
    console.error('Failed to add recording:', error);
  }
}

// Run the function
addRecordingToStorage();
