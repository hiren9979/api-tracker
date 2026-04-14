const fs = require('fs');
const path = require('path');

class FileTransport {
  constructor(filePath, options = {}) {
    this.filePath = filePath;
    this.options = {
      maxSize: options.maxSize || 10 * 1024 * 1024, // 10MB
      maxFiles: options.maxFiles || 5,
      ...options
    };
    
    this.writeStream = null;
    this.init();
  }

  init() {
    // Ensure directory exists
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    // Create write stream
    this.writeStream = fs.createWriteStream(this.filePath, { flags: 'a' });
    
    // Handle stream errors
    this.writeStream.on('error', (err) => {
      console.error('File transport error:', err);
    });
  }

  log(data) {
    if (!this.writeStream) {
      this.init();
    }
    
    const logLine = JSON.stringify(data) + '\n';
    
    // Write asynchronously
    this.writeStream.write(logLine, 'utf8', (err) => {
      if (err) {
        console.error('Failed to write log:', err);
      }
    });
  }

  rotate() {
    if (this.writeStream) {
      this.writeStream.end();
    }
    
    // Rotate files
    for (let i = this.options.maxFiles - 1; i > 0; i--) {
      const oldFile = `${this.filePath}.${i}`;
      const newFile = `${this.filePath}.${i + 1}`;
      
      if (fs.existsSync(oldFile)) {
        fs.renameSync(oldFile, newFile);
      }
    }
    
    // Move current file to .1
    if (fs.existsSync(this.filePath)) {
      fs.renameSync(this.filePath, `${this.filePath}.1`);
    }
    
    // Create new stream
    this.init();
  }

  close() {
    if (this.writeStream) {
      this.writeStream.end();
      this.writeStream = null;
    }
  }
}

module.exports = FileTransport;
