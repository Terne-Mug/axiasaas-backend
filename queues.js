/**
 * BullMQ Queue Configuration for Axia SaaS
 * 8 queues matching the architecture map
 */

const { Queue } = require('bullmq');
const Redis = require('ioredis');

// Redis connection
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const connection = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
});

// Test connection
connection.on('connect', () => console.log('[Redis] Connected'));
connection.on('error', (err) => console.error('[Redis] Error:', err.message));

// ─────────────────────────────────────────────────────────────
// 8 QUEUES (as per Axia architecture map)
// ─────────────────────────────────────────────────────────────

const emailQueue = new Queue('email-queue', { connection });
const stripeRetryQueue = new Queue('stripe-retry-queue', { connection });
const taxMonitorQueue = new Queue('tax-monitor-queue', { connection });
const analyticsQueue = new Queue('analytics-queue', { connection });
const invoiceQueue = new Queue('invoice-queue', { connection });
const pdfExportQueue = new Queue('pdf-export-queue', { connection });
const reminderQueue = new Queue('reminder-queue', { connection });
const cleanupQueue = new Queue('cleanup-queue', { connection });

// ─────────────────────────────────────────────────────────────
// Job Producers
// ─────────────────────────────────────────────────────────────

async function queueEmail(data) {
  return emailQueue.add('send-email', data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
  });
}

async function queueStripeRetry(data) {
  return stripeRetryQueue.add('stripe-retry', data, {
    attempts: 5,
    backoff: { type: 'exponential', delay: 30000 },
    removeOnComplete: true,
  });
}

async function queueTaxMonitor(data) {
  return taxMonitorQueue.add('check-tax-threshold', data, {
    attempts: 2,
    backoff: { type: 'exponential', delay: 10000 },
    removeOnComplete: true,
  });
}

async function queueAnalytics(data) {
  return analyticsQueue.add('aggregate-analytics', data, {
    attempts: 2,
    backoff: { type: 'exponential', delay: 10000 },
    removeOnComplete: true,
  });
}

async function queueInvoice(data) {
  return invoiceQueue.add('generate-invoice', data, {
    attempts: 3,
    backoff: { type: 'fixed', delay: 15000 },
    removeOnComplete: true,
  });
}

async function queuePdfExport(data) {
  return pdfExportQueue.add('export-pdf', data, {
    attempts: 2,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
  });
}

async function queueReminder(data) {
  return reminderQueue.add('send-reminder', data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
  });
}

async function queueCleanup(data) {
  return cleanupQueue.add('cleanup-records', data, {
    attempts: 1,
    removeOnComplete: true,
  });
}

// ─────────────────────────────────────────────────────────────
// Queue Metrics
// ─────────────────────────────────────────────────────────────

async function getQueueMetrics() {
  const [email, stripe, tax, analytics, invoice, pdf, reminder, cleanup] = await Promise.all([
    emailQueue.getJobCounts(),
    stripeRetryQueue.getJobCounts(),
    taxMonitorQueue.getJobCounts(),
    analyticsQueue.getJobCounts(),
    invoiceQueue.getJobCounts(),
    pdfExportQueue.getJobCounts(),
    reminderQueue.getJobCounts(),
    cleanupQueue.getJobCounts(),
  ]);

  return {
    email,
    stripeRetry: stripe,
    taxMonitor: tax,
    analytics,
    invoice,
    pdfExport: pdf,
    reminder,
    cleanup,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  connection,
  emailQueue,
  stripeRetryQueue,
  taxMonitorQueue,
  analyticsQueue,
  invoiceQueue,
  pdfExportQueue,
  reminderQueue,
  cleanupQueue,
  queueEmail,
  queueStripeRetry,
  queueTaxMonitor,
  queueAnalytics,
  queueInvoice,
  queuePdfExport,
  queueReminder,
  queueCleanup,
  getQueueMetrics,
};