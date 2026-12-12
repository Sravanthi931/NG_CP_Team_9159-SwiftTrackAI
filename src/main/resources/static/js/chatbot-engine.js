(function (root, factory) {
  const engine = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = engine;
  } else {
    root.SwiftTrackChatbot = engine;
  }
}(globalThis, function () {
  const languages = {
    en: { label: 'English', locale: 'en-US' }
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
    noVoice: 'No English speech voice is available on this device. Enable an English voice to hear spoken replies.',
    speechMuted: 'Spoken replies are muted.',
    speechUnmuted: 'Spoken replies are on.'
  };

  function resolveMessage(message, values) {
    return typeof message === 'function' ? message(values) : message;
  }

  function localize(language, key, values = {}) {
    const text = resolveMessage(messages[key] || messages.unknown, values);
    return { text, spoken: text };
  }

  function containsAny(text, words) {
    return words.some(word => text.includes(word));
  }

  function isEnglishText(text) {
    return !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text || '');
  }

  function detectIntent(question) {
    const text = (question || '').normalize('NFKC').toLocaleLowerCase();
    if (!isEnglishText(text)) return 'englishOnly';
    if (containsAny(text, ['hello', 'hi there', 'good morning'])) return 'greeting';
    if (containsAny(text, ['help', 'support', 'what can you do'])) return 'help';

    const hasTrackingNumber = /\bST-[A-Z0-9]{8}\b/i.test(question || '');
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

  function formatDate(date) {
    if (!date) return 'not scheduled';
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(`${date}T00:00:00`));
  }

  function formatWindow(start, end) {
    return start && end ? `${start.slice(0, 5)}–${end.slice(0, 5)}` : '';
  }

  function statusLabel(status) {
    return statusLabels[status] || (status || 'unknown').replaceAll('_', ' ').toLowerCase();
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
      return { ...localize('en', helpTopic), context: nextContext };
    }
    if (intent === 'englishOnly') {
      return { ...localize('en', 'englishOnly'), context: nextContext };
    }
    if (intent === 'greeting' || intent === 'help' || intent === 'unknown' || intent === 'booking') {
      const key = intent === 'booking' ? (isSender ? 'bookingSender' : 'bookingReceiver') : intent;
      return { ...localize('en', key), context: nextContext };
    }

    if (intent === 'notifications') {
      if (!notifications.length) return { ...localize('en', 'noNotifications'), context: nextContext };
      const latest = notifications.slice().sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      return { ...localize('en', 'latestNotification', { message: latest.message }), context: nextContext };
    }

    if (!requiresShipments(intent)) {
      return { ...localize('en', 'unknown'), context: nextContext };
    }
    if (selection.type === 'notFound') {
      return { ...localize('en', 'notFound', { tracking: selection.tracking }), context: nextContext };
    }
    if (intent === 'count') {
      return { ...localize('en', 'count', { count: shipments.length }), context: nextContext };
    }
    if (selection.type === 'none') {
      return { ...localize('en', 'noShipments'), context: nextContext };
    }
    if (selection.type === 'ambiguous') {
      return { ...localize('en', 'whichShipment'), context: nextContext };
    }
    if (selection.type === 'all' || intent === 'overview') {
      const listed = shipments.slice(0, 5);
      nextContext.recentShipmentIds = listed.map(item => item.id);
      return {
        ...localize('en', 'overview', {
          items: listed.map(item => `${item.trackingNumber}: ${statusLabel(item.status)}`)
        }),
        context: nextContext
      };
    }

    const shipment = selection.shipment;
    nextContext.activeShipmentId = shipment.id;
    const tracking = shipment.trackingNumber;
    const status = statusLabel(shipment.status);
    const location = shipment.currentLocation || 'not available';
    const etaDate = formatDate(shipment.expectedDelivery);
    const deliveryWindow = formatWindow(shipment.estimatedDeliveryStart, shipment.estimatedDeliveryEnd);
    const eta = `${etaDate}${deliveryWindow ? `, ${deliveryWindow}` : ''}`;

    if (intent === 'location') {
      return { ...localize('en', 'location', { tracking, location }), context: nextContext };
    }
    if (intent === 'eta') {
      return { ...localize('en', 'eta', { tracking, eta }), context: nextContext };
    }
    if (intent === 'delay') {
      return {
        ...localize('en', 'delay', { tracking, status, reason: shipment.delayReason || '' }),
        context: nextContext
      };
    }
    if (intent === 'history') {
      if (!events.length) return { ...localize('en', 'noHistory', { tracking }), context: nextContext };
      const latest = events.slice().sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];
      const latestLocation = latest.location || location;
      const timestamp = latest.timestamp ? new Intl.DateTimeFormat(
        languages.en.locale,
        { dateStyle: 'medium', timeStyle: 'short' }
      ).format(new Date(latest.timestamp)) : '';
      return {
        ...localize('en', 'history', {
          tracking,
          status: statusLabel(latest.status),
          location: latestLocation,
          description: latest.description || '',
          timestamp
        }),
        context: nextContext
      };
    }

    return {
      ...localize('en', 'status', {
        tracking,
        status,
        location,
        eta: shipment.expectedDelivery ? `Estimated delivery: ${eta}.` : 'Estimated delivery is not scheduled.'
      }),
      context: nextContext
    };
  }

  return {
    languages,
    buildReply,
    detectIntent,
    isEnglishText,
    localize,
    requiresShipments,
    selectShipment
  };
}));
