require('dotenv').config();

const key   = process.env.GROQ_API_KEY;
const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';

console.log('Key prefix :', key ? key.substring(0, 12) + '...' : 'MISSING');
console.log('Model      :', model);

fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + key,
  },
  body: JSON.stringify({
    model,
    max_tokens: 150,
    temperature: 0.1,
    messages: [{ role: 'user', content: 'Respond with valid JSON only: {"status":"ok"}' }],
  }),
})
  .then(r => {
    console.log('HTTP Status:', r.status, r.statusText);
    return r.json();
  })
  .then(data => {
    if (data.error) {
      console.error('Groq error:', JSON.stringify(data.error, null, 2));
    } else {
      console.log('Success! Reply:', data.choices?.[0]?.message?.content);
    }
  })
  .catch(e => console.error('Network error:', e.message));
