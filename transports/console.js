class ConsoleTransport {
  constructor(options = {}) {
    this.options = {
      colorize: options.colorize !== false,
      timestamp: options.timestamp !== false,
      ...options
    };
  }

  log(data) {
    const logLine = this.formatLog(data);
    console.log(logLine);
  }

  formatLog(data) {
    const parts = [];
    
    if (this.options.timestamp) {
      parts.push(`[${data.timestamp}]`);
    }
    
    parts.push(`${data.method} ${data.url}`);
    parts.push(`${data.status}`);
    parts.push(`${data.responseTime}ms`);
    
    if (data.userAgent) {
      parts.push(`"${data.userAgent}"`);
    }
    
    return parts.join(' ');
  }
}

module.exports = ConsoleTransport;
