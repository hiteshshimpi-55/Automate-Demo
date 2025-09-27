# Installation Guide

## Quick Start

### 1. Download the Extension

1. **Clone or download** this repository to your local machine
2. **Extract** the files to a folder (e.g., `automate-demo-platform`)

### 2. Load in Chrome

1. **Open Chrome** and navigate to `chrome://extensions/`
2. **Enable Developer Mode** by toggling the switch in the top-right corner
3. **Click "Load unpacked"** button
4. **Select the folder** containing the extension files
5. **Verify** the extension appears in your extensions list

### 3. Pin the Extension

1. **Click the puzzle piece icon** (Extensions) in Chrome's toolbar
2. **Find "Automate Demo Platform"** in the list
3. **Click the pin icon** to pin it to your toolbar for easy access

## Testing the Extension

### 1. Open the Test Page

1. **Open** the `test.html` file in Chrome (double-click it or drag into Chrome)
2. **Familiarize yourself** with the various interactive elements on the page

### 2. Record Your First Demo

1. **Click the extension icon** in your toolbar
2. **Click "Start Recording"** to begin capturing interactions
3. **Interact with the page**:
   - Fill out the form fields
   - Click buttons
   - Scroll up and down
   - Try keyboard shortcuts
   - Click links and navigation elements
4. **Click "Stop Recording"** when finished
5. **View your recording** in the Recent Recordings list

### 3. Replay Your Demo

1. **Click "Play"** next to your recording
2. **Watch** as the demo replays automatically
3. **Observe** the accuracy of the replay

## Troubleshooting

### Extension Not Loading

**Problem**: Extension doesn't appear in Chrome extensions list
**Solution**: 
- Ensure all files are in the same folder
- Check that `manifest.json` is valid JSON
- Try refreshing the extensions page

### Recording Not Working

**Problem**: Clicking "Start Recording" doesn't work
**Solution**:
- Refresh the webpage you're trying to record
- Check browser console for errors (F12 → Console)
- Ensure the extension has proper permissions

### Replay Not Working

**Problem**: Replay doesn't execute correctly
**Solution**:
- Check if the page structure has changed since recording
- Try recording a simpler interaction first
- Verify the target elements still exist

### Permission Errors

**Problem**: Extension requests too many permissions
**Solution**:
- The extension needs access to all websites to record interactions
- This is normal behavior for a recording extension
- No data is sent to external servers

## Advanced Usage

### Recording Tips

1. **Start Simple**: Begin with basic interactions (clicks, form filling)
2. **Test Selectors**: Use the test page to verify element detection
3. **Check Timing**: Ensure interactions have time to complete
4. **Avoid Rapid Clicks**: Space out interactions for better accuracy

### Replay Tips

1. **Same Page**: Replay on the same page where you recorded
2. **Wait for Loading**: Ensure the page is fully loaded before replaying
3. **Check Elements**: Verify target elements are visible and accessible
4. **Test Different Browsers**: Try replaying in different browser contexts

### Storage Management

1. **View Recordings**: All recordings are stored locally in your browser
2. **Export Data**: Use the export feature to backup recordings
3. **Clear Storage**: Remove old recordings to free up space
4. **Sync Settings**: Settings are saved locally per browser

## File Structure

```
automate_demo_platform/
├── manifest.json          # Extension configuration
├── popup.html             # Extension popup interface
├── popup.js               # Popup functionality
├── background.js          # Background service worker
├── content.js             # Content script for recording
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── test.html              # Test page for validation
├── README.md              # Project documentation
├── INSTALLATION.md        # This file
└── package.json           # Project metadata
```

## Development

### Making Changes

1. **Edit the source files** as needed
2. **Reload the extension** in Chrome:
   - Go to `chrome://extensions/`
   - Click the refresh icon on the extension
3. **Test your changes** using the test page

### Debugging

1. **Open Developer Tools** (F12)
2. **Check Console** for JavaScript errors
3. **Inspect Extension**:
   - Right-click extension icon → "Inspect popup"
   - Check background script in Extensions page
4. **Test Content Script**:
   - Use the test page to verify recording functionality

## Support

### Common Issues

**Q: Why does the extension need access to all websites?**
A: To record user interactions, the extension needs to inject content scripts into web pages. This is standard for recording/automation extensions.

**Q: Is my data secure?**
A: Yes, all recordings are stored locally in your browser. No data is sent to external servers.

**Q: Can I share recordings with others?**
A: Yes, use the export feature to create a JSON file that can be shared and imported by others.

**Q: Does it work on all websites?**
A: The extension works on most websites, but some complex applications with heavy JavaScript may have limitations.

### Getting Help

1. **Check the Console** for error messages
2. **Review the README** for detailed documentation
3. **Test with the test page** to isolate issues
4. **Create an issue** on the project repository

## Next Steps

1. **Record your first demo** using the test page
2. **Try recording** on your own websites
3. **Experiment with different** interaction types
4. **Share recordings** with colleagues
5. **Provide feedback** for improvements

---

**Happy Recording! 🎬**
