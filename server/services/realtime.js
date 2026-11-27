const os = require('os');
const { WebSocketServer } = require('ws');

let wss = null;
let trafficWindowBytes = 0;
let lastCpuTimes = getCpuTimes();
const trafficHistory = [];

function getCpuTimes() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    for (const type of Object.keys(cpu.times)) {
      total += cpu.times[type];
    }
    idle += cpu.times.idle;
  }
  return { idle, total };
}

function getCpuUsagePercent() {
  const current = getCpuTimes();
  const idleDiff = current.idle - lastCpuTimes.idle;
  const totalDiff = current.total - lastCpuTimes.total;
  lastCpuTimes = current;
  if (totalDiff <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((1 - idleDiff / totalDiff) * 100)));
}

function recordNetworkTraffic(bytes) {
  if (bytes > 0) trafficWindowBytes += bytes;
}

function getSystemMetrics(extra = {}) {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const cpuPercent = getCpuUsagePercent();
  const throughputBytesPerSec = Math.round(trafficWindowBytes / 3);
  trafficWindowBytes = 0;

  const sample = {
    timestamp: new Date().toISOString(),
    cpuPercent,
    cpuCores: os.cpus().length,
    memTotalBytes: totalMem,
    memUsedBytes: usedMem,
    memPercent: Math.round((usedMem / totalMem) * 100),
    uptimeSeconds: Math.round(os.uptime()),
    platform: `${os.type()} ${os.release()}`,
    hostname: os.hostname(),
    throughputBytesPerSec,
    wsClients: wss ? wss.clients.size : 0,
    ...extra
  };

  trafficHistory.push({
    time: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
    cpu: cpuPercent,
    mem: sample.memPercent,
    throughputKBps: Number((throughputBytesPerSec / 1024).toFixed(1))
  });
  if (trafficHistory.length > 20) trafficHistory.shift();

  return { ...sample, trafficHistory: [...trafficHistory] };
}

function initWebSocketServer(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({
      type: 'CONNECTED',
      payload: {
        message: 'Đã kết nối Real-time WebSocket Server',
        timestamp: new Date().toISOString()
      }
    }));
  });

  // Broadcast live hardware & network metrics every 3 seconds
  setInterval(() => {
    if (!wss || wss.clients.size === 0) return;
    const metrics = getSystemMetrics();
    broadcastEvent('SYSTEM_METRICS', metrics);
  }, 3000);

  return wss;
}

function broadcastEvent(type, payload) {
  if (!wss) return;
  const message = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      try {
        client.send(message);
      } catch { }
    }
  });
}

module.exports = {
  initWebSocketServer,
  broadcastEvent,
  recordNetworkTraffic,
  getSystemMetrics
};

