# API Tracker Lite

A lightweight, production-ready API request tracker for Express applications with built-in reporting capabilities. No external services required - everything runs locally.

## Features

- **Express Middleware**: Tracks API requests with minimal performance impact
- **Flexible Transports**: Console and file logging support with configurable options
- **CLI Reporting**: Generate detailed analytics reports from your logs
- **Configurable**: Sample rate, ignore routes, and custom log paths
- **JSONL Format**: Efficient line-by-line JSON logging for easy parsing
- **Error Handling**: Graceful error handling with fallback mechanisms
- **Route Filtering**: Ignore specific routes or patterns (strings/regex)
- **File Rotation**: Built-in log file rotation for file transport
- **Async Operations**: Non-blocking logging using setImmediate and streams

## Installation

```bash
npm install api-tracker-lite
```

## Quick Start

### 1. Initialize the Tracker

```javascript
const express = require('express');
const { initTracker, apiTracker } = require('api-tracker-lite');

const app = express();

// Initialize the tracker
initTracker({
  logFilePath: './logs/api.log',
  transports: ['console', 'file'],
  sampleRate: 1.0, // Track 100% of requests
  ignoreRoutes: ['/health', '/metrics'] // Optional: ignore specific routes
});

// Add the middleware
app.use(apiTracker());

// Your routes
app.get('/api/users', (req, res) => {
  res.json({ users: [] });
});

app.listen(3000);
```

### 2. Generate Reports

```bash
# Generate report from default log file
npx api-tracker-lite report

# Generate report from custom log file
npx api-tracker-lite report ./logs/api.log

# Show help
npx api-tracker-lite --help
```

## API Reference

### initTracker(config)

Initialize the tracker with configuration options.

```javascript
initTracker({
  logFilePath: './logs/api.log',    // Path to log file
  transports: ['console', 'file'],  // Transport types
  sampleRate: 1.0,                  // 0.0 to 1.0 (percentage of requests to track)
  ignoreRoutes: ['/health', '/metrics'] // Routes to ignore (string or regex)
});
```

**Configuration Options:**

- `logFilePath` (string): Path to the log file. Default: `./logs/api.log`
- `transports` (string|array): Transport types. Options: `'console'`, `'file'`, or `['console', 'file']`. Default: both
- `sampleRate` (number): Percentage of requests to track (0.0-1.0). Default: `1.0`
- `ignoreRoutes` (array): Routes to ignore. Can be strings or RegExp patterns

**Transport Configuration Examples:**

```javascript
// Console only (perfect for development/testing)
initTracker({
  transports: 'console'
});

// File only (production mode)
initTracker({
  transports: 'file',
  logFilePath: './logs/production.log'
});

// Both transports (default)
initTracker({
  transports: ['console', 'file']
});
```

### apiTracker(options)

Express middleware that tracks API requests.

```javascript
app.use(apiTracker());
```

**Tracked Data:**
- HTTP method
- URL path
- Status code
- Response time (ms)
- Timestamp
- User agent
- Client IP
- Response content length

## CLI Usage

### Commands

```bash
# Basic report (uses default log file)
api-tracker-lite

# Custom log file
api-tracker-lite ./logs/api.log

# Help
api-tracker-lite --help

# Version
api-tracker-lite --version
```

### Report Output

The CLI generates a comprehensive report including:

- **Summary**: Total requests, average response time, error rate
- **Status Codes**: Distribution of HTTP status codes
- **HTTP Methods**: Request method breakdown
- **Top Endpoints**: Most accessed endpoints with detailed stats
- **Time Range**: Analysis period

Example output:
```
==================================================
API TRACKER LITE REPORT
==================================================

SUMMARY:
  Total Requests: 1,234
  Average Response Time: 145ms
  Error Rate: 3%
  Time Range: 1/1/2024, 10:00:00 AM - 1/1/2024, 6:00:00 PM

STATUS CODES:
  200: 1,150 (93%)
  404: 50 (4%)
  500: 34 (3%)

HTTP METHODS:
  GET: 890 (72%)
  POST: 234 (19%)
  PUT: 67 (5%)
  DELETE: 43 (3%)

TOP ENDPOINTS:
  /api/users:
    Requests: 450
    Avg Response Time: 120ms
    Error Rate: 2%
    Methods: GET, POST

  /api/products:
    Requests: 320
    Avg Response Time: 180ms
    Error Rate: 1%
    Methods: GET, PUT, DELETE
```

## Architecture

```
api-tracker-lite/
├── index.js                # Main exports
├── package.json
├── core/
│   ├── tracker.js          # Core tracking logic
│   └── middleware.js       # Express middleware
├── transports/
│   ├── console.js          # Console transport
│   └── file.js             # File transport with rotation
├── utils/
│   └── parser.js           # Log parsing for CLI
├── cli/
│   └── report.js           # CLI reporting tool
└── test/                   # Test files and examples
```

## Usage Examples

### Development Mode (Console Only)

```javascript
const express = require('express');
const { initTracker, apiTracker } = require('api-tracker-lite');

const app = express();

// Development: Console logging only
initTracker({
  transports: 'console',
  sampleRate: 1.0, // Log everything in development
  ignoreRoutes: [] // Don't ignore anything
});

app.use(apiTracker());

// Your routes...
app.listen(3000);
```

### Production Mode (File Only)

```javascript
const express = require('express');
const { initTracker, apiTracker } = require('api-tracker-lite');

const app = express();

// Production: File logging only
initTracker({
  transports: 'file',
  logFilePath: './logs/production-api.log',
  sampleRate: 0.1, // 10% sampling for high traffic
  ignoreRoutes: ['/health', '/metrics', '/favicon.ico']
});

app.use(apiTracker());

// Your routes...
app.listen(3000);
```

### Test Mode (No File Creation)

```javascript
const express = require('express');
const { initTracker, apiTracker } = require('api-tracker-lite');

const app = express();

// Testing: Console only, no files created
initTracker({
  transports: 'console',
  sampleRate: 1.0
});

app.use(apiTracker());

// Your routes...
app.listen(3000);
```

### Custom File Path

```javascript
// Custom log file location
initTracker({
  transports: 'file',
  logFilePath: '/var/log/myapp/api-tracker.log'
});
```

## Advanced Usage

### Custom Transport

```javascript
const { initTracker } = require('api-tracker-lite');

class CustomTransport {
  log(data) {
    // Send to your custom service
    sendToAnalytics(data);
  }
}

const tracker = initTracker({
  transports: ['file'] // Use built-in transports
});

// Register your custom transport
tracker.registerTransport('custom', new CustomTransport());
```

### Sampling

Track only a percentage of requests to reduce overhead:

```javascript
initTracker({
  sampleRate: 0.1 // Track only 10% of requests
});
```

### Route Filtering

Ignore health checks, metrics, or other noise:

```javascript
initTracker({
  ignoreRoutes: [
    '/health',
    '/metrics',
    /^\/static\//,  // Regex pattern
    /\.css$/,       // Ignore CSS files
  ]
});
```

## Performance Considerations

- **Async Logging**: Uses `setImmediate()` for non-blocking log operations
- **Sampling**: Reduce overhead with configurable sampling rates
- **Stream-based**: File operations use streams for efficient I/O
- **Minimal Memory**: JSONL format prevents memory buildup
- **Error Isolation**: Logging failures won't crash your application

## Log Format

The library uses JSONL (JSON Lines) format for efficient parsing:

```json
{"method":"GET","url":"/api/users","status":200,"responseTime":120,"timestamp":"2024-01-01T12:00:00.000Z","userAgent":"Mozilla/5.0...","ip":"127.0.0.1","contentLength":1024}
{"method":"POST","url":"/api/users","status":201,"responseTime":250,"timestamp":"2024-01-01T12:00:01.000Z","userAgent":"Mozilla/5.0...","ip":"127.0.0.1","contentLength":0}
```

## Error Handling

The library includes comprehensive error handling:

- File write errors are logged to console but don't crash the app
- Malformed log entries are skipped during parsing
- Missing log files are handled gracefully in CLI with clear error messages
- Stream errors are caught and reported without stopping execution
- Invalid transport configurations fall back to console transport

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/hiren-chavda/api-tracker-lite/issues)
- Documentation: [Full docs](https://github.com/hiren-chavda/api-tracker-lite#readme)
