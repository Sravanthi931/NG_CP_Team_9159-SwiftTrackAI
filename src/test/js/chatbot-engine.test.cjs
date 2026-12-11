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

test('detects shipment questions in English, Telugu, and Hindi', () => {
  assert.equal(chatbot.detectIntent('Where is shipment ST-1234ABCD?'), 'location');
  assert.equal(chatbot.detectIntent('నా పార్సెల్ ఎక్కడ ఉంది?'), 'location');
  assert.equal(chatbot.detectIntent('मेरा पार्सल कहाँ है?'), 'location');
  assert.equal(chatbot.detectIntent('मेरे शिपमेंट की स्थिति क्या है?'), 'status');
  assert.equal(chatbot.detectIntent('నా షిప్‌మెంట్ ఎప్పుడు వస్తుంది?'), 'eta');
});

test('returns English text with localized speech and live shipment values', () => {
  for (const language of ['en', 'te', 'hi']) {
    const intent = chatbot.detectIntent(language === 'te' ? 'నా పార్సెల్ ఎక్కడ ఉంది?' : 'Where is my shipment?');
    const selection = chatbot.selectShipment('Where is my shipment?', [shipment], {}, intent);
    const reply = chatbot.buildReply({
      intent,
      language,
      shipments: [shipment],
      selection
    });

    assert.match(reply.text, /Hyderabad sorting centre/);
    assert.match(reply.text, /ST-1234ABCD/);
    assert.match(reply.spoken, /Hyderabad sorting centre/);
    if (language !== 'en') {
      assert.notEqual(reply.spoken, reply.text);
    }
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
    language: 'en',
    shipments: [shipment, secondShipment],
    selection: followUpSelection,
    context: { activeShipmentId: 22 }
  });
  assert.match(followUp.text, /ST-5678EFGH/);
  assert.match(followUp.text, /December 12, 2026/);

  const ambiguous = chatbot.selectShipment(question, [shipment, secondShipment], {}, intent);
  const clarification = chatbot.buildReply({
    intent,
    language: 'en',
    shipments: [shipment, secondShipment],
    selection: ambiguous
  });
  assert.match(clarification.text, /Which shipment/);
});

test('does not invent a shipment or notification that is absent from account data', () => {
  const unknownTracking = chatbot.selectShipment('Where is ST-9999ZZZZ?', [shipment], {}, 'location');
  const notFound = chatbot.buildReply({
    intent: 'location',
    language: 'en',
    shipments: [shipment],
    selection: unknownTracking
  });
  assert.match(notFound.text, /not among the shipments linked to your account/);

  const noNotifications = chatbot.buildReply({
    intent: 'notifications',
    language: 'hi',
    notifications: []
  });
  assert.match(noNotifications.text, /no notifications/i);
  assert.match(noNotifications.spoken, /सूचना/);
});

test('keeps every visible response in English while localizing voice replies', () => {
  const replies = [
    chatbot.buildReply({ intent: 'greeting', language: 'te' }),
    chatbot.buildReply({ intent: 'unknown', language: 'hi' }),
    chatbot.buildReply({ intent: 'status', language: 'hi', shipments: [], selection: { type: 'none' } }),
    chatbot.buildReply({ intent: 'location', language: 'te', shipments: [shipment], selection: { type: 'notFound', tracking: 'ST-9999ZZZZ' } }),
    chatbot.buildReply({ intent: 'status', language: 'te', shipments: [shipment, { ...shipment, id: 22 }], selection: { type: 'ambiguous' } }),
    chatbot.buildReply({
      intent: 'notifications',
      language: 'hi',
      notifications: [{ message: 'Package is out for delivery', createdAt: '2026-12-10T09:00:00' }]
    })
  ];

  for (const reply of replies) {
    assert.match(reply.text, /^[\x00-\x7F]*$/);
    assert.ok(reply.spoken.length > 0);
  }
  assert.match(replies[5].text, /Package is out for delivery/);
  assert.match(replies[5].spoken, /सूचना/);
});
