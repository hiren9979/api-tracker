#!/usr/bin/env node

const path = require('path');
const LogParser = require('../utils/parser');

async function main() {
  const args = process.argv.slice(2);
  let logFilePath = './logs/api.log';
  
  // Parse command line arguments
  if (args.length > 0) {
    if (args[0] === '--help' || args[0] === '-h') {
      showHelp();
      return;
    }
    
    if (args[0] === '--version' || args[0] === '-v') {
      showVersion();
      return;
    }
    
    // If first argument is "report", skip it
    if (args[0] === 'report') {
      if (args.length > 1) {
        logFilePath = args[1];
      }
    } else {
      // First argument is log file path
      logFilePath = args[0];
    }
  }
  
  // Resolve relative paths
  if (!path.isAbsolute(logFilePath)) {
    logFilePath = path.resolve(process.cwd(), logFilePath);
  }
  
  try {
    const parser = new LogParser();
    const entries = await parser.parseLogFile(logFilePath);
    const report = parser.generateReport(entries);
    const formattedReport = parser.formatReport(report);
    
    console.log(formattedReport);
    
    // Exit with appropriate code
    if (report.totalRequests === 0) {
      process.exit(1);
    }
    
  } catch (error) {
    console.error('Error generating report:', error.message);
    process.exit(1);
  }
}

function showHelp() {
  console.log(`
API Tracker Lite - Generate reports from API request logs

USAGE:
  api-tracker-lite [log-file-path]
  api-tracker-lite --help
  api-tracker-lite --version

ARGUMENTS:
  log-file-path    Path to the log file (default: ./logs/api.log)

OPTIONS:
  -h, --help       Show this help message
  -v, --version    Show version number

EXAMPLES:
  api-tracker-lite                    # Use default log file
  api-tracker-lite ./logs/api.log     # Specify custom log file
  api-tracker-lite /var/log/api.log   # Use absolute path

LOG FORMAT:
  The log file should contain one JSON object per line (JSONL format).
  Each entry should include: method, url, status, responseTime, timestamp

REPORT INCLUDES:
  - Total requests
  - Average response time
  - Error rate
  - Status code distribution
  - HTTP method distribution
  - Top endpoints with detailed stats
`);
}

function showVersion() {
  const packagePath = path.join(__dirname, '../package.json');
  try {
    const packageJson = require(packagePath);
    console.log(`api-tracker-lite v${packageJson.version}`);
  } catch (error) {
    console.log('api-tracker-lite v1.0.0');
  }
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Unexpected error:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
  process.exit(1);
});

// Run main function
if (require.main === module) {
  main();
}

module.exports = { main, showHelp, showVersion };
