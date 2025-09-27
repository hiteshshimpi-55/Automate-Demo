// Content script for recording user interactions
class RecordingEngine {
  constructor() {
    this.isRecording = false;
    this.recordingId = null;
    this.interactions = [];
    this.startTime = null;
    this.recordingData = null;
    this.observer = null;
    
    this.initialize();
  }
  
  initialize() {
    // Listen for messages from popup and background
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true;
    });
    
    // Inject recording indicator
    this.injectRecordingIndicator();
  }
  
  handleMessage(message, sender, sendResponse) {
    console.log('Content script received message:', message.action);
    
    switch (message.action) {
      case 'startRecording':
        this.startRecording();
        sendResponse({ success: true });
        break;
        
      case 'stopRecording':
        console.log('Stop recording requested');
        const recording = this.stopRecording();
        console.log('Stop recording result:', recording ? 'Success' : 'Failed');
        sendResponse({ success: true, recording });
        break;
        
      case 'replayRecording':
        this.replayRecording(message.recording);
        sendResponse({ success: true });
        break;
        
      case 'getRecordingState':
        sendResponse({
          success: true,
          data: {
            isRecording: this.isRecording,
            interactionCount: this.interactions.length
          }
        });
        break;
        
      default:
        sendResponse({ success: false, error: 'Unknown action' });
    }
  }
  
  startRecording() {
    if (this.isRecording) return;
    
    this.isRecording = true;
    this.recordingId = Date.now().toString();
    this.interactions = [];
    this.startTime = Date.now();
    
    // Create recording data structure
    this.recordingData = {
      metadata: {
        recordingId: this.recordingId,
        url: window.location.href,
        title: document.title,
        timestamp: new Date().toISOString(),
        duration: 0,
        version: '1.0'
      },
      interactions: []
    };
    
    // Start capturing events
    this.startEventCapture();
    
    // Update UI
    this.updateRecordingIndicator(true);
    
    console.log('Recording started:', this.recordingId);
  }
  
  stopRecording() {
    if (!this.isRecording) {
      console.log('Not currently recording, returning null');
      return null;
    }
    
    this.isRecording = false;
    const endTime = Date.now();
    const duration = endTime - this.startTime;
    
    // Finalize recording data
    this.recordingData.metadata.duration = duration;
    this.recordingData.interactions = this.interactions;
    
    // Stop capturing events
    this.stopEventCapture();
    
    // Update UI
    this.updateRecordingIndicator(false);
    
    console.log('Recording stopped:', this.recordingId, `${this.interactions.length} interactions`);
    console.log('Recording data structure:', this.recordingData);
    
    return this.recordingData;
  }
  
  startEventCapture() {
    // Capture click events
    document.addEventListener('click', this.handleClick.bind(this), true);
    
    // Capture input events
    document.addEventListener('input', this.handleInput.bind(this), true);
    
    // Capture form submission
    document.addEventListener('submit', this.handleSubmit.bind(this), true);
    
    // Capture navigation events
    window.addEventListener('beforeunload', this.handleBeforeUnload.bind(this));
    window.addEventListener('popstate', this.handlePopState.bind(this));
    
    // Capture scroll events
    window.addEventListener('scroll', this.handleScroll.bind(this), true);
    
    // Capture keyboard events
    document.addEventListener('keydown', this.handleKeydown.bind(this), true);
    
    // Capture focus events
    document.addEventListener('focusin', this.handleFocusIn.bind(this), true);
    document.addEventListener('focusout', this.handleFocusOut.bind(this), true);
    
    // Observe DOM changes for dynamic content
    this.observer = new MutationObserver(this.handleMutation.bind(this));
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeOldValue: true
    });
  }
  
  stopEventCapture() {
    // Remove all event listeners
    document.removeEventListener('click', this.handleClick.bind(this), true);
    document.removeEventListener('input', this.handleInput.bind(this), true);
    document.removeEventListener('submit', this.handleSubmit.bind(this), true);
    window.removeEventListener('beforeunload', this.handleBeforeUnload.bind(this));
    window.removeEventListener('popstate', this.handlePopState.bind(this));
    window.removeEventListener('scroll', this.handleScroll.bind(this), true);
    document.removeEventListener('keydown', this.handleKeydown.bind(this), true);
    document.removeEventListener('focusin', this.handleFocusIn.bind(this), true);
    document.removeEventListener('focusout', this.handleFocusOut.bind(this), true);
    
    // Disconnect mutation observer
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
  
  handleClick(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'click',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(event.target),
      data: {
        tagName: event.target.tagName,
        textContent: event.target.textContent?.substring(0, 100),
        className: event.target.className,
        id: event.target.id
      },
      coordinates: {
        x: event.clientX,
        y: event.clientY
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleInput(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'input',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(event.target),
      data: {
        tagName: event.target.tagName,
        inputType: event.target.type,
        value: event.target.value,
        placeholder: event.target.placeholder,
        name: event.target.name
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleSubmit(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'submit',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(event.target),
      data: {
        tagName: event.target.tagName,
        action: event.target.action,
        method: event.target.method
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleBeforeUnload(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'navigation',
      timestamp: Date.now() - this.startTime,
      selector: null,
      data: {
        type: 'beforeunload',
        url: window.location.href
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handlePopState(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'navigation',
      timestamp: Date.now() - this.startTime,
      selector: null,
      data: {
        type: 'popstate',
        url: window.location.href,
        state: event.state
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleScroll(event) {
    if (!this.isRecording) return;
    
    // Throttle scroll events
    if (this.lastScrollTime && Date.now() - this.lastScrollTime < 100) return;
    this.lastScrollTime = Date.now();
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'scroll',
      timestamp: Date.now() - this.startTime,
      selector: null,
      data: {
        scrollX: window.scrollX,
        scrollY: window.scrollY,
        scrollHeight: document.documentElement.scrollHeight,
        scrollWidth: document.documentElement.scrollWidth
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleKeydown(event) {
    if (!this.isRecording) return;
    
    // Skip certain keys that are too noisy
    const skipKeys = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'];
    if (skipKeys.includes(event.key)) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'keyboard',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(event.target),
      data: {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        metaKey: event.metaKey
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleFocusIn(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'focus',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(event.target),
      data: {
        tagName: event.target.tagName,
        type: 'focusin'
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleFocusOut(event) {
    if (!this.isRecording) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'blur',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(event.target),
      data: {
        tagName: event.target.tagName,
        type: 'focusout'
      }
    };
    
    this.addInteraction(interaction);
  }
  
  handleMutation(mutations) {
    if (!this.isRecording) return;
    
    // Only record significant DOM changes
    const significantMutations = mutations.filter(mutation => {
      return mutation.type === 'childList' && 
             mutation.addedNodes.length > 0 &&
             Array.from(mutation.addedNodes).some(node => node.nodeType === Node.ELEMENT_NODE);
    });
    
    if (significantMutations.length === 0) return;
    
    const interaction = {
      id: this.interactions.length + 1,
      type: 'mutation',
      timestamp: Date.now() - this.startTime,
      selector: this.generateSelector(mutations[0].target),
      data: {
        type: 'dom_change',
        addedNodes: significantMutations.length,
        target: mutations[0].target.tagName
      }
    };
    
    this.addInteraction(interaction);
  }
  
  generateSelector(element) {
    if (!element || element === document) return null;
    
    const selectors = [];
    
    // Try data-testid first (most reliable)
    if (element.dataset && element.dataset.testid) {
      selectors.push(`[data-testid="${element.dataset.testid}"]`);
    }
    
    // Try ID
    if (element.id) {
      selectors.push(`#${element.id}`);
    }
    
    // Try class combination
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.trim().split(/\s+/).filter(c => c.length > 0);
      if (classes.length > 0) {
        selectors.push(`.${classes.join('.')}`);
      }
    }
    
    // Try tag + class combination
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.trim().split(/\s+/).filter(c => c.length > 0);
      if (classes.length > 0) {
        selectors.push(`${element.tagName.toLowerCase()}.${classes.join('.')}`);
      }
    }
    
    // Try tag + attributes
    if (element.type) {
      selectors.push(`${element.tagName.toLowerCase()}[type="${element.type}"]`);
    }
    
    if (element.name) {
      selectors.push(`${element.tagName.toLowerCase()}[name="${element.name}"]`);
    }
    
    // Try tag + text content (for buttons, links)
    if (element.textContent && element.textContent.trim().length > 0 && element.textContent.trim().length < 50) {
      const text = element.textContent.trim().replace(/\s+/g, ' ');
      selectors.push(`${element.tagName.toLowerCase()}:contains("${text}")`);
    }
    
    // Fallback to tag name
    selectors.push(element.tagName.toLowerCase());
    
    // Return the most specific selector
    return {
      primary: selectors[0] || element.tagName.toLowerCase(),
      fallbacks: selectors.slice(1)
    };
  }
  
  addInteraction(interaction) {
    this.interactions.push(interaction);
    
    // Update recording indicator with interaction count
    this.updateRecordingIndicator(true, this.interactions.length);
  }
  
  injectRecordingIndicator() {
    // Create recording indicator element
    const indicator = document.createElement('div');
    indicator.id = 'automate-demo-indicator';
    indicator.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      background: #d32f2f;
      color: white;
      padding: 8px 12px;
      border-radius: 6px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 12px;
      font-weight: 500;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      display: none;
      cursor: pointer;
      user-select: none;
    `;
    
    indicator.innerHTML = `
      <div style="display: flex; align-items: center; gap: 6px;">
        <div class="recording-dot" style="width: 6px; height: 6px; background: white; border-radius: 50%; animation: pulse 1.5s infinite;"></div>
        <span class="recording-text">Recording...</span>
        <span class="interaction-count" style="background: rgba(255,255,255,0.2); padding: 2px 6px; border-radius: 3px; font-size: 10px;">0</span>
      </div>
    `;
    
    // Add CSS animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(indicator);
  }
  
  updateRecordingIndicator(isRecording, interactionCount = 0) {
    const indicator = document.getElementById('automate-demo-indicator');
    if (!indicator) return;
    
    if (isRecording) {
      indicator.style.display = 'block';
      const countElement = indicator.querySelector('.interaction-count');
      if (countElement) {
        countElement.textContent = interactionCount.toString();
      }
    } else {
      indicator.style.display = 'none';
    }
  }
  
  async replayRecording(recording) {
    if (!recording || !recording.interactions) {
      console.error('Invalid recording data');
      return;
    }
    
    console.log('Starting replay of recording:', recording.metadata.recordingId);
    
    // Create replay overlay
    this.createReplayOverlay();
    
    try {
      // Execute interactions
      for (let i = 0; i < recording.interactions.length; i++) {
        const interaction = recording.interactions[i];
        await this.executeInteraction(interaction, i + 1, recording.interactions.length);
        
        // Add delay between interactions
        await this.delay(500);
      }
      
      console.log('Replay completed');
    } catch (error) {
      console.error('Replay failed:', error);
    } finally {
      // Always hide overlay after a delay
      setTimeout(() => {
        this.hideReplayOverlay();
      }, 1000);
    }
  }
  
  createReplayOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'automate-demo-replay-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;
    
    overlay.innerHTML = `
      <div style="background: white; padding: 24px; border-radius: 8px; text-align: center; max-width: 400px;">
        <h3 style="margin: 0 0 16px 0; color: #333;">🎬 Replaying Demo</h3>
        <div style="margin-bottom: 16px;">
          <div style="background: #f0f0f0; height: 4px; border-radius: 2px; overflow: hidden;">
            <div id="replay-progress" style="background: #1976d2; height: 100%; width: 0%; transition: width 0.3s;"></div>
          </div>
          <div id="replay-status" style="margin-top: 8px; font-size: 14px; color: #666;">Preparing...</div>
        </div>
        <button id="replay-stop" style="background: #d32f2f; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">Stop Replay</button>
      </div>
    `;
    
    document.body.appendChild(overlay);
    
    // Add stop button handler
    document.getElementById('replay-stop').addEventListener('click', () => {
      this.hideReplayOverlay();
    });
  }
  
  hideReplayOverlay() {
    const overlay = document.getElementById('automate-demo-replay-overlay');
    if (overlay) {
      overlay.remove();
    }
  }
  
  async executeInteraction(interaction, current, total) {
    const progressElement = document.getElementById('replay-progress');
    const statusElement = document.getElementById('replay-status');
    
    if (progressElement) {
      progressElement.style.width = `${(current / total) * 100}%`;
    }
    
    if (statusElement) {
      statusElement.textContent = `Executing ${interaction.type} (${current}/${total})`;
    }
    
    try {
      switch (interaction.type) {
        case 'click':
          await this.executeClick(interaction);
          break;
        case 'input':
          await this.executeInput(interaction);
          break;
        case 'submit':
          await this.executeSubmit(interaction);
          break;
        case 'scroll':
          await this.executeScroll(interaction);
          break;
        case 'keyboard':
          await this.executeKeyboard(interaction);
          break;
        case 'focus':
          await this.executeFocus(interaction);
          break;
        case 'blur':
          await this.executeBlur(interaction);
          break;
        default:
          console.log('Unknown interaction type:', interaction.type);
      }
    } catch (error) {
      console.error('Failed to execute interaction:', error);
    }
  }
  
  async executeClick(interaction) {
    const element = this.findElement(interaction.selector);
    if (element) {
      // Scroll element into view
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await this.delay(200);
      
      // Click the element
      element.click();
    } else {
      console.warn('Click target not found, skipping interaction:', interaction);
    }
  }
  
  async executeInput(interaction) {
    const element = this.findElement(interaction.selector);
    if (element && element.value !== undefined) {
      // Focus the element
      element.focus();
      await this.delay(100);
      
      // Clear existing value
      element.value = '';
      
      // Type the value character by character
      const value = interaction.data.value || '';
      for (let i = 0; i < value.length; i++) {
        element.value += value[i];
        element.dispatchEvent(new Event('input', { bubbles: true }));
        await this.delay(50);
      }
      
      // Trigger change event
      element.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      console.warn('Input target not found or not an input element, skipping interaction:', interaction);
    }
  }
  
  async executeSubmit(interaction) {
    const element = this.findElement(interaction.selector);
    if (element) {
      element.submit();
    }
  }
  
  async executeScroll(interaction) {
    window.scrollTo(interaction.data.scrollX, interaction.data.scrollY);
  }
  
  async executeKeyboard(interaction) {
    const element = this.findElement(interaction.selector);
    if (element) {
      element.focus();
      await this.delay(100);
      
      const event = new KeyboardEvent('keydown', {
        key: interaction.data.key,
        code: interaction.data.code,
        ctrlKey: interaction.data.ctrlKey,
        shiftKey: interaction.data.shiftKey,
        altKey: interaction.data.altKey,
        metaKey: interaction.data.metaKey,
        bubbles: true
      });
      
      element.dispatchEvent(event);
    }
  }
  
  async executeFocus(interaction) {
    const element = this.findElement(interaction.selector);
    if (element) {
      element.focus();
    }
  }
  
  async executeBlur(interaction) {
    const element = this.findElement(interaction.selector);
    if (element) {
      element.blur();
    }
  }
  
  findElement(selector) {
    if (!selector) return null;
    
    // Try primary selector first
    let element = this.querySelectorSafe(selector.primary);
    if (element) return element;
    
    // Try fallback selectors
    if (selector.fallbacks) {
      for (const fallback of selector.fallbacks) {
        element = this.querySelectorSafe(fallback);
        if (element) return element;
      }
    }
    
    // If no element found, try to find by coordinates if available
    if (selector.coordinates) {
      element = document.elementFromPoint(selector.coordinates.x, selector.coordinates.y);
      if (element) return element;
    }
    
    console.warn('Element not found for selector:', selector);
    return null;
  }
  
  querySelectorSafe(selector) {
    try {
      return document.querySelector(selector);
    } catch (error) {
      console.warn('Invalid selector:', selector, error);
      return null;
    }
  }
  
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize recording engine
const recordingEngine = new RecordingEngine();
