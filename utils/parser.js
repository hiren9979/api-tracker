const fs = require('fs');
const readline = require('readline');

class LogParser {
  constructor() {
    this.cache = new Map();
  }

  async parseLogFile(filePath) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Log file not found: ${filePath}`);
    }

    const entries = [];
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    for await (const line of rl) {
      try {
        const entry = JSON.parse(line);
        entries.push(entry);
      } catch (err) {
        // Skip malformed lines
        continue;
      }
    }

    return entries;
  }

  generateReport(entries) {
    if (!entries || entries.length === 0) {
      return {
        totalRequests: 0,
        avgResponseTime: 0,
        errorRate: 0,
        endpoints: {},
        statusCodes: {},
        methods: {},
        timeRange: null
      };
    }

    const stats = {
      totalRequests: entries.length,
      totalResponseTime: 0,
      errorCount: 0,
      endpoints: new Map(),
      statusCodes: new Map(),
      methods: new Map()
    };

    let minTime = new Date(entries[0].timestamp);
    let maxTime = new Date(entries[0].timestamp);

    entries.forEach(entry => {
      // Response time
      stats.totalResponseTime += entry.responseTime || 0;

      // Error count
      if (entry.status >= 400) {
        stats.errorCount++;
      }

      // Status codes
      const status = entry.status || 0;
      stats.statusCodes.set(status, (stats.statusCodes.get(status) || 0) + 1);

      // Methods
      const method = entry.method || 'UNKNOWN';
      stats.methods.set(method, (stats.methods.get(method) || 0) + 1);

      // Endpoint stats
      const endpoint = entry.url || '/';
      if (!stats.endpoints.has(endpoint)) {
        stats.endpoints.set(endpoint, {
          count: 0,
          totalResponseTime: 0,
          errorCount: 0,
          methods: new Map()
        });
      }

      const endpointStats = stats.endpoints.get(endpoint);
      endpointStats.count++;
      endpointStats.totalResponseTime += entry.responseTime || 0;
      
      if (entry.status >= 400) {
        endpointStats.errorCount++;
      }

      // Method per endpoint
      endpointStats.methods.set(method, (endpointStats.methods.get(method) || 0) + 1);

      // Time range
      const entryTime = new Date(entry.timestamp);
      if (entryTime < minTime) minTime = entryTime;
      if (entryTime > maxTime) maxTime = entryTime;
    });

    // Convert Maps to objects and calculate averages
    const report = {
      totalRequests: stats.totalRequests,
      avgResponseTime: Math.round(stats.totalResponseTime / stats.totalRequests),
      errorRate: Math.round((stats.errorCount / stats.totalRequests) * 100),
      timeRange: {
        start: minTime.toISOString(),
        end: maxTime.toISOString()
      },
      endpoints: {},
      statusCodes: Object.fromEntries(stats.statusCodes),
      methods: Object.fromEntries(stats.methods)
    };

    // Process endpoint stats
    stats.endpoints.forEach((endpointStats, endpoint) => {
      report.endpoints[endpoint] = {
        count: endpointStats.count,
        avgResponseTime: Math.round(endpointStats.totalResponseTime / endpointStats.count),
        errorRate: Math.round((endpointStats.errorCount / endpointStats.count) * 100),
        methods: Object.fromEntries(endpointStats.methods)
      };
    });

    return report;
  }

  formatReport(report) {
    const lines = [];
    
    lines.push('='.repeat(50));
    lines.push('API TRACKER LITE REPORT');
    lines.push('='.repeat(50));
    lines.push('');
    
    // Summary
    lines.push('SUMMARY:');
    lines.push(`  Total Requests: ${report.totalRequests}`);
    lines.push(`  Average Response Time: ${report.avgResponseTime}ms`);
    lines.push(`  Error Rate: ${report.errorRate}%`);
    
    if (report.timeRange) {
      const start = new Date(report.timeRange.start).toLocaleString();
      const end = new Date(report.timeRange.end).toLocaleString();
      lines.push(`  Time Range: ${start} - ${end}`);
    }
    
    lines.push('');
    
    // Status codes
    if (report.statusCodes && Object.keys(report.statusCodes).length > 0) {
      lines.push('STATUS CODES:');
      Object.entries(report.statusCodes)
        .sort(([a], [b]) => parseInt(a) - parseInt(b))
        .forEach(([code, count]) => {
          const percentage = report.totalRequests > 0 ? Math.round((count / report.totalRequests) * 100) : 0;
          lines.push(`  ${code}: ${count} (${percentage}%)`);
        });
      lines.push('');
    }
    
    // Methods
    if (report.methods && Object.keys(report.methods).length > 0) {
      lines.push('HTTP METHODS:');
      Object.entries(report.methods)
        .sort(([a], [b]) => b[1] - a[1])
        .forEach(([method, count]) => {
          const percentage = report.totalRequests > 0 ? Math.round((count / report.totalRequests) * 100) : 0;
          lines.push(`  ${method}: ${count} (${percentage}%)`);
        });
      lines.push('');
    }
    
    // Top endpoints
    if (report.endpoints && Object.keys(report.endpoints).length > 0) {
      lines.push('TOP ENDPOINTS:');
      Object.entries(report.endpoints)
        .sort(([a], [b]) => b[1].count - a[1].count)
        .slice(0, 10)
        .forEach(([endpoint, stats]) => {
          lines.push(`  ${endpoint}:`);
          lines.push(`    Requests: ${stats.count}`);
          lines.push(`    Avg Response Time: ${stats.avgResponseTime}ms`);
          lines.push(`    Error Rate: ${stats.errorRate}%`);
          lines.push(`    Methods: ${Object.keys(stats.methods || {}).join(', ')}`);
          lines.push('');
        });
    } else {
      lines.push('No endpoint data available.');
    }
    
    return lines.join('\n');
  }
}

module.exports = LogParser;
