const fs = require('fs');
const path = require('path');
const { initTracker, apiTracker } = require('../index');

const sleep = (ms) => new Promise(res => setTimeout(res, ms));

function cleanLogFile(filePath) {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

function mockRequest(url, method = 'GET') {
  return {
    url,
    method,
    headers: { 'user-agent': 'test-agent' },
    get(headerName) {
      return this.headers[headerName.toLowerCase()];
    },
    ip: '127.0.0.1',
    connection: { remoteAddress: '127.0.0.1' }
  };
}

function mockResponse(status = 200) {
  const res = {
    statusCode: status,
    headers: {},
    get(headerName) {
      return this.headers[headerName.toLowerCase()];
    },
    set(headerName, value) {
      this.headers[headerName.toLowerCase()] = value;
    },
    on(event, cb) {
      this.listeners = this.listeners || {};
      this.listeners[event] = cb;
    },
    trigger(event) {
      if (this.listeners && this.listeners[event]) {
        this.listeners[event]();
      }
    }
  };
  return res;
}

async function demonstrateConfigurations() {
  console.log('\n🔧 API Tracker Lite - Configuration Examples\n');

  // Example 1: Console only (test mode)
  console.log('📋 Example 1: Console Only (Test Mode)');
  console.log('----------------------------------------');
  
  initTracker({
    transports: 'console', // String or ['console']
    sampleRate: 1.0
  });
  
  const middleware1 = apiTracker();
  const req1 = mockRequest('/api/test');
  const res1 = mockResponse(200);
  
  console.log('Making request...');
  middleware1(req1, res1, () => {});
  res1.trigger('finish');
  await sleep(100);
  console.log('✅ Logged to console only\n');

  // Example 2: File only with custom path
  console.log('📁 Example 2: File Only with Custom Path');
  console.log('-------------------------------------------');
  
  const customLogPath = './test/logs/custom-api.log';
  cleanLogFile(customLogPath);
  
  initTracker({
    transports: ['file'], // Array format
    logFilePath: customLogPath,
    sampleRate: 1.0
  });
  
  const middleware2 = apiTracker();
  const req2 = mockRequest('/api/file-only');
  const res2 = mockResponse(201);
  
  console.log('Making request...');
  middleware2(req2, res2, () => {});
  res2.trigger('finish');
  await sleep(100);
  
  if (fs.existsSync(customLogPath)) {
    const content = fs.readFileSync(customLogPath, 'utf8');
    console.log('✅ Logged to file only:', customLogPath);
    console.log('📄 File content:', content.trim());
  }
  console.log('');

  // Example 3: Both transports (default behavior)
  console.log('📊 Example 3: Both Console and File');
  console.log('-----------------------------------');
  
  const defaultLogPath = './test/logs/both-transports.log';
  cleanLogFile(defaultLogPath);
  
  initTracker({
    transports: ['console', 'file'], // Both transports
    logFilePath: defaultLogPath,
    sampleRate: 1.0
  });
  
  const middleware3 = apiTracker();
  const req3 = mockRequest('/api/both');
  const res3 = mockResponse(200);
  
  console.log('Making request...');
  middleware3(req3, res3, () => {});
  res3.trigger('finish');
  await sleep(100);
  
  if (fs.existsSync(defaultLogPath)) {
    const content = fs.readFileSync(defaultLogPath, 'utf8');
    console.log('✅ Logged to both console and file');
    console.log('📄 File content:', content.trim());
  }
  console.log('');

  // Example 4: Production configuration
  console.log('🏭 Example 4: Production Configuration');
  console.log('--------------------------------------');
  
  const prodLogPath = './test/logs/prod-api.log';
  cleanLogFile(prodLogPath);
  
  initTracker({
    transports: 'file', // Production: file only
    logFilePath: prodLogPath,
    sampleRate: 0.1, // 10% sampling for high traffic
    ignoreRoutes: ['/health', '/metrics', '/favicon.ico']
  });
  
  const middleware4 = apiTracker();
  const req4 = mockRequest('/api/users');
  const res4 = mockResponse(200);
  
  console.log('Making request (90% chance of being ignored due to sampling)...');
  middleware4(req4, res4, () => {});
  res4.trigger('finish');
  await sleep(100);
  
  if (fs.existsSync(prodLogPath)) {
    const content = fs.readFileSync(prodLogPath, 'utf8');
    if (content.trim()) {
      console.log('✅ Request was sampled and logged');
      console.log('📄 File content:', content.trim());
    } else {
      console.log('ℹ️  Request was not sampled (normal for 10% sample rate)');
    }
  }
  console.log('');

  // Example 5: Development configuration
  console.log('🛠️  Example 5: Development Configuration');
  console.log('----------------------------------------');
  
  initTracker({
    transports: ['console'], // Dev: console only for immediate feedback
    sampleRate: 1.0, // Log everything in development
    ignoreRoutes: [] // Don't ignore anything in dev
  });
  
  const middleware5 = apiTracker();
  const req5 = mockRequest('/api/dev');
  const res5 = mockResponse(500);
  
  console.log('Making request...');
  middleware5(req5, res5, () => {});
  res5.trigger('finish');
  await sleep(100);
  console.log('✅ Logged to console (development mode)\n');

  // Example 6: Invalid transport handling
  console.log('⚠️  Example 6: Invalid Transport Handling');
  console.log('-----------------------------------------');
  
  initTracker({
    transports: ['invalid', 'another-invalid'], // Invalid transports
    sampleRate: 1.0
  });
  
  const middleware6 = apiTracker();
  const req6 = mockRequest('/api/fallback');
  const res6 = mockResponse(200);
  
  console.log('Making request with invalid transports...');
  middleware6(req6, res6, () => {});
  res6.trigger('finish');
  await sleep(100);
  console.log('✅ Fallback to console transport\n');

  console.log('🎉 Configuration Examples Complete!\n');
  
  // Show summary
  console.log('📚 Configuration Summary:');
  console.log('==========================');
  console.log('• transports: "console" | "file" | ["console", "file"]');
  console.log('• logFilePath: Custom file path (required for file transport)');
  console.log('• sampleRate: 0.0 to 1.0 (percentage of requests to track)');
  console.log('• ignoreRoutes: Array of routes to ignore (strings or regex)');
  console.log('');
  console.log('🚀 Ready for production!');
}

// Run if executed directly
if (require.main === module) {
  demonstrateConfigurations();
}

module.exports = { demonstrateConfigurations };
