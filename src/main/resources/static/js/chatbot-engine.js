(function (root, factory) {
  const engine = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = engine;
  } else {
    root.SwiftTrackChatbot = engine;
  }
}(globalThis, function () {
  const languages = {
    en: { label: 'English', locale: 'en-US' },
    te: { label: 'తెలుగు', locale: 'te-IN' },
    hi: { label: 'हिंदी', locale: 'hi-IN' }
  };

  const statusLabels = {
    en: {
      BOOKED: 'booked',
      BOOKING_CONFIRMED: 'booking confirmed',
      PICKUP_SCHEDULED: 'pickup scheduled',
      PICKED_UP: 'picked up',
      AT_ORIGIN_HUB: 'at origin hub',
      ARRIVED_AT_SORTING_FACILITY: 'arrived at sorting facility',
      IN_TRANSIT: 'in transit',
      REACHED_DESTINATION_CITY: 'reached destination city',
      AT_DESTINATION_HUB: 'at destination hub',
      OUT_FOR_DELIVERY: 'out for delivery',
      DELIVERY_ATTEMPTED: 'delivery attempted',
      DELIVERED: 'delivered',
      DELAYED: 'delayed',
      RETURNED_TO_SENDER: 'returned to sender',
      CANCELLED: 'cancelled'
    },
    te: {
      BOOKED: 'బుక్ చేయబడింది',
      BOOKING_CONFIRMED: 'బుకింగ్ నిర్ధారించబడింది',
      PICKUP_SCHEDULED: 'పికప్ షెడ్యూల్ చేయబడింది',
      PICKED_UP: 'పార్సెల్ తీసుకున్నారు',
      AT_ORIGIN_HUB: 'ప్రారంభ కేంద్రంలో ఉంది',
      ARRIVED_AT_SORTING_FACILITY: 'సార్టింగ్ కేంద్రానికి చేరింది',
      IN_TRANSIT: 'రవాణాలో ఉంది',
      REACHED_DESTINATION_CITY: 'గమ్య నగరానికి చేరింది',
      AT_DESTINATION_HUB: 'గమ్య కేంద్రంలో ఉంది',
      OUT_FOR_DELIVERY: 'డెలివరీకి బయలుదేరింది',
      DELIVERY_ATTEMPTED: 'డెలివరీ ప్రయత్నించారు',
      DELIVERED: 'డెలివరీ పూర్తయింది',
      DELAYED: 'ఆలస్యమైంది',
      RETURNED_TO_SENDER: 'పంపిన వారికి తిరిగి పంపబడింది',
      CANCELLED: 'రద్దు చేయబడింది'
    },
    hi: {
      BOOKED: 'बुक किया गया',
      BOOKING_CONFIRMED: 'बुकिंग की पुष्टि हुई',
      PICKUP_SCHEDULED: 'पिकअप तय हुआ',
      PICKED_UP: 'पार्सल ले लिया गया',
      AT_ORIGIN_HUB: 'प्रारंभिक केंद्र पर है',
      ARRIVED_AT_SORTING_FACILITY: 'सॉर्टिंग केंद्र पहुँच गया',
      IN_TRANSIT: 'रास्ते में है',
      REACHED_DESTINATION_CITY: 'गंतव्य शहर पहुँच गया',
      AT_DESTINATION_HUB: 'गंतव्य केंद्र पर है',
      OUT_FOR_DELIVERY: 'डिलीवरी के लिए निकला है',
      DELIVERY_ATTEMPTED: 'डिलीवरी का प्रयास हुआ',
      DELIVERED: 'डिलीवर हो गया',
      DELAYED: 'देरी से चल रहा है',
      RETURNED_TO_SENDER: 'भेजने वाले को लौटाया गया',
      CANCELLED: 'रद्द किया गया'
    }
  };

  const messages = {
    en: {
      greeting: 'Hi! Choose a shipment question or ask about status, location, delivery estimate, recent updates, or booking.',
      noShipments: 'There are no shipments linked to your account yet.',
      notFound: ({ tracking }) => `${tracking} is not among the shipments linked to your account. Check the number or ask the sender to confirm it.`,
      whichShipment: 'Which shipment do you mean? Please share its tracking number, or ask me to list your shipments first.',
      unknown: 'I can answer from your SwiftTrack records. Ask about shipment status, location, estimated delivery, delays, tracking history, notifications, or booking.',
      help: 'I can look up only shipments linked to your signed-in account. Ask for a status, location, estimate, delay, history, notifications, or booking help.',
      bookingSender: 'To create a shipment, use the New shipment button on this dashboard. I can help explain the booking fields.',
      bookingReceiver: 'Receivers cannot create bookings. Ask the sender to book the parcel using the email address on your receiver account.',
      noNotifications: 'There are no notifications on your account yet.',
      latestNotification: ({ message }) => `Your latest notification says: ${message}`,
      noHistory: ({ tracking }) => `There is no tracking history recorded yet for ${tracking}.`,
      status: ({ tracking, status, location, eta }) => `${tracking} is ${status}. Current location: ${location}. ${eta}`,
      location: ({ tracking, location }) => `The latest recorded location for ${tracking} is ${location}.`,
      eta: ({ tracking, eta }) => `The estimated delivery for ${tracking} is ${eta}.`,
      delay: ({ tracking, status, reason }) => reason
        ? `${tracking} is ${status}. Recorded delay reason: ${reason}.`
        : status === 'delayed'
          ? `${tracking} is delayed, but no delay reason is recorded.`
          : `No delay is recorded for ${tracking}. Its current status is ${status}.`,
      history: ({ tracking, status, location, description, timestamp }) =>
        `Latest tracking event for ${tracking}: ${status} at ${location}${description ? ` — ${description}` : ''}${timestamp ? `, ${timestamp}` : ''}.`,
      count: ({ count }) => `Your account has ${count} shipment${count === 1 ? '' : 's'}.`,
      overview: ({ items }) => items.length
        ? `Your recent shipments: ${items.join('; ')}.`
        : 'There are no shipments linked to your account yet.',
      unavailable: 'I could not load your SwiftTrack records right now. Please try again in a moment.',
      micUnsupported: 'Voice input is not supported in this browser. You can type your question instead.',
      micFailed: 'I could not hear that clearly. Please try again or type your question.',
      speechUnavailable: 'Spoken replies are not available in this browser. The answer is shown above.',
      noVoice: ({ language }) => `No ${language} speech voice is available on this device. Install or enable a ${language} voice to hear spoken replies.`,
      speechMuted: 'Spoken replies are muted.',
      speechUnmuted: 'Spoken replies are on.'
    },
    te: {
      greeting: 'హాయ్! మీ షిప్‌మెంట్ స్థితి, స్థానం, డెలివరీ అంచనా, తాజా అప్‌డేట్‌లు లేదా బుకింగ్ గురించి అడగండి.',
      noShipments: 'మీ ఖాతాకు ఇంకా షిప్‌మెంట్‌లు లింక్ కాలేదు.',
      notFound: ({ tracking }) => `${tracking} మీ ఖాతాకు లింక్ చేసిన షిప్‌మెంట్‌లలో లేదు. నంబర్‌ను తనిఖీ చేయండి లేదా పంపిన వారిని నిర్ధారించమని అడగండి.`,
      whichShipment: 'మీరు ఏ షిప్‌మెంట్ గురించి అడుగుతున్నారు? ట్రాకింగ్ నంబర్ పంపండి లేదా ముందుగా మీ షిప్‌మెంట్‌ల జాబితా అడగండి.',
      unknown: 'మీ SwiftTrack రికార్డుల ఆధారంగా సమాధానం ఇస్తాను. స్థితి, స్థానం, డెలివరీ అంచనా, ఆలస్యం, ట్రాకింగ్ చరిత్ర, నోటిఫికేషన్‌లు లేదా బుకింగ్ గురించి అడగండి.',
      help: 'మీ సైన్-ఇన్ ఖాతాకు లింక్ అయిన షిప్‌మెంట్‌లనే నేను చూడగలను. స్థితి, స్థానం, అంచనా డెలివరీ, ఆలస్యం, చరిత్ర, నోటిఫికేషన్‌లు లేదా బుకింగ్ గురించి అడగండి.',
      bookingSender: 'కొత్త షిప్‌మెంట్ సృష్టించడానికి ఈ డ్యాష్‌బోర్డ్‌లోని New shipment బటన్‌ను ఉపయోగించండి. బుకింగ్ వివరాలను అర్థం చేసుకోవడంలో సహాయం చేస్తాను.',
      bookingReceiver: 'రిసీవర్‌లు బుకింగ్ సృష్టించలేరు. మీ రిసీవర్ ఖాతాలోని ఇమెయిల్‌ను ఉపయోగించి పంపిన వారిని పార్సెల్ బుక్ చేయమని అడగండి.',
      noNotifications: 'మీ ఖాతాలో ఇంకా నోటిఫికేషన్‌లు లేవు.',
      latestNotification: ({ message }) => `మీ తాజా నోటిఫికేషన్: ${message}`,
      noHistory: ({ tracking }) => `${tracking} కోసం ఇంకా ట్రాకింగ్ చరిత్ర నమోదు కాలేదు.`,
      status: ({ tracking, status, location, eta }) => `${tracking} స్థితి ${status}. ప్రస్తుత స్థానం ${location}. ${eta}`,
      location: ({ tracking, location }) => `${tracking} కోసం చివరిగా నమోదు చేసిన స్థానం ${location}.`,
      eta: ({ tracking, eta }) => `${tracking} అంచనా డెలివరీ ${eta}.`,
      delay: ({ tracking, status, reason }) => reason
        ? `${tracking} స్థితి ${status}. నమోదైన ఆలస్య కారణం: ${reason}.`
        : status === 'delayed'
          ? `${tracking} ఆలస్యమైంది, కానీ కారణం నమోదు కాలేదు.`
          : `${tracking} కోసం ఆలస్యం నమోదు కాలేదు. ప్రస్తుత స్థితి ${status}.`,
      history: ({ tracking, status, location, description, timestamp }) =>
        `${tracking} తాజా ట్రాకింగ్ అప్‌డేట్: ${location} వద్ద ${status}${description ? ` — ${description}` : ''}${timestamp ? `, ${timestamp}` : ''}.`,
      count: ({ count }) => `మీ ఖాతాలో ${count} షిప్‌మెంట్‌లు ఉన్నాయి.`,
      overview: ({ items }) => items.length
        ? `మీ తాజా షిప్‌మెంట్‌లు: ${items.join('; ')}.`
        : 'మీ ఖాతాకు ఇంకా షిప్‌మెంట్‌లు లింక్ కాలేదు.',
      unavailable: 'ఇప్పుడు మీ SwiftTrack రికార్డులను పొందలేకపోయాను. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
      micUnsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ లేదు. బదులుగా మీ ప్రశ్నను టైప్ చేయండి.',
      micFailed: 'మీ మాట స్పష్టంగా వినబడలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
      speechUnavailable: 'ఈ బ్రౌజర్‌లో వాయిస్ సమాధానాలు అందుబాటులో లేవు. సమాధానం పై చూపబడింది.',
      noVoice: ({ language }) => `ఈ పరికరంలో ${language} వాయిస్ అందుబాటులో లేదు. వాయిస్ సమాధానాల కోసం ${language} వాయిస్‌ను ఇన్‌స్టాల్ చేయండి లేదా ప్రారంభించండి.`,
      speechMuted: 'వాయిస్ సమాధానాలు మ్యూట్‌లో ఉన్నాయి.',
      speechUnmuted: 'వాయిస్ సమాధానాలు ఆన్‌లో ఉన్నాయి.'
    },
    hi: {
      greeting: 'नमस्ते! अपने शिपमेंट की स्थिति, जगह, डिलीवरी अनुमान, नए अपडेट या बुकिंग के बारे में पूछें।',
      noShipments: 'अभी आपके खाते से कोई शिपमेंट जुड़ा नहीं है।',
      notFound: ({ tracking }) => `${tracking} आपके खाते से जुड़े शिपमेंट में नहीं है। नंबर जाँचें या भेजने वाले से पुष्टि करें।`,
      whichShipment: 'आप किस शिपमेंट के बारे में पूछ रहे हैं? उसका ट्रैकिंग नंबर भेजें या पहले अपने शिपमेंट की सूची माँगें।',
      unknown: 'मैं आपके SwiftTrack रिकॉर्ड के आधार पर जवाब दूँगा। स्थिति, जगह, डिलीवरी अनुमान, देरी, ट्रैकिंग इतिहास, सूचनाओं या बुकिंग के बारे में पूछें।',
      help: 'मैं केवल आपके साइन-इन खाते से जुड़े शिपमेंट देख सकता हूँ। स्थिति, जगह, अनुमान, देरी, इतिहास, सूचनाओं या बुकिंग के बारे में पूछें।',
      bookingSender: 'नया शिपमेंट बनाने के लिए इस डैशबोर्ड का New shipment बटन इस्तेमाल करें। मैं बुकिंग फ़ील्ड समझाने में मदद कर सकता हूँ।',
      bookingReceiver: 'रिसीवर बुकिंग नहीं बना सकते। भेजने वाले से कहें कि वह आपके रिसीवर खाते वाले ईमेल से पार्सल बुक करे।',
      noNotifications: 'अभी आपके खाते में कोई सूचना नहीं है।',
      latestNotification: ({ message }) => `आपकी सबसे नई सूचना: ${message}`,
      noHistory: ({ tracking }) => `${tracking} के लिए अभी ट्रैकिंग इतिहास दर्ज नहीं है।`,
      status: ({ tracking, status, location, eta }) => `${tracking} की स्थिति ${status} है। अभी यह ${location} पर है। ${eta}`,
      location: ({ tracking, location }) => `${tracking} की आखिरी दर्ज जगह ${location} है।`,
      eta: ({ tracking, eta }) => `${tracking} की अनुमानित डिलीवरी ${eta} है।`,
      delay: ({ tracking, status, reason }) => reason
        ? `${tracking} की स्थिति ${status} है। दर्ज देरी का कारण: ${reason}।`
        : status === 'delayed'
          ? `${tracking} में देरी है, लेकिन कारण दर्ज नहीं है।`
          : `${tracking} के लिए कोई देरी दर्ज नहीं है। मौजूदा स्थिति ${status} है।`,
      history: ({ tracking, status, location, description, timestamp }) =>
        `${tracking} का सबसे नया ट्रैकिंग अपडेट: ${location} पर ${status}${description ? ` — ${description}` : ''}${timestamp ? `, ${timestamp}` : ''}।`,
      count: ({ count }) => `आपके खाते में ${count} शिपमेंट हैं।`,
      overview: ({ items }) => items.length
        ? `आपके हाल के शिपमेंट: ${items.join('; ')}।`
        : 'अभी आपके खाते से कोई शिपमेंट जुड़ा नहीं है।',
      unavailable: 'अभी आपके SwiftTrack रिकॉर्ड नहीं मिल पाए। कृपया थोड़ी देर बाद फिर कोशिश करें।',
      micUnsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। आप अपना सवाल टाइप कर सकते हैं।',
      micFailed: 'आपकी बात साफ़ सुनाई नहीं दी। फिर कोशिश करें या सवाल टाइप करें।',
      speechUnavailable: 'इस ब्राउज़र में बोलकर जवाब देना उपलब्ध नहीं है। जवाब ऊपर दिखाया गया है।',
      noVoice: ({ language }) => `इस डिवाइस पर ${language} की आवाज़ उपलब्ध नहीं है। बोलकर जवाब सुनने के लिए ${language} की आवाज़ इंस्टॉल या चालू करें।`,
      speechMuted: 'बोलकर जवाब देना म्यूट है।',
      speechUnmuted: 'बोलकर जवाब देना चालू है।'
    }
  };

  function localize(language, key, values = {}) {
    const english = messages.en[key];
    const spoken = (messages[language] || messages.en)[key];
    const resolve = value => typeof value === 'function' ? value(values) : value;
    return {
      text: resolve(english),
      spoken: resolve(spoken)
    };
  }

  function containsAny(text, words) {
    return words.some(word => text.includes(word));
  }

  function detectIntent(question) {
    const text = (question || '').normalize('NFKC').toLocaleLowerCase();
    if (containsAny(text, ['how many', 'count', 'number of shipments', 'ఎన్ని', 'మొత్తం', 'कितने', 'कितनी', 'कुल'])) return 'count';
    if (containsAny(text, ['notification', 'notifications', 'latest update', 'recent update', 'alert', 'నోటిఫికేషన్', 'అప్‌డేట్', 'सूचना', 'नोटिफिकेशन', 'अपडेट'])) return 'notifications';
    if (containsAny(text, ['book', 'booking', 'create a shipment', 'send a parcel', 'బుక్', 'పంపాలి', 'बुक', 'भेजना'])) return 'booking';
    if (containsAny(text, ['history', 'last event', 'tracking event', 'చరిత్ర', 'ట్రాకింగ్ అప్‌డేట్', 'इतिहास', 'ट्रैकिंग अपडेट'])) return 'history';
    if (containsAny(text, ['delay', 'delayed', 'late', 'ఆలస్యం', 'ఆలస్య', 'విలంబం', 'देरी', 'विलंब', 'लेट'])) return 'delay';
    if (containsAny(text, ['where', 'location', 'located', 'ఎక్కడ', 'స్థానం', 'लोकेशन', 'कहाँ', 'कहां', 'जगह', 'स्थान'])) return 'location';
    if (containsAny(text, ['when', 'eta', 'arrive', 'arrival', 'delivery date', 'deliver', 'ఎప్పుడు', 'డెలివరీ', 'చేరుతుంది', 'ఎప్పుడూ', 'कब', 'डिलीवरी', 'पहुँचे', 'पहुंचे', 'आएगा'])) return 'eta';
    if (containsAny(text, ['first one', 'second one', '1st', '2nd', 'మొదటి', 'రెండవ', 'రెండో', 'पहला', 'पहली', 'दूसरा', 'दूसरी'])) return 'status';
    if (containsAny(text, ['status', 'track', 'స్థితి', 'స్టేటస్', 'स्थिति', 'स्टेटस'])) return 'status';
    if (containsAny(text, ['list my', 'show my', 'all shipments', 'my shipments', 'my parcels', 'షిప్‌మెంట్‌ల జాబితా', 'నా పార్సెల్‌లు', 'मेरे शिपमेंट', 'मेरे पार्सल', 'सूची दिख'])) return 'overview';
    if (containsAny(text, ['shipment', 'parcel', 'package', 'షిప్‌మెంట్', 'పార్సెల్', 'शिपमेंट', 'पार्सल'])) return 'status';
    if (containsAny(text, ['help', 'support', 'what can you do', 'సహాయం', 'మద్దతు', 'मदद', 'सहायता'])) return 'help';
    if (containsAny(text, ['hello', 'hi there', 'good morning', 'నమస్కారం', 'హాయ్', 'नमस्ते', 'नमस्कार'])) return 'greeting';
    return 'unknown';
  }

  function requiresShipments(intent) {
    return ['count', 'overview', 'status', 'location', 'eta', 'delay', 'history'].includes(intent);
  }

  function selectShipment(question, shipments, context = {}, intent = 'status') {
    const tracking = (question || '').match(/\bST-[A-Z0-9]{8}\b/i)?.[0];
    if (tracking) {
      const shipment = shipments.find(item => item.trackingNumber.toLowerCase() === tracking.toLowerCase());
      return shipment ? { type: 'one', shipment } : { type: 'notFound', tracking };
    }

    const text = (question || '').normalize('NFKC').toLocaleLowerCase();
    const second = containsAny(text, ['second', '2nd', 'రెండవ', 'రెండో', 'दूसरा', 'दूसरी', 'दूसरे']);
    const first = containsAny(text, ['first', '1st', 'మొదటి', 'पहला', 'पहली']);
    const recent = (context.recentShipmentIds || [])
      .map(id => shipments.find(item => String(item.id) === String(id)))
      .filter(Boolean);
    if ((first || second) && recent.length) {
      const shipment = recent[first ? 0 : 1];
      if (shipment) return { type: 'one', shipment };
    }
    if (intent === 'count' || intent === 'overview') {
      return { type: 'all', shipments };
    }
    if (context.activeShipmentId !== undefined && context.activeShipmentId !== null) {
      const shipment = shipments.find(item => String(item.id) === String(context.activeShipmentId));
      if (shipment) return { type: 'one', shipment };
    }
    if (shipments.length === 1) {
      return { type: 'one', shipment: shipments[0] };
    }
    if (shipments.length > 1) {
      return { type: 'ambiguous' };
    }
    return { type: 'none' };
  }

  function formatDate(date, language) {
    if (!date) return language === 'en' ? 'not scheduled' : language === 'te' ? 'షెడ్యూల్ కాలేదు' : 'तय नहीं है';
    const locale = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
    return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(`${date}T00:00:00`));
  }

  function formatWindow(start, end) {
    return start && end ? `${start.slice(0, 5)}–${end.slice(0, 5)}` : '';
  }

  function statusLabel(status, language) {
    return statusLabels[language]?.[status] || (status || 'unknown').replaceAll('_', ' ').toLowerCase();
  }

  function buildReply({
    intent,
    language = 'en',
    shipments = [],
    selection = { type: 'none' },
    events = [],
    notifications = [],
    context = {},
    isSender = true
  }) {
    const nextContext = { ...context };
    if (intent === 'greeting' || intent === 'help' || intent === 'unknown' || intent === 'booking') {
      const key = intent === 'booking' ? (isSender ? 'bookingSender' : 'bookingReceiver') : intent;
      return { ...localize(language, key), context: nextContext };
    }

    if (intent === 'notifications') {
      if (!notifications.length) return { ...localize(language, 'noNotifications'), context: nextContext };
      const latest = notifications.slice().sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return { ...localize(language, 'latestNotification', { message: latest.message }), context: nextContext };
    }

    if (!requiresShipments(intent)) {
      return { ...localize(language, 'unknown'), context: nextContext };
    }
    if (selection.type === 'notFound') {
      return { ...localize(language, 'notFound', { tracking: selection.tracking }), context: nextContext };
    }
    if (intent === 'count') {
      return { ...localize(language, 'count', { count: shipments.length }), context: nextContext };
    }
    if (selection.type === 'none') {
      return { ...localize(language, 'noShipments'), context: nextContext };
    }
    if (selection.type === 'ambiguous') {
      return { ...localize(language, 'whichShipment'), context: nextContext };
    }
    if (selection.type === 'all' || intent === 'overview') {
      const listed = shipments.slice(0, 5);
      nextContext.recentShipmentIds = listed.map(item => item.id);
      return {
        ...localize(language, 'overview', {
          items: listed.map(item => `${item.trackingNumber}: ${statusLabel(item.status, 'en')}`)
        }),
        context: nextContext
      };
    }

    const shipment = selection.shipment;
    nextContext.activeShipmentId = shipment.id;
    const tracking = shipment.trackingNumber;
    const status = statusLabel(shipment.status, language);
    const statusEnglish = statusLabel(shipment.status, 'en');
    const location = shipment.currentLocation || (language === 'te' ? 'తెలియదు' : language === 'hi' ? 'उपलब्ध नहीं' : 'not available');
    const etaDate = formatDate(shipment.expectedDelivery, language);
    const deliveryWindow = formatWindow(shipment.estimatedDeliveryStart, shipment.estimatedDeliveryEnd);
    const etaSpoken = `${etaDate}${deliveryWindow ? `, ${deliveryWindow}` : ''}`;
    const etaEnglish = shipment.expectedDelivery
      ? `${formatDate(shipment.expectedDelivery, 'en')}${deliveryWindow ? `, ${deliveryWindow}` : ''}`
      : 'not scheduled';

    if (intent === 'location') {
      return { ...localize(language, 'location', { tracking, location }), context: nextContext };
    }
    if (intent === 'eta') {
      return { ...localize(language, 'eta', { tracking, eta: etaSpoken }), text: messages.en.eta({ tracking, eta: etaEnglish }), context: nextContext };
    }
    if (intent === 'delay') {
      const result = localize(language, 'delay', {
        tracking,
        status,
        reason: shipment.delayReason || ''
      });
      result.text = messages.en.delay({ tracking, status: statusEnglish, reason: shipment.delayReason || '' });
      return { ...result, context: nextContext };
    }
    if (intent === 'history') {
      if (!events.length) return { ...localize(language, 'noHistory', { tracking }), context: nextContext };
      const latest = events.slice().sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      const latestStatus = statusLabel(latest.status, language);
      const latestStatusEnglish = statusLabel(latest.status, 'en');
      const latestLocation = latest.location || location;
      const description = latest.description || '';
      const timestamp = latest.timestamp ? new Intl.DateTimeFormat(
        languages[language]?.locale || languages.en.locale,
        { dateStyle: 'medium', timeStyle: 'short' }
      ).format(new Date(latest.timestamp)) : '';
      const englishTimestamp = latest.timestamp ? new Intl.DateTimeFormat(
        languages.en.locale,
        { dateStyle: 'medium', timeStyle: 'short' }
      ).format(new Date(latest.timestamp)) : '';
      const result = localize(language, 'history', {
        tracking, status: latestStatus, location: latestLocation, description, timestamp
      });
      result.text = messages.en.history({
        tracking, status: latestStatusEnglish, location: latestLocation, description, timestamp: englishTimestamp
      });
      return { ...result, context: nextContext };
    }

    const result = localize(language, 'status', {
      tracking, status, location, eta: etaSpoken
    });
    result.text = messages.en.status({
      tracking, status: statusEnglish, location,
      eta: shipment.expectedDelivery ? `Estimated delivery: ${etaEnglish}.` : 'Estimated delivery is not scheduled.'
    });
    return { ...result, context: nextContext };
  }

  return {
    languages,
    buildReply,
    detectIntent,
    localize,
    requiresShipments,
    selectShipment
  };
}));
