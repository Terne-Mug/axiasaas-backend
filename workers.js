/**
 * BullMQ Workers for Axia SaaS
 */

const { Worker } = require('bullmq');
const { createClient } = require('@supabase/supabase-js');
const { connection } = require('./queues');

// Mock Supabase for now (we'll add real connection later)
const supabase = {
  from: () => ({
    select: () => Promise.resolve({ data: [], error: null }),
    upsert: () => Promise.resolve({ error: null }),
  }),
};

// Mock email function
async function sendEmail(to, subject, html) {
  console.log(`\n📧 EMAIL WOULD BE SENT:`);
  console.log(`   To: ${to}`);
  console.log(`   Subject: ${subject}`);
  console.log(`   Body: ${html.substring(0, 100)}...\n`);
  return { success: true };
}

// WORKER 1: Email Queue
const emailWorker = new Worker('email-queue', async (job) => {
  const { data } = job;
  console.log(`[Email Worker] Processing: ${data.subject}`);
  await sendEmail(data.to, data.subject, data.html);
  return { success: true };
}, { connection, concurrency: 5 });

// WORKER 2: Stripe Retry Queue
const stripeRetryWorker = new Worker('stripe-retry-queue', async (job) => {
  const { data } = job;
  console.log(`[Stripe Retry] Attempt ${job.attemptsMade + 1}: ${data.action}`);
  return { success: true };
}, { connection, concurrency: 3 });

// WORKER 3: CRA Tax Monitor Queue (YOUR KILLER FEATURE)
const taxMonitorWorker = new Worker('tax-monitor-queue', async (job) => {
  const { data } = job;
  const { tenantId, year = new Date().getFullYear() } = data;
  
  console.log(`[Tax Monitor] 🚨 CHECKING CRA THRESHOLD for ${tenantId}`);
  
  // Mock revenue calculation
  const mockRevenue = Math.random() * 35000;
  const THRESHOLD = 30000;
  
  console.log(`   YTD Revenue: $${mockRevenue.toFixed(2)}`);
  console.log(`   Threshold: $${THRESHOLD}`);
  console.log(`   Percent: ${((mockRevenue / THRESHOLD) * 100).toFixed(1)}%`);
  
  if (mockRevenue >= THRESHOLD) {
    console.log(`   ⚠️ CRITICAL: Over $30K! Must register for GST/HST!`);
    await queueEmail({
      to: process.env.NOTIFY_EMAIL,
      subject: `🚨 CRA ALERT: ${tenantId} exceeded $30K`,
      html: `<p>Revenue: $${mockRevenue.toFixed(2)}</p><p>Register for GST/HST immediately.</p>`,
    });
  } else if (mockRevenue >= 25000) {
    console.log(`   ⚠️ WARNING: Approaching $30K threshold`);
  } else {
    console.log(`   ✅ Safe: Below threshold`);
  }
  
  return { tenantId, year, revenue: mockRevenue, threshold: THRESHOLD };
}, { connection, concurrency: 2 });

// WORKER 4: Analytics Queue
const analyticsWorker = new Worker('analytics-queue', async (job) => {
  const { data } = job;
  console.log(`[Analytics] Aggregating for tenant ${data.tenantId}`);
  return { success: true };
}, { connection, concurrency: 2 });

// WORKER 5: Invoice Queue
const invoiceWorker = new Worker('invoice-queue', async (job) => {
  const { data } = job;
  console.log(`[Invoice] Generating for booking ${data.bookingRef}`);
  return { success: true };
}, { connection, concurrency: 2 });

// WORKER 6: PDF Export Queue
const pdfExportWorker = new Worker('pdf-export-queue', async (job) => {
  const { data } = job;
  console.log(`[PDF Export] Exporting ${data.type}`);
  return { success: true };
}, { connection, concurrency: 2 });

// WORKER 7: Reminder Queue
const reminderWorker = new Worker('reminder-queue', async (job) => {
  const { data } = job;
  console.log(`[Reminder] Sending ${data.reminderType} for booking ${data.bookingId}`);
  return { success: true };
}, { connection, concurrency: 5 });

// WORKER 8: Cleanup Queue
const cleanupWorker = new Worker('cleanup-queue', async (job) => {
  const { data } = job;
  console.log(`[Cleanup] Removing ${data.table} records older than ${data.olderThanDays} days`);
  return { success: true };
}, { connection, concurrency: 1 });

// Worker event logging
const workers = [emailWorker, stripeRetryWorker, taxMonitorWorker, analyticsWorker, invoiceWorker, pdfExportWorker, reminderWorker, cleanupWorker];
workers.forEach(w => {
  w.on('completed', (job) => console.log(`✅ [${w.name}] Job ${job.id} done`));
  w.on('failed', (job, err) => console.error(`❌ [${w.name}] Job failed: ${err.message}`));
});

console.log('\n╔══════════════════════════════════════════════════════════╗');
console.log('║     🚀 AXIA WORKERS — ALL 8 QUEUES RUNNING              ║');
console.log('╠══════════════════════════════════════════════════════════╣');
console.log('║  ✅ Email Queue                                          ║');
console.log('║  ✅ Stripe Retry Queue                                   ║');
console.log('║  ✅ CRA Tax Monitor Queue (KILLER FEATURE)               ║');
console.log('║  ✅ Analytics Queue                                      ║');
console.log('║  ✅ Invoice Queue                                        ║');
console.log('║  ✅ PDF Export Queue                                     ║');
console.log('║  ✅ Booking Reminder Queue                               ║');
console.log('║  ✅ Cleanup Queue                                        ║');
console.log('╚══════════════════════════════════════════════════════════╝\n');

module.exports = workers;