document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.reveal').forEach((element, index) => {
    setTimeout(() => element.classList.add('visible'), 120 + index * 140);
  });

  const scene = document.querySelector('.scene');
  if (scene && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('mousemove', event => {
      const x = (event.clientX / window.innerWidth - 0.5) * 8;
      const y = (event.clientY / window.innerHeight - 0.5) * 4;
      scene.style.setProperty('--px', `${x}px`);
      scene.style.setProperty('--py', `${y}px`);
    });
  }

  const csrfToken = document.querySelector('meta[name="_csrf"]')?.content;
  const csrfHeader = document.querySelector('meta[name="_csrf_header"]')?.content;

  const bookingForm = document.querySelector('[data-booking-form]');
  if (bookingForm) {
    let submissionStarted = false;
    bookingForm.addEventListener('submit', event => {
      if (submissionStarted) {
        event.preventDefault();
        return;
      }
      submissionStarted = true;
      const submitButton = bookingForm.querySelector('button[type="submit"]');
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = 'Booking…';
      }
    });
  }

  async function getJson(url, options) {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    if (!response.ok) {
      throw new Error(`Request failed (${response.status}).`);
    }
    return response.status === 204 ? null : response.json();
  }

  function showLiveError(message) {
    let error = document.querySelector('[data-live-update-error]');
    if (!error) {
      error = document.createElement('p');
      error.dataset.liveUpdateError = 'true';
      error.className = 'alert';
      error.setAttribute('role', 'status');
      document.querySelector('main')?.prepend(error);
    }
    error.textContent = message;
  }

  function setText(element, value) {
    if (element && value !== null && value !== undefined) {
      element.textContent = value;
    }
  }

  function displayStatus(status) {
    return (status || '').replaceAll('_', ' ');
  }

  function displayDate(date) {
    if (!date) {
      return 'Not yet scheduled';
    }
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(new Date(`${date}T00:00:00`));
  }

  function displayWindow(start, end) {
    return start && end ? `${start.slice(0, 5)} – ${end.slice(0, 5)}` : 'Not yet scheduled';
  }

  function displayTimestamp(value) {
    return value ? new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(value)) : '—';
  }

  function updateStatusBadge(element, status) {
    if (!element || !status) {
      return;
    }
    element.className = `status-pill status-${status.toLowerCase()}`;
    element.textContent = displayStatus(status);
  }

  function renderRouteStops(container, shipment) {
    if (!container) {
      return;
    }

    const checkpoints = shipment.routeCheckpoints;
    const hasCheckpoints = Array.isArray(checkpoints) && checkpoints.length === 6;
    const delivered = shipment.status === 'DELIVERED';

    container.hidden = false;
    container.classList.add('route-stops');
    container.classList.toggle('route-fallback', !hasCheckpoints);
    container.setAttribute('aria-label', hasCheckpoints ? 'Shipment route checkpoints' : 'Shipment route');
    container.replaceChildren();

    const currentIndex = delivered && hasCheckpoints ? checkpoints.length
      : Number.isInteger(shipment.currentCheckpointIndex) ? shipment.currentCheckpointIndex : -1;
    const progressWidth = delivered ? '100%' : hasCheckpoints
      ? (currentIndex < 0 ? '0%' : `${((currentIndex + 1) / 7) * 100}%`)
      : '50%';
    const line = document.createElement('div');
    line.className = 'route-line';
    const progress = document.createElement('span');
    progress.className = 'route-progress';
    progress.dataset.routeProgress = 'true';
    progress.style.width = progressWidth;
    line.append(progress);
    container.append(line);

    function appendStop(label, name, state) {
      const stop = document.createElement('span');
      stop.className = `route-stop ${state}`;
      const marker = document.createElement('i');
      const stopLabel = document.createElement('small');
      stopLabel.textContent = label;
      const stopName = document.createElement('b');
      stopName.textContent = name || label;
      stop.append(marker, stopLabel, stopName);
      container.append(stop);
    }

    appendStop('Origin', shipment.originCity || 'Pickup',
      hasCheckpoints && currentIndex < 0 ? 'is-current' : 'is-complete');
    if (hasCheckpoints) {
      checkpoints.forEach((checkpoint, index) => {
        const state = index < currentIndex ? 'is-complete'
          : index === currentIndex ? 'is-current' : 'is-upcoming';
        appendStop(`Checkpoint ${index + 1}`, checkpoint, state);
      });
    } else {
      appendStop('Current location', shipment.currentLocation || 'In transit',
        delivered ? 'is-complete' : 'is-current');
    }
    appendStop('Destination', shipment.destinationCity || 'Delivery',
      delivered ? 'is-complete' : 'is-upcoming');
  }

  function updateShipmentRow(row, shipment) {
    updateStatusBadge(row.querySelector('[data-shipment-status]'), shipment.status);
    setText(row.querySelector('[data-shipment-location]'), shipment.currentLocation);
    setText(row.querySelector('[data-shipment-eta]'), displayDate(shipment.expectedDelivery));
    setText(row.querySelector('[data-shipment-window]'), displayWindow(shipment.estimatedDeliveryStart, shipment.estimatedDeliveryEnd));
    setText(row.querySelector('[data-shipment-updated]'), displayTimestamp(shipment.lastUpdated));
    renderRouteStops(row.querySelector('[data-shipment-route]'), shipment);

    let delay = row.querySelector('.delay-message');
    if (shipment.delayReason) {
      if (!delay) {
        delay = document.createElement('p');
        delay.className = 'delay-message';
        row.append(delay);
      }
      delay.textContent = `Delay reason: ${shipment.delayReason}`;
    } else if (delay) {
      delay.remove();
    }
  }

  const shipmentList = document.querySelector('[data-live-shipments]');
  if (shipmentList) {
    const refreshShipments = async () => {
      try {
        const shipments = await getJson('/api/shipments');
        const byId = new Map(shipments.map(shipment => [String(shipment.id), shipment]));
        shipmentList.querySelectorAll('[data-shipment-id]').forEach(row => {
          const shipment = byId.get(row.dataset.shipmentId);
          if (shipment) {
            updateShipmentRow(row, shipment);
          }
        });
      } catch (error) {
        console.error('Shipment refresh failed.', error);
        showLiveError('Could not refresh shipment updates. Check your connection and try again.');
      }
    };
    refreshShipments();
    window.setInterval(refreshShipments, 5000);
  }

  const notifications = document.querySelector('[data-notifications]');
  if (notifications) {
    function renderNotifications(items) {
      notifications.replaceChildren();
      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-small';
        empty.textContent = 'Shipment updates will appear here.';
        notifications.append(empty);
        return;
      }

      items.forEach(item => {
        const note = document.createElement('div');
        note.className = `note${item.read ? ' is-read' : ''}`;
        note.dataset.notificationId = item.id;
        const dot = document.createElement('span');
        dot.className = 'note-dot';
        const text = document.createElement('p');
        text.textContent = item.message;
        const created = document.createElement('small');
        created.textContent = displayTimestamp(item.createdAt);
        note.append(dot, text, created);
        if (!item.read) {
          const button = document.createElement('button');
          button.className = 'notification-read';
          button.type = 'button';
          button.dataset.markRead = 'true';
          button.textContent = 'Mark read';
          note.append(button);
        }
        notifications.append(note);
      });
    }

    const refreshNotifications = async () => {
      try {
        const [items, unread] = await Promise.all([
          getJson('/api/notifications'),
          getJson('/api/notifications/unread-count')
        ]);
        renderNotifications(items);
        document.querySelectorAll('[data-unread-count]').forEach(element => {
          element.textContent = unread.count;
        });
      } catch (error) {
        console.error('Notification refresh failed.', error);
        showLiveError('Could not refresh notifications. Check your connection and try again.');
      }
    };

    notifications.addEventListener('click', async event => {
      const button = event.target.closest('[data-mark-read]');
      if (!button) {
        return;
      }
      const note = button.closest('[data-notification-id]');
      try {
        await getJson(`/api/notifications/${encodeURIComponent(note.dataset.notificationId)}/read`, {
          method: 'POST',
          headers: { [csrfHeader]: csrfToken }
        });
        await refreshNotifications();
      } catch (error) {
        console.error('Marking notification as read failed.', error);
        showLiveError('Could not mark the notification as read.');
      }
    });

    window.setInterval(refreshNotifications, 15000);
  }

  const trackingPage = document.querySelector('[data-public-tracking]');
  if (trackingPage) {
    const trackingNumber = encodeURIComponent(trackingPage.dataset.publicTracking);
    const timeline = trackingPage.querySelector('[data-tracking-timeline]');
    const refreshTracking = async () => {
      try {
        const [shipment, events] = await Promise.all([
          getJson(`/api/public/shipments/${trackingNumber}`),
          getJson(`/api/public/shipments/${trackingNumber}/events`)
        ]);
        updateStatusBadge(trackingPage.querySelector('[data-shipment-status]'), shipment.status);
        setText(trackingPage.querySelector('[data-shipment-location]'), shipment.currentLocation);
        setText(trackingPage.querySelector('[data-delivery-risk]'), shipment.deliveryRisk);
        setText(trackingPage.querySelector('[data-shipment-date]'), displayDate(shipment.expectedDelivery));
        setText(trackingPage.querySelector('[data-shipment-window]'), displayWindow(shipment.estimatedDeliveryStart, shipment.estimatedDeliveryEnd));
        setText(trackingPage.querySelector('[data-shipment-updated]'), displayTimestamp(shipment.lastUpdated));
        renderRouteStops(trackingPage.querySelector('[data-route-stops]'), shipment);
        const statusPanel = trackingPage.querySelector('.tracking-top > div');
        let delay = trackingPage.querySelector('[data-delay-reason]');
        if (shipment.delayReason) {
          if (!delay) {
            delay = document.createElement('p');
            delay.className = 'delay-message';
            delay.dataset.delayReason = 'true';
            statusPanel.append(delay);
          }
          delay.textContent = `Delay reason: ${shipment.delayReason}`;
        } else if (delay) {
          delay.remove();
        }
        if (timeline) {
          timeline.replaceChildren();
          events.forEach((item, index) => {
            const event = document.createElement('div');
            event.className = index === events.length - 1 ? 'is-current' : '';
            const dot = document.createElement('span');
            dot.className = 'timeline-dot';
            const details = document.createElement('div');
            const title = document.createElement('b');
            title.textContent = displayStatus(item.status);
            const description = document.createElement('p');
            description.textContent = item.description || '';
            const location = document.createElement('small');
            location.textContent = `${item.location || ''} · ${displayTimestamp(item.timestamp)}`;
            details.append(title, description);
            if (item.delayReason) {
              const reason = document.createElement('p');
              reason.className = 'delay-message';
              reason.textContent = `Delay reason: ${item.delayReason}`;
              details.append(reason);
            }
            details.append(location);
            event.append(dot, details);
            timeline.append(event);
          });
        }
      } catch (error) {
        console.error('Tracking refresh failed.', error);
        showLiveError('Could not refresh tracking information. Check your connection and try again.');
      }
    };
    refreshTracking();
    window.setInterval(refreshTracking, 5000);
  }

  const supportChat = document.querySelector('[data-support-chat]');
  if (supportChat) {
    const panel = supportChat.querySelector('[data-chat-panel]');
    const toggle = supportChat.querySelector('[data-chat-toggle]');
    const toggleLabel = supportChat.querySelector('[data-chat-toggle-label]');
    const close = supportChat.querySelector('[data-chat-close]');
    const conversation = supportChat.querySelector('[data-chat-conversation]');
    const languagePicker = supportChat.querySelector('[data-chat-language-picker]');
    const languagePrompt = supportChat.querySelector('[data-chat-language-prompt]');
    const languageButtons = [...supportChat.querySelectorAll('[data-chat-language]')];
    const title = supportChat.querySelector('[data-chat-title]');
    const subtitle = supportChat.querySelector('[data-chat-subtitle]');
    const messages = supportChat.querySelector('[data-chat-messages]');
    const form = supportChat.querySelector('[data-chat-form]');
    const input = supportChat.querySelector('[data-chat-input]');
    const inputLabel = form.querySelector('label');
    const send = form.querySelector('button[type="submit"]');
    const microphone = supportChat.querySelector('[data-chat-microphone]');
    const replay = supportChat.querySelector('[data-chat-replay]');
    const mute = supportChat.querySelector('[data-chat-mute]');
    const engine = window.SwiftTrackChatbot;
    let language = null;
    let chatContext = {};
    let lastSpokenAnswer = '';
    let muted = false;
    let recognition = null;
    let voiceTextPending = false;
    let greeted = false;
    let pendingSpeech = null;
    let voiceWaitTimer = null;
    let voiceChangedHandler = null;
    const voiceWarnings = new Set();

    function localized(key) {
      return engine.localize(language || 'en', key).text;
    }

    function updateChatLanguage() {
      title.textContent = localized('assistantTitle');
      subtitle.textContent = localized('assistantSubtitle');
      panel.setAttribute('aria-label', localized('assistantTitle'));
      close.setAttribute('aria-label', localized('closeChat'));
      toggleLabel.textContent = localized('helpButton');
      languagePicker.setAttribute('aria-label', localized('chooseLanguage'));
      languagePrompt.textContent = localized('chooseLanguage');
      languageButtons.forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.chatLanguage === language));
      });
      microphone.textContent = localized('mic');
      microphone.setAttribute('aria-label', localized('speakQuestion'));
      replay.textContent = localized('replay');
      replay.setAttribute('aria-label', localized('replayAnswer'));
      mute.textContent = muted ? localized('unmute') : localized('mute');
      mute.setAttribute('aria-label', muted ? localized('unmuteAnswers') : localized('muteAnswers'));
      inputLabel.textContent = localized('messageLabel');
      input.placeholder = localized('placeholder');
      send.textContent = localized('send');
      send.setAttribute('aria-label', localized('send'));
      if (!language) {
        languagePrompt.textContent = 'Choose a language to start chatting. / చాట్ ప్రారంభించడానికి భాషను ఎంచుకోండి. / चैट शुरू करने के लिए भाषा चुनें।';
      }
    }

    function appendChatMessage(message, sender) {
      const bubble = document.createElement('p');
      bubble.className = `support-chat-bubble support-chat-${sender}`;
      bubble.textContent = message;
      messages.append(bubble);
      messages.scrollTop = messages.scrollHeight;
    }

    function clearPendingSpeech() {
      if (voiceWaitTimer !== null) {
        window.clearTimeout(voiceWaitTimer);
        voiceWaitTimer = null;
      }
      if (voiceChangedHandler && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener('voiceschanged', voiceChangedHandler);
        voiceChangedHandler = null;
      }
      pendingSpeech = null;
    }

    function matchingVoice(locale) {
      const voices = window.speechSynthesis.getVoices();
      const normalizedLocale = locale.toLowerCase();
      const languagePrefix = normalizedLocale.split('-')[0];
      const getVoiceLocale = voice => voice.lang.toLowerCase().replaceAll('_', '-');
      return voices.find(voice => getVoiceLocale(voice) === normalizedLocale)
        || voices.find(voice => getVoiceLocale(voice) === languagePrefix
          || getVoiceLocale(voice).startsWith(`${languagePrefix}-`));
    }

    function showMissingVoice(selectedLanguage) {
      if (voiceWarnings.has(selectedLanguage)) return;
      voiceWarnings.add(selectedLanguage);
      appendChatMessage(engine.localize(selectedLanguage, 'noVoice').text, 'bot');
    }

    function speakWithVoice(text, selectedLanguage, voice) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = engine.languages[selectedLanguage].locale;
      utterance.voice = voice;
      utterance.onerror = event => {
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          showMissingVoice(selectedLanguage);
        }
      };
      voiceWarnings.delete(selectedLanguage);
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
    }

    function speakAnswer(text, selectedLanguage = language) {
      lastSpokenAnswer = text;
      replay.disabled = !text;
      if (muted || !text) return;
      if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
        appendChatMessage(localized('speechUnavailable'), 'bot');
        return;
      }

      clearPendingSpeech();
      window.speechSynthesis.cancel();
      const locale = engine.languages[selectedLanguage].locale;
      const voice = matchingVoice(locale);
      if (voice) {
        speakWithVoice(text, selectedLanguage, voice);
        return;
      }

      pendingSpeech = { text, language: selectedLanguage };
      voiceChangedHandler = () => {
        if (!pendingSpeech) return;
        const voice = matchingVoice(engine.languages[pendingSpeech.language].locale);
        if (!voice) return;
        const pending = pendingSpeech;
        clearPendingSpeech();
        speakWithVoice(pending.text, pending.language, voice);
      };
      window.speechSynthesis.addEventListener('voiceschanged', voiceChangedHandler);
      voiceWaitTimer = window.setTimeout(() => {
        const pending = pendingSpeech;
        clearPendingSpeech();
        if (!pending) return;
        const lateVoice = matchingVoice(engine.languages[pending.language].locale);
        if (lateVoice) {
          speakWithVoice(pending.text, pending.language, lateVoice);
        } else {
          showMissingVoice(pending.language);
        }
      }, 5000);
    }

    function appendBotReply(reply, shouldSpeak, selectedLanguage = language) {
      appendChatMessage(reply.text, 'bot');
      if (shouldSpeak !== false) {
        speakAnswer(reply.spoken, selectedLanguage);
      }
    }

    function toggleChat(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        languagePicker.hidden = false;
        conversation.hidden = !language;
        (language ? input : languageButtons[0]).focus();
      } else {
        if (recognition) {
          recognition.stop();
          recognition = null;
        }
        clearPendingSpeech();
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        toggle.focus();
      }
    }

    async function answerChat(question, selectedLanguage) {
      const intent = engine.detectIntent(question, selectedLanguage);
      let shipments = [];
      let selection = { type: 'none' };
      let events = [];
      let notifications = [];

      if (engine.requiresShipments(intent)) {
        shipments = await getJson('/api/shipments');
        selection = engine.selectShipment(question, shipments, chatContext, intent);
        if (intent === 'history' && selection.type === 'one') {
          events = await getJson(`/api/shipments/${encodeURIComponent(selection.shipment.id)}/events`);
        }
      } else if (intent === 'notifications') {
        notifications = await getJson('/api/notifications');
      }

      const reply = engine.buildReply({
        intent,
        shipments,
        selection,
        events,
        notifications,
        context: chatContext,
        isSender: Boolean(document.querySelector('.dashboard-head .btn[href="/booking"]')),
        language: selectedLanguage
      });
      chatContext = reply.context;
      return reply;
    }

    languageButtons.forEach(button => {
      button.addEventListener('click', () => {
        const selectedLanguage = button.dataset.chatLanguage;
        const changed = language !== null && language !== selectedLanguage;
        if (changed) {
          if (recognition) recognition.stop();
          clearPendingSpeech();
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          lastSpokenAnswer = '';
          replay.disabled = true;
        }
        language = selectedLanguage;
        updateChatLanguage();
        conversation.hidden = false;
        input.focus();
        if (changed) {
          appendBotReply(engine.localize(language, 'languageChanged'));
        } else if (!greeted) {
          appendBotReply(engine.buildReply({ intent: 'greeting', language }));
          greeted = true;
        }
      });
    });

    toggle.addEventListener('click', () => toggleChat(panel.hidden));
    close.addEventListener('click', () => toggleChat(false));
    microphone.addEventListener('click', () => {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        appendBotReply(engine.localize(language, 'micUnsupported'));
        return;
      }
      if (recognition) {
        recognition.stop();
      }
      recognition = new SpeechRecognition();
      recognition.lang = engine.languages[language].locale;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      const existingText = input.value.trim();
      let finalTranscript = '';
      recognition.onresult = event => {
        let interimTranscript = '';
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const transcript = event.results[index][0].transcript.trim();
          if (event.results[index].isFinal) {
            finalTranscript = [finalTranscript, transcript].filter(Boolean).join(' ');
          } else {
            interimTranscript = [interimTranscript, transcript].filter(Boolean).join(' ');
          }
        }
        const recognizedText = [finalTranscript, interimTranscript].filter(Boolean).join(' ');
        input.value = [existingText, recognizedText].filter(Boolean).join(' ');
        voiceTextPending = Boolean(recognizedText);
      };
      recognition.onerror = event => appendBotReply(engine.localize(
        language,
        event.error === 'language-not-supported' ? 'speechLanguageUnsupported' : 'micFailed'
      ));
      recognition.onend = () => {
        recognition = null;
        microphone.disabled = false;
      };
      microphone.disabled = true;
      try {
        input.focus();
        recognition.start();
      } catch (error) {
        recognition = null;
        microphone.disabled = false;
        console.error('Voice input could not start.', error);
        appendBotReply(engine.localize(language, 'micFailed'));
      }
    });
    replay.addEventListener('click', () => speakAnswer(lastSpokenAnswer));
    input.addEventListener('keydown', event => {
      if (event.key === 'Enter' && voiceTextPending) {
        event.preventDefault();
      }
    });
    mute.addEventListener('click', () => {
      muted = !muted;
      mute.setAttribute('aria-pressed', String(muted));
      updateChatLanguage();
      if (muted && 'speechSynthesis' in window) {
        clearPendingSpeech();
        window.speechSynthesis.cancel();
      }
      appendBotReply(engine.localize(language, muted ? 'speechMuted' : 'speechUnmuted'), false);
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!language) {
        appendChatMessage(
          'Choose a language to start chatting. / చాట్ ప్రారంభించడానికి ఒక భాషను ఎంచుకోండి. / चैट शुरू करने के लिए एक भाषा चुनें।',
          'bot'
        );
        return;
      }
      const question = input.value.trim();
      if (!question) {
        return;
      }
      const selectedLanguage = language;
      if (!engine.isLanguageText(question, selectedLanguage)) {
        input.value = '';
        voiceTextPending = false;
        appendBotReply(engine.buildReply({ intent: 'languageMismatch', language: selectedLanguage }));
        return;
      }
      if (recognition) {
        recognition.abort();
        recognition = null;
        microphone.disabled = false;
      }
      appendChatMessage(question, 'user');
      input.value = '';
      voiceTextPending = false;
      send.disabled = true;
      try {
        appendBotReply(await answerChat(question, selectedLanguage), true, selectedLanguage);
      } catch (error) {
        console.error('Support chat could not load shipment information.', error);
        appendBotReply(engine.localize(selectedLanguage, 'unavailable'), true, selectedLanguage);
      } finally {
        send.disabled = false;
      }
    });
  }

  document.querySelectorAll('[data-admin-update]').forEach(form => {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const result = form.querySelector('.update-result');
      result.classList.remove('is-error');
      result.textContent = 'Saving…';
      const values = Object.fromEntries(new FormData(form).entries());
      const body = {
        status: values.status,
        location: values.location,
        expectedDelivery: values.expectedDelivery || null,
        estimatedDeliveryStart: values.estimatedDeliveryStart || null,
        estimatedDeliveryEnd: values.estimatedDeliveryEnd || null,
        delayReason: values.delayReason || null,
        remarks: values.remarks || null
      };
      try {
        const shipment = await getJson(`/api/admin/shipments/${encodeURIComponent(form.dataset.adminUpdate)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', [csrfHeader]: csrfToken },
          body: JSON.stringify(body)
        });
        updateStatusBadge(form.closest('.admin-shipment').querySelector('[data-shipment-status]'), shipment.status);
        const row = form.closest('.admin-shipment');
        setText(row.querySelector('[data-admin-location]'), shipment.currentLocation);
        setText(row.querySelector('[data-admin-date]'), displayDate(shipment.expectedDelivery));
        setText(row.querySelector('[data-admin-window]'), displayWindow(shipment.estimatedDeliveryStart, shipment.estimatedDeliveryEnd));
        setText(row.querySelector('[data-admin-updated]'), displayTimestamp(shipment.lastUpdated));
        result.textContent = 'Update sent to sender and receiver.';
      } catch (error) {
        console.error('Admin shipment update failed.', error);
        result.classList.add('is-error');
        result.textContent = 'Update failed. Check the status, location, and delivery time window.';
      }
    });
  });
});
