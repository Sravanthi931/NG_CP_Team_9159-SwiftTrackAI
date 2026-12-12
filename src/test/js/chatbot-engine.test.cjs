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

test('English is the only chatbot language and non-English scripts are rejected', () => {
  assert.deepEqual(Object.keys(chatbot.languages), ['en']);
  assert.equal(chatbot.languages.en.locale, 'en-US');
  assert.equal(chatbot.isEnglishText('Where is shipment ST-1234ABCD?'), true);
  assert.equal(chatbot.detectIntent('నా పార్సెల్ ఎక్కడ ఉంది?'), 'englishOnly');
  assert.equal(chatbot.detectIntent('मेरा पार्सल कहाँ है?'), 'englishOnly');

  const reply = chatbot.buildReply({ intent: 'englishOnly' });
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
  assert.match(followUp.text, /December 12, 2026/);

  const ambiguous = chatbot.selectShipment(question, [shipment, secondShipment], {}, intent);
  const clarification = chatbot.buildReply({ intent, shipments: [shipment, secondShipment], selection: ambiguous });
  assert.match(clarification.text, /Which shipment/);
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
