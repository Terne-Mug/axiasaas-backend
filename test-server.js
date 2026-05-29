/**
 * Test Server for Axia Phase 1
 */

require('dotenv').config();
const express = require('express');
const { queueEmail, queueTaxMonitor, queueInvoice, getQueueMetrics } = require('./queues');

// Load workers
require('./workers');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// Test email queue
app.post('/test/email', async (req, res) => {
  try {
    const job = await queueEmail({
      to: process.env.NOTIFY_EMAIL || 'test@example.com',
      subject: 'Axia Test Email from BullMQ',
      html: '<p>Test email from your Axia queue system!</p>',
    });
    res.json({ ok: true, jobId: job.id });
  } catch (error) {
    console.error('[Test] Email error:', error.message);
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Test CRA tax monitor
app.post('/test/tax', async (req, res) => {
  try {
    const tenantId = req.body?.tenantId || 'test-tenant-123';
    const year = req.body?.year || new Date().getFullYear();
    
    console.log(`[Test] Queuing tax check for ${tenantId}, ${year}`);
    
    const job = await queueTaxMonitor({
      tenantId: tenantId,
      year: year,
    });
    res.json({ ok: true, jobId: job.id });
  } catch (error) {
    console.error('[Test] Tax error:', error.message);
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Test invoice queue
app.post('/test/invoice', async (req, res) => {
  try {
    const job = await queueInvoice({
      bookingRef: req.body?.bookingRef || 'TEST-BOOKING-001',
      tenantId: req.body?.tenantId || 'test-tenant-123',
    });
    res.json({ ok: true, jobId: job.id });
  } catch (error) {
    console.error('[Test] Invoice error:', error.message);
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Queue metrics
app.get('/metrics', async (req, res) => {
  try {
    const metrics = await getQueueMetrics();
    res.json(metrics);
  } catch (error) {
    console.error('[Test] Metrics error:', error.message);
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Axia SaaS Phase 1',
    status: 'running',
    version: '1.0.0',
    queues: ['email', 'stripe-retry', 'tax-monitor', 'analytics', 'invoice', 'pdf-export', 'reminder', 'cleanup'],
    endpoints: {
      health: 'GET /health',
      metrics: 'GET /metrics',
      testEmail: 'POST /test/email',
      testTax: 'POST /test/tax',
      testInvoice: 'POST /test/invoice',
    },
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════════════════════╗`);
  console.log(`║     🚀 AXIA PHASE 1 — TEST SERVER RUNNING               ║`);
  console.log(`╠══════════════════════════════════════════════════════════╣`);
  console.log(`║  📍 Server: http://localhost:${PORT}                      ║`);
  console.log(`╚══════════════════════════════════════════════════════════╝\n`);
});