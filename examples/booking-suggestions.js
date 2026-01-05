require('dotenv').config();
const Dispatch9Client = require('../src/client');

async function bookingSuggestionsExample() {
  console.log('🚀 Dispatch9 SDK - Booking Suggestions Example');

  try {
    const dispatch9 = new Dispatch9Client({
      apiKey: process.env.DISPATCH9_API_KEY,
      baseURL: process.env.DISPATCH9_BASE_URL || 'http://localhost:3001'
    });

    // Input: user provides only location (query or lat/lng), duration and horizon
    const location = { query: process.env.D9_BOOKING_QUERY || 'Riyadh Park Mall' };
    const durationMinutes = Number(process.env.D9_BOOKING_DURATION || 60);
    const horizonDays = Number(process.env.D9_BOOKING_HORIZON || 30);

    console.log('📍 Location:', location);
    console.log('⏱️  Duration:', durationMinutes, 'minutes');
    console.log('🗓️  Horizon:', horizonDays, 'days');

    const suggestions = await dispatch9.suggestBookingSlots({
      location,
      durationMinutes,
      horizonDays,
      stepMinutes: 15,
      maxSlotsPerWorker: 9
    });

    if (!suggestions || suggestions.length === 0) {
      console.log('ℹ️  No workers or suggestions available.');
      return;
    }

    console.log('\n📋 Suggested booking slots (top 3 per worker):');
    suggestions.forEach((w, i) => {
      console.log(`\n${i + 1}. ${w.workerName} (${w.workerId})`);
      if (!w.slots || w.slots.length === 0) {
        console.log('   No suitable slots');
        return;
      }
      w.slots.slice(0, 3).forEach((s, idx) => {
        const start = new Date(s.start).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        const end = new Date(s.end).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        console.log(`   ${idx + 1}) ${start} - ${end} • travel ~${s.travelMinutes}m${typeof s.travelKm === 'number' ? ` • ${s.travelKm}km` : ''}`);
      });
    });

  } catch (error) {
    console.error('❌ Booking suggestions example failed:', error.message);
    if (error.message.includes('API key')) {
      console.error('   Ensure DISPATCH9_API_KEY is set in .env');
    }
  }
}

if (require.main === module) {
  bookingSuggestionsExample();
}

module.exports = bookingSuggestionsExample;


