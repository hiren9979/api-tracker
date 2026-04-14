const Tracker = require('./tracker');

let globalTracker = null;

function createTracker(config) {
  globalTracker = new Tracker(config);
  return globalTracker;
}

function apiTracker(options = {}) {
  if (!globalTracker) {
    throw new Error('Tracker not initialized. Call initTracker() first.');
  }

  return (req, res, next) => {
    const startTime = Date.now();
    
    // Store original end method
    const originalEnd = res.end;
    
    // Override end method to capture response data
    res.end = function(...args) {
      res.end = originalEnd;
      res.end(...args);
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      const logData = {
        method: req.method,
        url: req.url,
        status: res.statusCode,
        responseTime,
        userAgent: req.get('User-Agent'),
        ip: req.ip || req.connection.remoteAddress,
        contentLength: res.get('Content-Length') || 0
      };
      
      // Log asynchronously without blocking
      setImmediate(() => {
        globalTracker.log(logData);
      });
    };
    
    // Also listen for finish event as backup
    res.on('finish', () => {
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      const logData = {
        method: req.method,
        url: req.url,
        status: res.statusCode,
        responseTime,
        userAgent: req.get('User-Agent'),
        ip: req.ip || req.connection.remoteAddress,
        contentLength: res.get('Content-Length') || 0
      };
      
      // Log asynchronously without blocking
      setImmediate(() => {
        globalTracker.log(logData);
      });
    });
    
    next();
  };
}

function initTracker(config) {
  // Handle flexible transport configuration
  let transports = config.transports || ['console', 'file'];
  
  // Handle string transport (single transport)
  if (typeof transports === 'string') {
    transports = [transports];
  }
  
  // Validate transports
  const validTransports = ['console', 'file'];
  transports = transports.filter(t => validTransports.includes(t));
  
  if (transports.length === 0) {
    console.warn('No valid transports specified. Using console transport.');
    transports = ['console'];
  }
  
  const tracker = createTracker({
    ...config,
    transports
  });
  
  // Register transports
  if (transports.includes('console')) {
    const ConsoleTransport = require('../transports/console');
    tracker.registerTransport('console', new ConsoleTransport());
  }
  
  if (transports.includes('file')) {
    const FileTransport = require('../transports/file');
    tracker.registerTransport('file', new FileTransport(config.logFilePath));
  }
  
  tracker.init();
  return tracker;
}

module.exports = {
  apiTracker,
  initTracker,
  createTracker
};
