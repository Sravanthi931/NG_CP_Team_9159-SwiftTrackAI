const assert = require('node:assert/strict');
const test = require('node:test');
const chatbot = require('../../main/resources/static/js/chatbot-engine.js');

const shipment = {
  id: 21,
  trackingNumber: 'ST-1234ABCD',
  status: 'IN_TRANSIT',
  currentLocation: 'Hyderabad sorting centre',
  expectedDelivery: '2026-12-12',
  estimatedDeliveryStart: '09:00:00',
  estimatedDeliveryEnd: '17:00:00',
  delayReason: null
};

test('offers English, Telugu, and Hindi and validates text against the selected language', () => {
  assert.deepEqual(Object.keys(chatbot.languages), ['en', 'te', 'hi']);
  assert.deepEqual(
    Object.fromEntries(Object.entries(chatbot.languages).map(([key, value]) => [key, value.locale])),
    { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' }
  );
  assert.equal(chatbot.isEnglishText('Where is shipment ST-1234ABCD?'), true);
  assert.equal(chatbot.isLanguageText('నా పార్సెల్ ఎక్కడ ఉంది?', 'te'), true);
  assert.equal(chatbot.isLanguageText('मेरा पार्सल कहाँ है?', 'hi'), true);
  assert.equal(chatbot.isLanguageText('मेरा पार्सल कहाँ है?', 'te'), false);
  assert.equal(chatbot.isLanguageText('నా పార్సెల్ ఎక్కడ ఉంది?', 'hi'), false);

  const reply = chatbot.buildReply({ intent: 'languageMismatch', language: 'en' });
  assert.match(reply.text, /Please ask your question in English/);
  assert.equal(reply.spoken, reply.text);
});

test('detects English shipment questions and returns the live shipment values', () => {
  assert.equal(chatbot.detectIntent('Where is shipment ST-1234ABCD?'), 'location');
  assert.equal(chatbot.detectIntent('What is the status of my shipment?'), 'status');
  assert.equal(chatbot.detectIntent('When will it arrive?'), 'eta');

  const intent = chatbot.detectIntent('Where is shipment ST-1234ABCD?');
  const selection = chatbot.selectShipment('Where is shipment ST-1234ABCD?', [shipment], {}, intent);
  const reply = chatbot.buildReply({ intent, shipments: [shipment], selection });
  assert.match(reply.text, /Hyderabad sorting centre/);
  assert.match(reply.text, /ST-1234ABCD/);
  assert.equal(reply.spoken, reply.text);
});

test('explains common SwiftTrack account, booking, tracking, delivery, and role questions', () => {
  const questions = [
    ['What is SwiftTrack?', /courier booking and shipment visibility app/],
    ['How do I reset my password?', /Forgot password/],
    ['How do I book a parcel?', /New shipment/],
    ['How much does shipping cost?', /120 \+ 55 per kg/],
    ['How long does standard delivery take?', /three-day estimate/],
    ['How does tracking work?', /does not provide live GPS tracking/],
    ['Are delivery estimates guaranteed?', /not guarantees/],
    ['What can a delivery agent do?', /read-only assigned-route view/],
    ['How do notifications work?', /notifies the sender and registered receiver/]
  ];

  for (const [question, expected] of questions) {
    const intent = chatbot.detectIntent(question);
    assert.match(intent, /^applicationHelp:/, question);
    const topic = intent.split(':')[1];
    const reply = chatbot.buildReply({ intent: 'applicationHelp', topic });
    assert.match(reply.text, expected, question);
    assert.equal(reply.spoken, reply.text);
  }
});

test('uses the active shipment for a follow-up and asks which shipment when ambiguous', () => {
  const secondShipment = { ...shipment, id: 22, trackingNumber: 'ST-5678EFGH', currentLocation: 'Dublin hub' };
  const question = 'When will it arrive?';
  const intent = chatbot.detectIntent(question);

  const followUpSelection = chatbot.selectShipment(question, [shipment, secondShipment], {
    activeShipmentId: 22
  }, intent);
  const followUp = chatbot.buildReply({
    intent,
    shipments: [shipment, secondShipment],
    selection: followUpSelection,
    context: { activeShipmentId: 22 }
  });
  assert.match(followUp.text, /ST-5678EFGH/);
  assert.match(followUp.text, /12 December 2026/);

  const ambiguous = chatbot.selectShipment(question, [shipment, secondShipment], {}, intent);
  const clarification = chatbot.buildReply({ intent, shipments: [shipment, secondShipment], selection: ambiguous });
  assert.match(clarification.text, /Which shipment/);
});

test('detects Telugu and Hindi courier questions and replies in the selected language', () => {
  const cases = [
    {
      language: 'te',
      question: 'నా పార్సెల్ ఎక్కడ ఉంది?',
      intent: 'location',
      expected: /చివరిగా నమోదు చేసిన స్థానం/
    },
    {
      language: 'te',
      question: 'డెలివరీ ఆలస్యం అయిందా?',
      intent: 'delay',
      expected: /ఆలస్యం నమోదు కాలేదు/
    },
    {
      language: 'te',
      question: 'పార్సెల్ ఎలా బుక్ చేయాలి?',
      intent: 'booking',
      expected: /పార్సెల్ బుక్ చేయడానికి/
    },
    {
      language: 'te',
      question: 'హలో వినిపిస్తుందా',
      intent: 'greeting',
      expected: /నమస్కారం!/
    },
    {
      language: 'te',
      question: 'కట్ చేయడం ఎలా ఆర్డర్',
      intent: 'booking',
      expected: /పార్సెల్ బుక్ చేయడానికి/
    },
    {
      language: 'hi',
      question: 'मेरा पार्सल कहाँ है?',
      intent: 'location',
      expected: /आखिरी दर्ज जगह/
    },
    {
      language: 'hi',
      question: 'मेरी शिपमेंट की स्थिति क्या है?',
      intent: 'status',
      expected: /की स्थिति: रास्ते में है/
    },
    {
      language: 'hi',
      question: 'पार्सल कैसे बुक करें?',
      intent: 'applicationHelp:booking',
      expected: /डैशबोर्ड पर “नई शिपमेंट”/
    },
    {
      language: 'hi',
      question: 'पार्सल कितने दिन में पहुँचेगा?',
      intent: 'eta',
      expected: /अनुमानित डिलीवरी/
    },
    {
      language: 'hi',
      question: 'मेरा पार्सल देर से क्यों आ रहा है?',
      intent: 'delay',
      expected: /ट्रैकिंग इतिहास व सूचनाएँ देखें/
    },
    {
      language: 'hi',
      question: 'मैं पार्सल कैसे बुक करूँ?',
      intent: 'applicationHelp:booking',
      expected: /डैशबोर्ड पर “नई शिपमेंट”/
    },
    {
      language: 'hi',
      question: 'पासवर्ड कैसे बदलें?',
      intent: 'applicationHelp:accounts',
      expected: /पासवर्ड भूल गए/
    },
    {
      language: 'hi',
      question: 'डिलीवरी एजेंट क्या कर सकता है?',
      intent: 'applicationHelp:roles',
      expected: /सौंपा गया मार्ग/
    }
  ];

  for (const { language, question, intent: expectedIntent, expected } of cases) {
    const intent = chatbot.detectIntent(question, language);
    assert.equal(intent, expectedIntent, question);
    const selection = chatbot.selectShipment(question, [shipment], {}, intent);
    const reply = chatbot.buildReply({
      intent,
      language,
      shipments: [shipment],
      selection
    });
    assert.match(reply.text, expected, question);
    assert.equal(reply.spoken, reply.text);
    assert.doesNotMatch(reply.text, /Current location|latest recorded location|No delay is recorded|To book a parcel/);
  }

  const hindiReplies = cases
    .filter(item => item.language === 'hi')
    .map(({ question }) => {
      const intent = chatbot.detectIntent(question, 'hi');
      const topic = intent.startsWith('applicationHelp:') ? intent.split(':')[1] : undefined;
      return chatbot.buildReply({
        intent,
        topic,
        language: 'hi',
        shipments: [shipment],
        selection: { type: 'one', shipment }
      }).text;
    });
  const hindiIntents = cases
    .filter(item => item.language === 'hi')
    .map(item => chatbot.detectIntent(item.question, 'hi'));
  assert.equal(new Set(hindiReplies).size, new Set(hindiIntents).size);
});

test('localizes missing records and errors without exposing untranslated notification text', () => {
  const mismatch = chatbot.buildReply({ intent: 'languageMismatch', language: 'hi' });
  assert.match(mismatch.text, /कृपया चुनी हुई भाषा हिंदी में/);
  const empty = chatbot.buildReply({ intent: 'notifications', language: 'te', notifications: [] });
  assert.match(empty.text, /నోటిఫికేషన్‌లు లేవు/);
  const latest = chatbot.buildReply({
    intent: 'notifications',
    language: 'hi',
    notifications: [{ createdAt: '2026-12-12T10:00:00', message: 'Shipment ST-1234ABCD updated: status is now delayed.' }]
  });
  assert.match(latest.text, /ST-1234ABCD के बारे में नई सूचना/);
  assert.doesNotMatch(latest.text, /status is now delayed/);
  const unknownHindi = chatbot.buildReply({ intent: 'unknown', language: 'hi' });
  assert.match(unknownHindi.text, /कृपया.*हिंदी में.*दोबारा पूछें/);
});

test('does not invent shipment or notification data that is absent from account records', () => {
  const unknownTracking = chatbot.selectShipment('Where is ST-9999ZZZZ?', [shipment], {}, 'location');
  const notFound = chatbot.buildReply({
    intent: 'location',
    shipments: [shipment],
    selection: unknownTracking
  });
  assert.match(notFound.text, /not among the shipments linked to your account/);

  const noNotifications = chatbot.buildReply({ intent: 'notifications', notifications: [] });
  assert.match(noNotifications.text, /no notifications/i);
  assert.equal(noNotifications.spoken, noNotifications.text);
});
