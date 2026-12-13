(function (root, factory) {
  const engine = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = engine;
  } else {
    root.SwiftTrackChatbot = engine;
  }
}(globalThis, function () {
  const languages = {
    en: { label: 'English', locale: 'en-IN' },
    te: { label: 'తెలుగు', locale: 'te-IN' },
    hi: { label: 'हिंदी', locale: 'hi-IN' }
  };

  const statusLabels = {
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
  };

  const messages = {
    greeting: 'Hi! I can explain how SwiftTrack works and help with your shipments. Ask about booking, tracking, delivery estimates, accounts, roles, notifications, or shipment history.',
    englishOnly: 'Please ask your question in English. Voice input and spoken replies are set to English.',
    noShipments: 'There are no shipments linked to your account yet.',
    notFound: ({ tracking }) => `${tracking} is not among the shipments linked to your account. Check the number or ask the sender to confirm it.`,
    whichShipment: 'Which shipment do you mean? Please share its tracking number, or ask me to list your shipments first.',
    unknown: 'I can explain SwiftTrack features or look up shipments linked to your account. Ask about booking, tracking, delivery estimates, accounts, roles, notifications, or shipment history.',
    help: 'I can explain how sender and receiver accounts work, how to book and track parcels, how delivery estimates and notifications work, and what admins and delivery agents can do. I can also look up shipment status, location, estimates, delays, and tracking history for shipments linked to your signed-in account.',
    appSummary: 'SwiftTrack AI is a courier booking and shipment visibility app. Senders create bookings, receivers can view parcels linked to their account email, and admins publish shipment status and route checkpoint updates. Tracking history is saved, but locations are not provided by live GPS.',
    bookingSender: 'To book a parcel, select New shipment on your sender dashboard and enter the sender, receiver, parcel description and weight, addresses, delivery speed, and payment method. Use the receiver’s account email so the shipment appears in their account. The current price is (120 + 55 per kg) multiplied by the delivery-speed factor: Standard 1×, Express 1.5×, or Same day 2.3×. SwiftTrack assigns the tracking number, booking status, price, and initial estimate.',
    bookingReceiver: 'Receivers cannot create bookings. Ask the sender to book the parcel using the same email address as your receiver account; that email links the shipment to your account.',
    accounts: 'Senders can register at /register. Receivers can register at /receiver/register and should use the same email address the sender enters for the parcel. Sign in with the appropriate account page. Use Forgot password to request a reset link; email delivery must be configured for reset emails to arrive.',
    roles: 'Senders can create bookings and view their own shipments. Receivers can view shipments linked to their account email. Delivery agents have a read-only assigned-route view. Admins can search shipments and publish status, route checkpoint, delivery estimate, delay reason, and remarks.',
    booking: 'On the sender dashboard, choose New shipment and complete the sender, receiver, parcel description and weight, addresses, delivery speed, and payment method. Enter the receiver’s registered email to link the parcel to them. The current price is (120 + 55 per kg) multiplied by the delivery-speed factor: Standard 1×, Express 1.5×, or Same day 2.3×. SwiftTrack validates the booking and assigns its tracking number, booking status, price, and initial estimate.',
    tracking: 'Open Track and enter the shipment tracking number to view its saved status and tracking history. Signed-in accounts can see only shipments they are authorized to access. Locations are published manually by admins at route checkpoints; this app does not provide live GPS tracking.',
    delivery: 'Delivery dates and time windows in SwiftTrack are estimates, not guarantees. Standard service starts with a three-day estimate, Express with one day, and Same day with a same-day estimate (or next day for bookings after 5 p.m.). The default delivery window is 9 a.m. to 5 p.m. Admins can update the date, time window, status, and recorded delay reason. Shipment locations are manual checkpoint updates, not live GPS.',
    notifications: 'When an admin saves a shipment update, SwiftTrack records it in tracking history and notifies the sender and registered receiver. Signed-in dashboards show recent updates and unread counts.',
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
    micUnsupported: 'Voice input is not supported in this browser. You can type your question in English instead.',
    micFailed: 'I could not hear that clearly. Please try again in English or type your question.',
    speechUnavailable: 'Spoken replies are not available in this browser. The answer is shown above.',
    noVoice: 'No speech voice for the selected language is available on this device. Install or enable a matching voice; the answer is still shown as text.',
    speechMuted: 'Spoken replies are muted.',
    speechUnmuted: 'Spoken replies are on.',
    languageMismatch: 'Please ask your question in English.',
    languageChanged: 'The chat language is now English.',
    selectLanguage: 'Choose a language to start chatting.',
    chooseLanguage: 'Choose your language',
    assistantTitle: 'SwiftTrack assistant',
    assistantSubtitle: 'Shipment and account help',
    mic: 'Mic',
    speakQuestion: 'Speak your question',
    replay: 'Replay',
    replayAnswer: 'Replay the last answer',
    mute: 'Mute',
    unmute: 'Unmute',
    muteAnswers: 'Mute spoken answers',
    unmuteAnswers: 'Unmute spoken answers',
    messageLabel: 'Your message',
    placeholder: 'Ask a question…',
    send: 'Send',
    helpButton: 'Help',
    closeChat: 'Close chat',
    speechLanguageUnsupported: 'Speech recognition for English is not available in this browser. You can type your question instead.',
    voiceUnsupported: 'Spoken English is not available in this browser. The answer is shown above.',
    voiceMissing: 'No English speech voice is available on this device. Enable an English voice to hear spoken replies.'
  };

  const localizedMessages = {
    te: {
      greeting: 'నమస్కారం! SwiftTrack ఎలా పనిచేస్తుందో వివరించగలను, మీ షిప్‌మెంట్‌లకు సహాయం చేయగలను. పార్సెల్ బుకింగ్, ట్రాకింగ్, డెలివరీ అంచనా, ఖాతాలు, పాత్రలు, నోటిఫికేషన్‌లు లేదా షిప్‌మెంట్ చరిత్ర గురించి అడగండి.',
      englishOnly: 'దయచేసి మీ ప్రశ్నను తెలుగులో అడగండి. వాయిస్ ఇన్‌పుట్ మరియు సమాధానాల మాటలు తెలుగులో ఉంటాయి.',
      languageMismatch: 'దయచేసి ఎంచుకున్న భాష అయిన తెలుగులో మీ ప్రశ్న అడగండి.',
      languageChanged: 'చాట్ భాష ఇప్పుడు తెలుగు.',
      selectLanguage: 'చాట్ ప్రారంభించడానికి ఒక భాషను ఎంచుకోండి.',
      chooseLanguage: 'మీ భాషను ఎంచుకోండి',
      assistantTitle: 'SwiftTrack సహాయకుడు',
      assistantSubtitle: 'షిప్‌మెంట్ మరియు ఖాతా సహాయం',
      mic: 'మైక్',
      speakQuestion: 'మీ ప్రశ్నను మాట్లాడండి',
      replay: 'మళ్లీ వినండి',
      replayAnswer: 'చివరి సమాధానాన్ని మళ్లీ వినండి',
      mute: 'మ్యూట్',
      unmute: 'మ్యూట్ తీసివేయి',
      muteAnswers: 'మాట్లాడే సమాధానాలను మ్యూట్ చేయండి',
      unmuteAnswers: 'మాట్లాడే సమాధానాల మ్యూట్ తీసివేయండి',
      messageLabel: 'మీ సందేశం',
      placeholder: 'మీ ప్రశ్న అడగండి…',
      send: 'పంపండి',
      helpButton: 'సహాయం',
      closeChat: 'చాట్ మూసివేయి',
      speechLanguageUnsupported: 'ఈ బ్రౌజర్‌లో తెలుగు వాయిస్ గుర్తింపు అందుబాటులో లేదు. బదులుగా మీ ప్రశ్నను టైప్ చేయండి.',
      micFailed: 'మీ మాటలు స్పష్టంగా వినిపించలేదు. మళ్లీ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.',
      speechUnavailable: 'ఈ బ్రౌజర్‌లో తెలుగు మాటల సమాధానాలు అందుబాటులో లేవు. సమాధానం పైన చూపించబడింది.',
      noVoice: 'ఈ పరికరంలో తెలుగు స్పీచ్ వాయిస్ కనిపించలేదు. పరికర సెట్టింగ్‌లలో తెలుగు వాయిస్‌ను ఇన్‌స్టాల్ లేదా ప్రారంభించి మళ్లీ ప్రయత్నించండి. సమాధానం టెక్స్ట్‌లో చూపించబడింది.',
      speechMuted: 'మాటల సమాధానాలు మ్యూట్‌లో ఉన్నాయి.',
      speechUnmuted: 'మాటల సమాధానాలు ప్రారంభించబడ్డాయి.',
      noShipments: 'మీ ఖాతాకు ఇంకా షిప్‌మెంట్‌లు అనుసంధానించబడలేదు.',
      notFound: ({ tracking }) => `${tracking} మీ ఖాతాకు అనుసంధానించిన షిప్‌మెంట్‌లలో లేదు. నంబర్‌ను తనిఖీ చేయండి లేదా పంపినవారిని నిర్ధారించమని అడగండి.`,
      whichShipment: 'మీరు ఏ షిప్‌మెంట్ గురించి అడుగుతున్నారు? ట్రాకింగ్ నంబర్ పంపండి లేదా ముందుగా మీ షిప్‌మెంట్‌ల జాబితా అడగండి.',
      unknown: 'SwiftTrack సౌకర్యాలను వివరించగలను లేదా మీ ఖాతాకు అనుసంధానించిన షిప్‌మెంట్‌లను చూడగలను. బుకింగ్, ట్రాకింగ్, డెలివరీ అంచనా, నోటిఫికేషన్‌లు లేదా చరిత్ర గురించి అడగండి.',
      help: 'పంపేవారు, స్వీకరించేవారి ఖాతాలు; పార్సెల్ బుకింగ్, ట్రాకింగ్; డెలివరీ అంచనాలు, నోటిఫికేషన్‌లు; అడ్మిన్‌లు, డెలివరీ ఏజెంట్‌ల పనుల గురించి వివరించగలను. మీ ఖాతా షిప్‌మెంట్‌ల స్థితి, స్థానం, ఆలస్యం, అంచనా, ట్రాకింగ్ చరిత్రను కూడా చూడగలను.',
      appSummary: 'SwiftTrack AI కొరియర్ బుకింగ్ మరియు షిప్‌మెంట్ వివరాల యాప్. పంపేవారు బుకింగ్ చేస్తారు; స్వీకరించేవారు తమ ఖాతా ఇమెయిల్‌కు అనుసంధానించిన పార్సెల్‌లను చూస్తారు; అడ్మిన్‌లు స్థితి మరియు మార్గపు అప్‌డేట్‌లను నమోదు చేస్తారు. చరిత్ర భద్రపరచబడుతుంది, కానీ ప్రత్యక్ష GPS స్థానం అందుబాటులో లేదు.',
      bookingSender: 'పార్సెల్ బుక్ చేయడానికి పంపేవారి డాష్‌బోర్డ్‌లో “కొత్త షిప్‌మెంట్” ఎంచుకుని పంపేవారు, స్వీకరించేవారు, పార్సెల్ వివరాలు, బరువు, చిరునామాలు, డెలివరీ వేగం, చెల్లింపు పద్ధతిని నమోదు చేయండి. పార్సెల్ స్వీకరించేవారి ఖాతాలో కనిపించడానికి వారి ఖాతా ఇమెయిల్‌ను ఉపయోగించండి. ప్రస్తుత ధర (120 + ప్రతి కిలోకు 55) × వేగ గుణకం: Standard 1×, Express 1.5×, Same day 2.3×. SwiftTrack ట్రాకింగ్ నంబర్, బుకింగ్ స్థితి, ధర, ప్రారంభ అంచనాను కేటాయిస్తుంది.',
      bookingReceiver: 'స్వీకరించేవారు బుకింగ్ చేయలేరు. మీ రిసీవర్ ఖాతా ఇమెయిల్‌తో పార్సెల్ బుక్ చేయమని పంపేవారిని అడగండి; అదే ఇమెయిల్ పార్సెల్‌ను మీ ఖాతాకు అనుసంధానిస్తుంది.',
      accounts: 'పంపేవారు /register వద్ద, స్వీకరించేవారు /receiver/register వద్ద నమోదు చేసుకోవచ్చు. పార్సెల్ కోసం పంపేవారు నమోదు చేసే అదే ఇమెయిల్‌ను ఉపయోగించండి. సంబంధిత ఖాతా పేజీలో సైన్ ఇన్ చేయండి. పాస్‌వర్డ్ రీసెట్ లింక్ కోసం “పాస్‌వర్డ్ మర్చిపోయారా” ఎంచుకోండి; రీసెట్ ఇమెయిల్ రావడానికి ఇమెయిల్ సేవ అమర్చబడి ఉండాలి.',
      roles: 'పంపేవారు బుకింగ్‌లు చేసి తమ షిప్‌మెంట్‌లను చూడగలరు. స్వీకరించేవారు తమ ఇమెయిల్‌కు అనుసంధానించిన షిప్‌మెంట్‌లను చూస్తారు. డెలివరీ ఏజెంట్‌లకు కేటాయించిన మార్గాన్ని మాత్రమే చూడగలరు. అడ్మిన్‌లు స్థితి, మార్గపు అప్‌డేట్‌లు, డెలివరీ అంచనా, ఆలస్య కారణం, వ్యాఖ్యలను నమోదు చేయగలరు.',
      booking: 'పంపేవారి డాష్‌బోర్డ్‌లో “కొత్త షిప్‌మెంట్” ఎంచుకుని వివరాలు, బరువు, చిరునామాలు, డెలివరీ వేగం, చెల్లింపు పద్ధతిని నమోదు చేయండి. స్వీకరించేవారి నమోదిత ఇమెయిల్‌ను ఇవ్వండి. ధర (120 + ప్రతి కిలోకు 55) × వేగ గుణకం: Standard 1×, Express 1.5×, Same day 2.3×. SwiftTrack ట్రాకింగ్ నంబర్, బుకింగ్ స్థితి, ధర, ప్రారంభ అంచనాను కేటాయిస్తుంది.',
      tracking: '“ట్రాక్” తెరిచి ట్రాకింగ్ నంబర్ నమోదు చేస్తే సేవ్ చేసిన స్థితి, చరిత్ర కనిపిస్తాయి. సైన్ ఇన్ చేసినవారు అనుమతి ఉన్న షిప్‌మెంట్‌లనే చూడగలరు. అడ్మిన్‌లు మార్గపు చెక్‌పాయింట్‌ల వద్ద స్థానాలను నమోదు చేస్తారు; ప్రత్యక్ష GPS ట్రాకింగ్ లేదు.',
      delivery: 'డెలివరీ తేదీ, సమయ పరిధులు అంచనాలు మాత్రమే; హామీ కాదు. Standard‌కు మూడు రోజులు, Express‌కు ఒక రోజు, Same day‌కు అదే రోజు (సాయంత్రం 5 తర్వాత బుక్ చేస్తే మరుసటి రోజు) అంచనా. సాధారణ సమయం ఉదయం 9 నుంచి సాయంత్రం 5 వరకు. అడ్మిన్‌లు తేదీ, సమయం, స్థితి, ఆలస్య కారణాన్ని మార్చగలరు. స్థానాలు ప్రత్యక్ష GPS కాకుండా చెక్‌పాయింట్ అప్‌డేట్‌లు.',
      notifications: 'అడ్మిన్ షిప్‌మెంట్‌ను అప్‌డేట్ చేసినప్పుడు SwiftTrack ట్రాకింగ్ చరిత్రను నమోదు చేసి పంపేవారికి, నమోదిత స్వీకరించేవారికి తెలియజేస్తుంది. సైన్-ఇన్ డాష్‌బోర్డ్‌లో తాజా అప్‌డేట్‌లు, చదవని సంఖ్య కనిపిస్తాయి.',
      noNotifications: 'మీ ఖాతాలో ఇంకా నోటిఫికేషన్‌లు లేవు.',
      latestNotification: ({ tracking, status, location, linked }) => linked
        ? `${tracking ? `${tracking} పార్సెల్` : 'పార్సెల్'} మీ ఖాతాకు అనుసంధానించబడింది.`
        : status
          ? `${tracking} గురించి తాజా నోటిఫికేషన్: స్థితి ${status}${location ? `, స్థానం ${location}` : ''}.`
          : tracking
            ? `మీ తాజా నోటిఫికేషన్ ${tracking} షిప్‌మెంట్‌కు సంబంధించినది. వివరాల కోసం మీ డాష్‌బోర్డ్‌లో నోటిఫికేషన్‌లను చూడండి.`
            : 'మీకు కొత్త షిప్‌మెంట్ అప్‌డేట్ ఉంది. వివరాల కోసం మీ డాష్‌బోర్డ్‌లో నోటిఫికేషన్‌లను చూడండి.',
      noHistory: ({ tracking }) => `${tracking} కోసం ఇంకా ట్రాకింగ్ చరిత్ర నమోదు కాలేదు.`,
      status: ({ tracking, status, location, eta }) => `${tracking} స్థితి: ${status}. ప్రస్తుత నమోదు చేసిన స్థానం: ${location}. ${eta}`,
      location: ({ tracking, location }) => `${tracking} కోసం చివరిగా నమోదు చేసిన స్థానం ${location}.`,
      eta: ({ tracking, eta }) => `${tracking} అంచనా డెలివరీ సమయం ${eta}.`,
      delay: ({ tracking, status, reason }) => reason
        ? `${tracking} స్థితి ${status}. ఆలస్యానికి కారణం నమోదు చేయబడింది; వివరాల కోసం మీ డాష్‌బోర్డ్ చూడండి.`
        : status === 'ఆలస్యం'
          ? `${tracking} ఆలస్యమైంది, కానీ ఆలస్య కారణం నమోదు కాలేదు.`
          : `${tracking} కోసం ఆలస్యం నమోదు కాలేదు. ప్రస్తుత స్థితి ${status}.`,
      history: ({ tracking, status, location, description, timestamp }) =>
        `${tracking} కోసం తాజా ట్రాకింగ్ అప్‌డేట్: ${location} వద్ద ${status}${description ? `, వివరాలు: ${description}` : ''}${timestamp ? `, ${timestamp}` : ''}.`,
      count: ({ count }) => `మీ ఖాతాలో ${count} షిప్‌మెంట్‌లు ఉన్నాయి.`,
      overview: ({ items }) => items.length
        ? `మీ ఇటీవలి షిప్‌మెంట్‌లు: ${items.join('; ')}.`
        : 'మీ ఖాతాకు ఇంకా షిప్‌మెంట్‌లు అనుసంధానించబడలేదు.',
      unavailable: 'ప్రస్తుతం SwiftTrack వివరాలను పొందలేకపోయాను. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
      micUnsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్‌కు మద్దతు లేదు. బదులుగా మీ ప్రశ్నను టైప్ చేయండి.',
      micFailed: 'మీ మాటలు స్పష్టంగా వినిపించలేదు. మళ్లీ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.',
      speechUnavailable: 'ఈ బ్రౌజర్‌లో మాటల సమాధానాలు అందుబాటులో లేవు. సమాధానం పైన చూపించబడింది.',
      noVoice: 'ఈ పరికరంలో తెలుగు స్పీచ్ వాయిస్ కనిపించలేదు. పరికర సెట్టింగ్‌లలో తెలుగు వాయిస్‌ను ఇన్‌స్టాల్ లేదా ప్రారంభించి మళ్లీ ప్రయత్నించండి. సమాధానం టెక్స్ట్‌లో చూపించబడింది.',
      speechMuted: 'మాటల సమాధానాలు మ్యూట్‌లో ఉన్నాయి.',
      speechUnmuted: 'మాటల సమాధానాలు ప్రారంభించబడ్డాయి.'
    },
    hi: {
      greeting: 'नमस्ते! मैं SwiftTrack के बारे में बता सकता हूँ और आपकी शिपमेंट में मदद कर सकता हूँ। पार्सल बुकिंग, ट्रैकिंग, डिलीवरी अनुमान, खाते, भूमिकाएँ, सूचनाएँ या शिपमेंट इतिहास के बारे में पूछें।',
      englishOnly: 'कृपया अपना प्रश्न हिंदी में पूछें। वॉइस इनपुट और बोले गए जवाब हिंदी में होंगे।',
      languageMismatch: 'कृपया चुनी हुई भाषा हिंदी में अपना प्रश्न पूछें।',
      languageChanged: 'चैट की भाषा अब हिंदी है।',
      selectLanguage: 'चैट शुरू करने के लिए एक भाषा चुनें।',
      chooseLanguage: 'अपनी भाषा चुनें',
      assistantTitle: 'SwiftTrack सहायक',
      assistantSubtitle: 'शिपमेंट और खाते से जुड़ी सहायता',
      mic: 'माइक',
      speakQuestion: 'अपना प्रश्न बोलें',
      replay: 'फिर सुनें',
      replayAnswer: 'आखिरी जवाब फिर सुनें',
      mute: 'म्यूट',
      unmute: 'म्यूट हटाएँ',
      muteAnswers: 'बोले गए जवाब म्यूट करें',
      unmuteAnswers: 'बोले गए जवाब का म्यूट हटाएँ',
      messageLabel: 'आपका संदेश',
      placeholder: 'अपना प्रश्न पूछें…',
      send: 'भेजें',
      helpButton: 'सहायता',
      closeChat: 'चैट बंद करें',
      speechLanguageUnsupported: 'इस ब्राउज़र में हिंदी वॉइस पहचान उपलब्ध नहीं है। आप अपना प्रश्न टाइप कर सकते हैं।',
      micFailed: 'आपकी बात स्पष्ट सुनाई नहीं दी। फिर कोशिश करें या प्रश्न टाइप करें।',
      speechUnavailable: 'इस ब्राउज़र में हिंदी में जवाब बोलना उपलब्ध नहीं है। जवाब ऊपर दिखाया गया है।',
      noVoice: 'इस डिवाइस पर हिंदी वॉइस उपलब्ध नहीं है। डिवाइस सेटिंग में हिंदी वॉइस इंस्टॉल या सक्षम करके फिर कोशिश करें। जवाब टेक्स्ट में दिखाया गया है।',
      speechMuted: 'बोले गए जवाब म्यूट हैं।',
      speechUnmuted: 'बोले गए जवाब चालू हैं।',
      noShipments: 'अभी आपके खाते से कोई शिपमेंट जुड़ी नहीं है।',
      notFound: ({ tracking }) => `${tracking} आपके खाते से जुड़ी शिपमेंट में नहीं है। नंबर जाँचें या भेजने वाले से पुष्टि करने को कहें।`,
      whichShipment: 'आप किस शिपमेंट के बारे में पूछ रहे हैं? ट्रैकिंग नंबर भेजें या पहले अपनी शिपमेंट की सूची माँगें।',
      unknown: 'माफ़ कीजिए, मैं आपका प्रश्न समझ नहीं पाया। कृपया पार्सल बुकिंग, ट्रैकिंग, डिलीवरी, देरी या सूचनाओं के बारे में हिंदी में थोड़ा स्पष्ट तरीके से दोबारा पूछें।',
      help: 'मैं भेजने और पाने वाले के खाते, पार्सल बुक करने और ट्रैक करने, डिलीवरी अनुमान और सूचनाओं के बारे में बता सकता हूँ। आपके खाते की शिपमेंट की स्थिति, जगह, देरी, अनुमान और ट्रैकिंग इतिहास भी देख सकता हूँ।',
      appSummary: 'SwiftTrack AI कूरियर बुकिंग और शिपमेंट जानकारी का ऐप है। भेजने वाले बुकिंग करते हैं, पाने वाले अपने खाते के ईमेल से जुड़ी शिपमेंट देखते हैं और एडमिन स्थिति व मार्ग अपडेट दर्ज करते हैं। इतिहास सहेजा जाता है, लेकिन लाइव GPS जगह उपलब्ध नहीं है।',
      bookingSender: 'पार्सल बुक करने के लिए भेजने वाले के डैशबोर्ड पर “नई शिपमेंट” चुनें और भेजने वाले, पाने वाले, पार्सल का विवरण व वज़न, पते, डिलीवरी गति और भुगतान का तरीका भरें। पार्सल को पाने वाले के खाते में दिखाने के लिए उनका खाता ईमेल इस्तेमाल करें। मौजूदा कीमत (120 + प्रति किलो 55) × गति गुणक है: Standard 1×, Express 1.5×, Same day 2.3×। SwiftTrack ट्रैकिंग नंबर, बुकिंग स्थिति, कीमत और शुरुआती अनुमान देता है।',
      bookingReceiver: 'पाने वाले बुकिंग नहीं कर सकते। भेजने वाले से अपने रिसीवर खाते के ईमेल से पार्सल बुक करने को कहें; वही ईमेल शिपमेंट को आपके खाते से जोड़ता है।',
      accounts: 'भेजने वाले /register पर और पाने वाले /receiver/register पर पंजीकरण कर सकते हैं। पार्सल में भेजने वाले द्वारा दर्ज वही ईमेल इस्तेमाल करें। उपयुक्त खाते से साइन इन करें। पासवर्ड रीसेट लिंक के लिए “पासवर्ड भूल गए” चुनें; ईमेल पाने के लिए ईमेल सेवा सेट होनी चाहिए।',
      roles: 'भेजने वाले बुकिंग और अपनी शिपमेंट देख सकते हैं। पाने वाले अपने ईमेल से जुड़ी शिपमेंट देखते हैं। डिलीवरी एजेंट केवल सौंपा गया मार्ग देखते हैं। एडमिन स्थिति, मार्ग अपडेट, डिलीवरी अनुमान, देरी का कारण और टिप्पणी दर्ज कर सकते हैं।',
      booking: 'भेजने वाले के डैशबोर्ड पर “नई शिपमेंट” चुनकर जानकारी, वज़न, पते, डिलीवरी गति और भुगतान का तरीका भरें। पाने वाले का पंजीकृत ईमेल दर्ज करें। कीमत (120 + प्रति किलो 55) × गति गुणक है: Standard 1×, Express 1.5×, Same day 2.3×। SwiftTrack ट्रैकिंग नंबर, बुकिंग स्थिति, कीमत और शुरुआती अनुमान देता है।',
      tracking: '“ट्रैक” खोलें और ट्रैकिंग नंबर डालें; सहेजी गई स्थिति और इतिहास दिखेगा। साइन इन किए उपयोगकर्ता केवल अनुमति वाली शिपमेंट देख सकते हैं। एडमिन मार्ग के पड़ावों पर जगह दर्ज करते हैं; लाइव GPS ट्रैकिंग नहीं है।',
      delivery: 'डिलीवरी की तारीख और समय केवल अनुमान हैं, गारंटी नहीं। Standard में तीन दिन, Express में एक दिन और Same day में उसी दिन (शाम 5 बजे के बाद बुकिंग पर अगले दिन) का अनुमान है। सामान्य समय सुबह 9 से शाम 5 बजे तक है। एडमिन तारीख, समय, स्थिति और देरी का दर्ज कारण बदल सकते हैं। जगह लाइव GPS नहीं, बल्कि पड़ाव अपडेट हैं।',
      notifications: 'एडमिन शिपमेंट अपडेट सहेजता है तो SwiftTrack ट्रैकिंग इतिहास दर्ज करता है और भेजने वाले तथा पंजीकृत पाने वाले को सूचना देता है। डैशबोर्ड पर हाल के अपडेट और अपठित सूचनाएँ दिखती हैं।',
      noNotifications: 'अभी आपके खाते में कोई सूचना नहीं है।',
      latestNotification: ({ tracking, status, location, linked }) => linked
        ? `${tracking ? `शिपमेंट ${tracking}` : 'पार्सल'} आपके खाते से जुड़ी है।`
        : status
          ? `${tracking} के बारे में नई सूचना: स्थिति ${status}${location ? `, जगह ${location}` : ''}।`
          : tracking
            ? `आपकी सबसे नई सूचना शिपमेंट ${tracking} के बारे में है। पूरी जानकारी के लिए अपने डैशबोर्ड में सूचनाएँ देखें।`
            : 'आपके लिए शिपमेंट का नया अपडेट है। पूरी जानकारी के लिए अपने डैशबोर्ड में सूचनाएँ देखें।',
      noHistory: ({ tracking }) => `${tracking} के लिए अभी कोई ट्रैकिंग इतिहास दर्ज नहीं है।`,
      status: ({ tracking, status, location, eta }) => `${tracking} की स्थिति: ${status}। दर्ज की गई मौजूदा जगह: ${location}। ${eta}`,
      location: ({ tracking, location }) => `${tracking} की आखिरी दर्ज जगह ${location} है।`,
      eta: ({ tracking, eta }) => `${tracking} की अनुमानित डिलीवरी ${eta} है।`,
      delay: ({ tracking, status, reason }) => reason
        ? `${tracking} की स्थिति: ${status}। देरी का कारण दर्ज है; जानकारी के लिए अपना डैशबोर्ड देखें।`
        : status === 'देरी से'
          ? `${tracking} की स्थिति देरी से है, लेकिन कारण दर्ज नहीं है। ट्रैकिंग इतिहास और सूचनाएँ देखें; एडमिन द्वारा कारण दर्ज होने पर वह वहाँ दिखाई देगा।`
          : `${tracking} के लिए अभी देरी दर्ज नहीं है। मौजूदा स्थिति: ${status}। अनुमानित डिलीवरी और नए अपडेट के लिए ट्रैकिंग इतिहास व सूचनाएँ देखें।`,
      history: ({ tracking, status, location, description, timestamp }) =>
        `${tracking} का ताज़ा ट्रैकिंग अपडेट: ${location} पर ${status}${description ? `, विवरण: ${description}` : ''}${timestamp ? `, ${timestamp}` : ''}।`,
      count: ({ count }) => `आपके खाते में ${count} शिपमेंट हैं।`,
      overview: ({ items }) => items.length
        ? `आपकी हाल की शिपमेंट: ${items.join('; ')}।`
        : 'अभी आपके खाते से कोई शिपमेंट जुड़ी नहीं है।',
      unavailable: 'अभी SwiftTrack की जानकारी नहीं मिल सकी। कृपया थोड़ी देर बाद फिर कोशिश करें।',
      micUnsupported: 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। आप अपना प्रश्न टाइप कर सकते हैं।',
      speechUnavailable: 'इस ब्राउज़र में हिंदी में जवाब बोलना उपलब्ध नहीं है। जवाब ऊपर दिखाया गया है।',
      noVoice: 'इस डिवाइस पर हिंदी वॉइस उपलब्ध नहीं है। डिवाइस सेटिंग में हिंदी वॉइस इंस्टॉल या सक्षम करके फिर कोशिश करें। जवाब टेक्स्ट में दिखाया गया है।',
      speechMuted: 'बोले गए जवाब म्यूट हैं।',
      speechUnmuted: 'बोले गए जवाब चालू हैं।'
    }
  };

  const localizedStatusLabels = {
    te: {
      BOOKED: 'బుక్ చేయబడింది', BOOKING_CONFIRMED: 'బుకింగ్ నిర్ధారించబడింది',
      PICKUP_SCHEDULED: 'పికప్ షెడ్యూల్ చేయబడింది', PICKED_UP: 'పికప్ చేయబడింది',
      AT_ORIGIN_HUB: 'ప్రారంభ హబ్‌లో ఉంది', ARRIVED_AT_SORTING_FACILITY: 'సార్టింగ్ కేంద్రానికి చేరింది',
      IN_TRANSIT: 'రవాణాలో ఉంది', REACHED_DESTINATION_CITY: 'గమ్య నగరానికి చేరింది',
      AT_DESTINATION_HUB: 'గమ్య హబ్‌లో ఉంది', OUT_FOR_DELIVERY: 'డెలివరీకి బయలుదేరింది',
      DELIVERY_ATTEMPTED: 'డెలివరీ ప్రయత్నించబడింది', DELIVERED: 'డెలివరీ పూర్తయింది',
      DELAYED: 'ఆలస్యం', RETURNED_TO_SENDER: 'పంపినవారికి తిరిగి పంపబడింది', CANCELLED: 'రద్దు చేయబడింది'
    },
    hi: {
      BOOKED: 'बुक हो गई', BOOKING_CONFIRMED: 'बुकिंग की पुष्टि हुई',
      PICKUP_SCHEDULED: 'पिकअप तय है', PICKED_UP: 'पिकअप हो गया',
      AT_ORIGIN_HUB: 'शुरुआती केंद्र पर है', ARRIVED_AT_SORTING_FACILITY: 'छँटाई केंद्र पहुँच गई',
      IN_TRANSIT: 'रास्ते में है', REACHED_DESTINATION_CITY: 'मंज़िल के शहर पहुँच गई',
      AT_DESTINATION_HUB: 'मंज़िल के केंद्र पर है', OUT_FOR_DELIVERY: 'डिलीवरी के लिए निकली',
      DELIVERY_ATTEMPTED: 'डिलीवरी की कोशिश हुई', DELIVERED: 'डिलीवर हो गई',
      DELAYED: 'देरी से', RETURNED_TO_SENDER: 'भेजने वाले को लौटाई गई', CANCELLED: 'रद्द हुई'
    }
  };

  function resolveMessage(message, values) {
    return typeof message === 'function' ? message(values) : message;
  }

  function localize(language, key, values = {}) {
    const catalog = localizedMessages[language] || messages;
    const text = resolveMessage(catalog[key] || messages[key] || messages.unknown, values);
    return { text, spoken: text };
  }

  function containsAny(text, words) {
    return words.some(word => text.includes(word));
  }

  function isLanguageText(text, language = 'en') {
    const withoutTracking = (text || '').replace(/\bST-[A-Z0-9]{8}\b/gi, '');
    if (!withoutTracking.trim()) return true;
    const hasTelugu = /\p{Script=Telugu}/u.test(withoutTracking);
    const hasHindi = /\p{Script=Devanagari}/u.test(withoutTracking);
    if (language === 'te') return hasTelugu && !hasHindi;
    if (language === 'hi') return hasHindi && !hasTelugu;
    return !hasTelugu && !hasHindi
      && !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(withoutTracking);
  }

  function isEnglishText(text) {
    return isLanguageText(text, 'en');
  }

  function detectIntent(question, language = 'en') {
    const text = (question || '').normalize('NFKC').toLocaleLowerCase();
    if (!isLanguageText(text, language)) return 'languageMismatch';
    const hasTrackingNumber = /\bST-[A-Z0-9]{8}\b/i.test(question || '');
    if (language === 'te') {
      if (containsAny(text, ['నమస్కారం', 'హలో', 'హాయ్', 'వినిపిస్తుందా'])) return 'greeting';
      if (containsAny(text, ['సహాయం', 'ఏమి చేయగలవు'])) return 'help';
      if (containsAny(text, ['ఎలా', 'ఎందుకు']) && containsAny(text, ['అడ్మిన్', 'ఏజెంట్', 'పంపేవారు', 'స్వీకరించేవారు', 'పాత్ర'])) return 'applicationHelp:roles';
      if (containsAny(text, ['ఎలా', 'ఎందుకు']) && containsAny(text, ['ఖాతా', 'లాగిన్', 'నమోదు', 'పాస్‌వర్డ్', 'ఇమెయిల్'])) return 'applicationHelp:accounts';
      if (containsAny(text, ['ఎలా', 'ఎందుకు']) && containsAny(text, ['బుకింగ్', 'ధర', 'చెల్లింపు'])) return 'applicationHelp:booking';
      if (containsAny(text, ['ఎలా', 'ఎందుకు']) && containsAny(text, ['డెలివరీ', 'అంచనా', 'గ్యారంటీ'])) return 'applicationHelp:delivery';
      if (containsAny(text, ['ఎలా', 'ఎందుకు']) && containsAny(text, ['ట్రాకింగ్', 'జిపిఎస్', 'ప్రత్యక్ష', 'మార్గం'])) return 'applicationHelp:tracking';
      if (containsAny(text, ['ఎలా', 'ఎందుకు']) && containsAny(text, ['నోటిఫికేషన్', 'అప్‌డేట్'])) return 'applicationHelp:notifications';
      if (containsAny(text, ['ఎన్ని', 'సంఖ్య'])) return 'count';
      if (containsAny(text, ['నోటిఫికేషన్', 'నోటిఫికేషన్లు', 'తాజా అప్‌డేట్', 'తాజా సమాచారం'])) return 'notifications';
      if (containsAny(text, ['చరిత్ర', 'చివరి అప్‌డేట్', 'ట్రాకింగ్ ఈవెంట్'])) return 'history';
      if (containsAny(text, ['ఆలస్యం', 'ఆలస్యమైంది', 'లేట్'])) return 'delay';
      if (containsAny(text, ['ఎక్కడ', 'స్థానం', 'లొకేషన్'])) return 'location';
      if (containsAny(text, ['ఎప్పుడు', 'చేరుతుంది', 'డెలివరీ తేదీ'])) return 'eta';
      if (containsAny(text, ['జాబితా', 'నా షిప్‌మెంట్‌లు', 'నా పార్సెల్‌లు', 'అన్నీ చూపించు'])) return 'overview';
      if (containsAny(text, ['బుక్', 'బుకింగ్', 'ఆర్డర్', 'పార్సెల్ పంప', 'షిప్‌మెంట్ సృష్టించ'])) return 'booking';
      if (containsAny(text, ['స్థితి', 'స్టేటస్', 'ట్రాక్', 'షిప్‌మెంట్', 'పార్సెల్'])) return 'status';
      if (containsAny(text, ['యాప్', 'స్విఫ్ట్‌ట్రాక్'])) return 'applicationHelp:appSummary';
      if (hasTrackingNumber) return 'status';
      return 'unknown';
    }
    if (language === 'hi') {
      if (containsAny(text, ['नमस्ते', 'नमस्कार', 'हैलो', 'हाय', 'सुप्रभात'])) return 'greeting';
      if (containsAny(text, ['मदद', 'क्या कर सकते'])) return 'help';
      const asksHow = containsAny(text, ['कैसे', 'क्यों', 'क्या तरीका', 'किस तरह']);
      if (asksHow && containsAny(text, ['एडमिन', 'प्रशासक', 'एजेंट', 'भेजने वाले', 'पाने वाले', 'भूमिका'])) return 'applicationHelp:roles';
      if (asksHow && containsAny(text, ['खाता', 'लॉगिन', 'पंजीकरण', 'पासवर्ड', 'ईमेल'])) return 'applicationHelp:accounts';
      if (asksHow && containsAny(text, ['बुक', 'बुकिंग', 'ऑर्डर', 'कीमत', 'दाम', 'भुगतान', 'भेजना'])) return 'applicationHelp:booking';
      if (asksHow && containsAny(text, ['डिलीवरी', 'अनुमान', 'गारंटी', 'समय सीमा'])) return 'applicationHelp:delivery';
      if (asksHow && containsAny(text, ['ट्रैकिंग', 'ट्रैक', 'जीपीएस', 'लाइव', 'मार्ग'])) return 'applicationHelp:tracking';
      if (asksHow && containsAny(text, ['सूचना', 'नोटिफिकेशन', 'अपडेट'])) return 'applicationHelp:notifications';
      if (containsAny(text, ['कब', 'कब तक', 'कितने दिन', 'कितने दिनों', 'पहुँचेगी', 'पहुँचेगा', 'पहुंचेगी', 'पहुंचेगा', 'आएगी', 'आएगा', 'डिलीवरी तारीख'])) return 'eta';
      if (containsAny(text, ['कहाँ', 'कहां', 'किधर', 'जगह', 'स्थान', 'लोकेशन'])) return 'location';
      if (containsAny(text, ['देरी', 'देर', 'लेट', 'विलंब', 'अटक', 'रुक गई', 'रुकी'])) return 'delay';
      if (containsAny(text, ['इतिहास', 'आखिरी अपडेट', 'पिछला अपडेट', 'पुराना अपडेट', 'ट्रैकिंग अपडेट', 'पिछली घटना'])) return 'history';
      if (containsAny(text, ['कितने पार्सल', 'कितनी शिपमेंट', 'कुल पार्सल', 'कुल शिपमेंट', 'शिपमेंट की संख्या', 'पार्सल की संख्या'])) return 'count';
      if (containsAny(text, ['सूची', 'लिस्ट', 'मेरी शिपमेंट दिखाओ', 'मेरे पार्सल दिखाओ', 'सब दिखाओ', 'सभी शिपमेंट', 'सारे पार्सल'])) return 'overview';
      if (containsAny(text, ['सूचना', 'सूचनाएँ', 'नोटिफिकेशन', 'ताज़ा अपडेट', 'नया अपडेट', 'अपडेट दिखाओ'])) return 'notifications';
      if (containsAny(text, ['बुक', 'बुकिंग', 'ऑर्डर', 'भेजना', 'पार्सल भेज', 'कूरियर भेज'])) return 'booking';
      if (containsAny(text, ['एडमिन', 'प्रशासक', 'डिलीवरी एजेंट', 'भेजने वाले', 'पाने वाले', 'भूमिका'])) return 'applicationHelp:roles';
      if (containsAny(text, ['खाता', 'लॉगिन', 'पंजीकरण', 'पासवर्ड', 'ईमेल', 'रजिस्टर'])) return 'applicationHelp:accounts';
      if (containsAny(text, ['कीमत', 'दाम', 'भुगतान', 'कितना खर्च'])) return 'applicationHelp:booking';
      if (containsAny(text, ['स्थिति', 'स्टेटस', 'ट्रैक', 'शिपमेंट', 'पार्सल'])) return 'status';
      if (containsAny(text, ['ऐप', 'स्विफ्टट्रैक'])) return 'applicationHelp:appSummary';
      if (hasTrackingNumber) return 'status';
      return 'unknown';
    }
    if (containsAny(text, ['hello', 'hi there', 'good morning'])) return 'greeting';
    if (containsAny(text, ['help', 'support', 'what can you do'])) return 'help';

    const hasShipmentReference = hasTrackingNumber
      || containsAny(text, ['my shipment', 'my parcel', 'my package', 'my delivery', 'my eta', 'my order', 'this shipment', 'this parcel']);
    const asksHowItWorks = containsAny(text, [
      'how do', 'how can', 'how does', 'how is', 'how to', 'how much', 'how long', 'what is', 'what are', 'what does', 'explain', 'why ',
      'tell me about', 'who can', 'who is', 'what can', 'does the app', 'is there', 'can i', 'are '
    ]);

    if (containsAny(text, ['how many', 'count', 'number of shipments'])) return 'count';
    if (containsAny(text, ['latest notification', 'latest update', 'recent update', 'unread notification', 'show my notifications'])) return 'notifications';

    if (!hasShipmentReference && asksHowItWorks) {
      if (containsAny(text, ['admin', 'administrator', 'agent', 'sender', 'receiver', 'role', 'permission'])) return 'applicationHelp:roles';
      if (containsAny(text, ['login', 'log in', 'register', 'registration', 'sign up', 'password', 'account', 'email'])) return 'applicationHelp:accounts';
      if (containsAny(text, ['book', 'booking', 'parcel', 'shipment', 'price', 'cost', 'payment'])) return 'applicationHelp:booking';
      if (containsAny(text, ['estimate', 'estimated delivery', 'delivery', 'time window', 'delay', 'late', 'guarantee', 'standard', 'express', 'same day'])) return 'applicationHelp:delivery';
      if (containsAny(text, ['gps', 'live location', 'real-time', 'checkpoint', 'route'])
        || /\btrack(?:ing)?\b/.test(text)) return 'applicationHelp:tracking';
      if (containsAny(text, ['notification', 'notifications', 'alert', 'update'])) return 'applicationHelp:notifications';
      if (/\b(swifttrack|application|app)\b/.test(text)) return 'applicationHelp:appSummary';
    }

    if (containsAny(text, ['notification', 'notifications', 'latest update', 'recent update', 'alert'])) return 'notifications';
    if (containsAny(text, ['book', 'booking', 'create a shipment', 'send a parcel'])) return 'booking';
    if (containsAny(text, ['history', 'last event', 'tracking event'])) return 'history';
    if (containsAny(text, ['delay', 'delayed', 'late'])) return 'delay';
    if (containsAny(text, ['where', 'location', 'located'])) return 'location';
    if (containsAny(text, ['when', 'eta', 'arrive', 'arrival', 'delivery date', 'deliver'])) return 'eta';
    if (containsAny(text, ['first one', 'second one', '1st', '2nd'])) return 'status';
    if (containsAny(text, ['status', 'track'])) return 'status';
    if (containsAny(text, ['list my', 'show my', 'all shipments', 'my shipments', 'my parcels'])) return 'overview';
    if (containsAny(text, ['shipment', 'parcel', 'package'])) return 'status';
    if (containsAny(text, ['gps', 'live tracking', 'real-time', 'route checkpoint'])) return 'applicationHelp:tracking';
    if (containsAny(text, ['admin', 'administrator', 'delivery agent', 'receiver account', 'sender account'])) return 'applicationHelp:roles';
    if (containsAny(text, ['forgot password', 'reset password', 'register', 'registration', 'sign in', 'login'])) return 'applicationHelp:accounts';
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
    const second = containsAny(text, ['second', '2nd']);
    const first = containsAny(text, ['first', '1st']);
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
    if (!date) {
      return language === 'te' ? 'షెడ్యూల్ కాలేదు' : language === 'hi' ? 'तय नहीं है' : 'not scheduled';
    }
    return new Intl.DateTimeFormat(languages[language].locale, { dateStyle: 'long' }).format(new Date(`${date}T00:00:00`));
  }

  function formatWindow(start, end) {
    return start && end ? `${start.slice(0, 5)}–${end.slice(0, 5)}` : '';
  }

  function statusLabel(status, language = 'en') {
    const localized = localizedStatusLabels[language];
    return (localized && localized[status]) || statusLabels[status] || (status || 'unknown').replaceAll('_', ' ').toLowerCase();
  }

  function summarizeNotification(message, language) {
    const tracking = message.match(/\bST-[A-Z0-9]{8}\b/i)?.[0];
    if (language === 'en') return { message, tracking };
    const normalized = message.toLowerCase();
    const statusCode = Object.entries(statusLabels)
      .find(([, label]) => normalized.includes(label))?.[0];
    return {
      tracking,
      status: statusCode ? statusLabel(statusCode, language) : '',
      location: message.match(/location is ([^;.)]+)/i)?.[1] || message.match(/\bat ([^)]+)\)/i)?.[1],
      linked: normalized.includes('addressed to you is now linked')
    };
  }

  function buildReply({
    intent,
    language = 'en',
    topic,
    shipments = [],
    selection = { type: 'none' },
    events = [],
    notifications = [],
    context = {},
    isSender = true
  }) {
    const nextContext = { ...context };
    if (intent.startsWith('applicationHelp')) {
      const helpTopic = topic || intent.split(':')[1] || 'unknown';
      return { ...localize(language, helpTopic), context: nextContext };
    }
    if (intent === 'languageMismatch' || intent === 'englishOnly') {
      return { ...localize(language, intent === 'englishOnly' ? 'languageMismatch' : intent), context: nextContext };
    }
    if (intent === 'greeting' || intent === 'help' || intent === 'unknown' || intent === 'booking') {
      const key = intent === 'booking' ? (isSender ? 'bookingSender' : 'bookingReceiver') : intent;
      return { ...localize(language, key), context: nextContext };
    }

    if (intent === 'notifications') {
      if (!notifications.length) return { ...localize(language, 'noNotifications'), context: nextContext };
      const latest = notifications.slice().sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return {
        ...localize(language, 'latestNotification', summarizeNotification(latest.message, language)),
        context: nextContext
      };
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
          items: listed.map(item => `${item.trackingNumber}: ${statusLabel(item.status, language)}`)
        }),
        context: nextContext
      };
    }

    const shipment = selection.shipment;
    nextContext.activeShipmentId = shipment.id;
    const tracking = shipment.trackingNumber;
    const status = statusLabel(shipment.status, language);
    const location = shipment.currentLocation || (language === 'te' ? 'అందుబాటులో లేదు' : language === 'hi' ? 'उपलब्ध नहीं है' : 'not available');
    const etaDate = formatDate(shipment.expectedDelivery, language);
    const deliveryWindow = formatWindow(shipment.estimatedDeliveryStart, shipment.estimatedDeliveryEnd);
    const eta = `${etaDate}${deliveryWindow ? `, ${deliveryWindow}` : ''}`;

    if (intent === 'location') {
      return { ...localize(language, 'location', { tracking, location }), context: nextContext };
    }
    if (intent === 'eta') {
      return { ...localize(language, 'eta', { tracking, eta }), context: nextContext };
    }
    if (intent === 'delay') {
      return {
        ...localize(language, 'delay', {
          tracking,
          status,
          reason: shipment.delayReason && (language === 'en' || isLanguageText(shipment.delayReason, language))
            ? shipment.delayReason
            : ''
        }),
        context: nextContext
      };
    }
    if (intent === 'history') {
      if (!events.length) return { ...localize(language, 'noHistory', { tracking }), context: nextContext };
      const latest = events.slice().sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      const latestLocation = latest.location || location;
      const timestamp = latest.timestamp ? new Intl.DateTimeFormat(
        languages[language].locale,
        { dateStyle: 'medium', timeStyle: 'short' }
      ).format(new Date(latest.timestamp)) : '';
      return {
        ...localize(language, 'history', {
          tracking,
          status: statusLabel(latest.status, language),
          location: latestLocation,
          description: latest.description && (language === 'en' || isLanguageText(latest.description, language))
            ? latest.description
            : '',
          timestamp
        }),
        context: nextContext
      };
    }

    return {
      ...localize(language, 'status', {
        tracking,
        status,
        location,
        eta: shipment.expectedDelivery
          ? (language === 'te' ? `అంచనా డెలివరీ: ${eta}.` : language === 'hi' ? `अनुमानित डिलीवरी: ${eta}।` : `Estimated delivery: ${eta}.`)
          : (language === 'te' ? 'డెలివరీ సమయం షెడ్యూల్ కాలేదు.' : language === 'hi' ? 'डिलीवरी का समय तय नहीं है।' : 'Estimated delivery is not scheduled.')
      }),
      context: nextContext
    };
  }

  return {
    languages,
    buildReply,
    detectIntent,
    isEnglishText,
    isLanguageText,
    localize,
    requiresShipments,
    selectShipment
  };
}));
