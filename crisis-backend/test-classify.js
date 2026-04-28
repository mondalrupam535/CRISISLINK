require('dotenv').config();
const { classifyIncident } = require('./services/ai');

async function test() {
  console.log('\n--- Test 1: Manual Medical ---');
  try {
    const r = await classifyIncident({ type: 'Medical', room: '204', description: 'Guest chest pain', source: 'manual' });
    console.log('Result:', JSON.stringify(r, null, 2));
  } catch (e) {
    console.error('ERROR:', e.message);
    console.error(e.stack);
  }

  console.log('\n--- Test 2: Voice Security ---');
  try {
    const r = await classifyIncident({ type: 'Security', room: '512', description: '', source: 'voice' });
    console.log('Result:', JSON.stringify(r, null, 2));
  } catch (e) {
    console.error('ERROR:', e.message);
    console.error(e.stack);
  }
}

test();
