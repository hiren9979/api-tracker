const fs = require('fs');
const path = require('path');
const { initTracker, apiTracker } = require('../index');

const LOG_FILE = './test/logs/test-api.log';

// Utility
const sleep = (ms) => new Promise(res => setTimeout(res, ms));

function cleanLogs() {
  if (fs.existsSync(LOG_FILE)) {
    fs.unlinkSync(LOG_FILE);
  }
}

function readLogs() {
  if (!fs.existsSync(LOG_FILE)) return [];
  const content = fs.readFileSync(LOG_FILE, 'utf8').trim();
  if (!content) return [];
  return content.split('\n').map(line => {
    try {
      return JSON.parse(line);
    } catch {
      return null;
    }
  }).filter(Boolean);
}

async function runTests() {
  console.log('\n🚀 Running API Tracker Lite Tests...\n');

  try {
    // -------------------------------
    // Setup
    // -------------------------------
    cleanLogs();

    initTracker({
      logFilePath: LOG_FILE,
      transports: ['file'],
      ignoreRoutes: ['/health'],
      sampleRate: 1
    });

    // -------------------------------
    // Test 1: Middleware existence
    // -------------------------------
    const middleware = apiTracker();
    console.log(typeof middleware === 'function'
      ? '✓ Middleware is a function'
      : '✗ Middleware is NOT a function');

    // -------------------------------
    // Mock req/res
    // -------------------------------
    function mockRequest(url, method = 'GET') {
      return {
        url,
        method,
        headers: {
          'user-agent': 'test-agent'
        },
        get(headerName) {
          return this.headers[headerName.toLowerCase()];
        },
        ip: '127.0.0.1',
        connection: {
          remoteAddress: '127.0.0.1'
        }
      };
    }

    function mockResponse(status = 200) {
      const res = {
        statusCode: status,
        headers: {},
        listeners: {},
        get(headerName) {
          return this.headers[headerName.toLowerCase()];
        },
        set(headerName, value) {
          this.headers[headerName.toLowerCase()] = value;
        },
        on(event, cb) {
          this.listeners[event] = cb;
        },
        trigger(event) {
          if (this.listeners[event]) this.listeners[event]();
        }
      };
      return res;
    }

    // -------------------------------
    // Test 2: Basic logging
    // -------------------------------
    const req1 = mockRequest('/users');
    const res1 = mockResponse(200);

    middleware(req1, res1, () => { });
    res1.trigger('finish');

    await sleep(100);

    let logs = readLogs();
    console.log(logs.length === 1
      ? '✓ Basic request logged'
      : '✗ Basic logging failed');

    // -------------------------------
    // Test 3: Ignore route
    // -------------------------------
    const req2 = mockRequest('/health');
    const res2 = mockResponse(200);

    middleware(req2, res2, () => { });
    res2.trigger('finish');

    await sleep(100);

    logs = readLogs();
    console.log(logs.length === 1
      ? '✓ ignoreRoutes working'
      : '✗ ignoreRoutes failed');

    // -------------------------------
    // Test 4: Error logging
    // -------------------------------
    const req3 = mockRequest('/error');
    const res3 = mockResponse(500);

    middleware(req3, res3, () => { });
    res3.trigger('finish');

    await sleep(100);

    logs = readLogs();
    const errorLog = logs.find(l => l.status === 500);

    console.log(errorLog
      ? '✓ Error request logged'
      : '✗ Error logging failed');

    // -------------------------------
    // Test 5: Response time check
    // -------------------------------
    const req4 = mockRequest('/slow');
    const res4 = mockResponse(200);

    middleware(req4, res4, () => { });

    await sleep(200);
    res4.trigger('finish');

    await sleep(100);

    logs = readLogs();
    const slowLog = logs.find(l => l.url === '/slow');

    console.log(slowLog && slowLog.responseTime >= 200
      ? '✓ Response time measured correctly'
      : '✗ Response time incorrect');

    // -------------------------------
    // Test 6: JSON format validation
    // -------------------------------
    const raw = fs.readFileSync(LOG_FILE, 'utf8').trim().split('\n');
    const validJSON = raw.every(line => {
      try {
        JSON.parse(line);
        return true;
      } catch {
        return false;
      }
    });

    console.log(validJSON
      ? '✓ JSONL format valid'
      : '✗ Invalid JSON format');

    // -------------------------------
    // Test 7: Append behavior
    // -------------------------------
    const initialCount = logs.length;

    const req5 = mockRequest('/append');
    const res5 = mockResponse(200);

    middleware(req5, res5, () => { });
    res5.trigger('finish');

    await sleep(100);

    logs = readLogs();

    console.log(logs.length === initialCount + 1
      ? '✓ Logs appended correctly'
      : '✗ Append failed');

    // -------------------------------
    // Test 8: Sampling
    // -------------------------------
    // Use a separate log file for sampling test
    const SAMPLE_LOG_FILE = './test/logs/test-sample.log';
    
    // Clean sample log file
    if (fs.existsSync(SAMPLE_LOG_FILE)) {
      fs.unlinkSync(SAMPLE_LOG_FILE);
    }

    initTracker({
      logFilePath: SAMPLE_LOG_FILE,
      transports: ['file'],
      sampleRate: 0
    });

    const req6 = mockRequest('/sample');
    const res6 = mockResponse(200);

    middleware(req6, res6, () => { });
    res6.trigger('finish');

    await sleep(100);

    // Check sample log file
    let sampleLogs = [];
    if (fs.existsSync(SAMPLE_LOG_FILE)) {
      const sampleContent = fs.readFileSync(SAMPLE_LOG_FILE, 'utf8').trim();
      if (sampleContent) {
        sampleLogs = sampleContent.split('\n').map(line => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        }).filter(Boolean);
      }
    }

    console.log(sampleLogs.length === 0
      ? '✓ Sampling works (0%)'
      : '✗ Sampling failed');

    // Clean up sample log file
    if (fs.existsSync(SAMPLE_LOG_FILE)) {
      fs.unlinkSync(SAMPLE_LOG_FILE);
    }

    // -------------------------------
    // Test 9: CLI Report
    // -------------------------------
    console.log('\n📊 CLI Test:');
    console.log(`Run manually:\n`);
    console.log(`npx api-tracker-lite report ${LOG_FILE}\n`);

    console.log('✅ All tests completed!\n');

  } catch (err) {
    console.error('❌ Test failed:', err);
  }
}

// Run directly
if (require.main === module) {
  runTests();
}

module.exports = { runTests };