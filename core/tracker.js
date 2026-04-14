const fs = require('fs');
const path = require('path');

class Tracker {
  constructor(config = {}) {
    this.config = {
      logFilePath: config.logFilePath || './logs/api.log',
      transports: config.transports || ['console', 'file'],
      ignoreRoutes: config.ignoreRoutes || [],
      sampleRate: config.sampleRate || 1.0,
      ...config
    };
    
    this.transports = new Map();
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    
    // Ensure log directory exists only if file transport is used
    if (this.config.transports.includes('file')) {
      const logDir = path.dirname(this.config.logFilePath);
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
    }
    
    this.initialized = true;
  }

  registerTransport(name, transport) {
    this.transports.set(name, transport);
  }

  log(data) {
    if (!this.initialized) {
      this.init();
    }

    // Apply sampling
    if (Math.random() > this.config.sampleRate) {
      return;
    }

    // Check if route should be ignored
    if (this.shouldIgnoreRoute(data.url)) {
      return;
    }

    const logEntry = {
      ...data,
      timestamp: new Date().toISOString()
    };

    // Send to all configured transports
    this.config.transports.forEach(transportName => {
      const transport = this.transports.get(transportName);
      if (transport) {
        transport.log(logEntry);
      }
    });
  }

  shouldIgnoreRoute(url) {
    return this.config.ignoreRoutes.some(route => {
      if (typeof route === 'string') {
        return url.includes(route);
      }
      if (route instanceof RegExp) {
        return route.test(url);
      }
      return false;
    });
  }

  getConfig() {
    return { ...this.config };
  }
}

module.exports = Tracker;
