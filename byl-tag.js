(function(window, document) {
  'use strict';

  var SDK_VERSION = '2.1.0';
  var DEFAULT_COLLECTOR = "https://back-end.boostyourleads.ca" + '/api/track';
  var SESSION_TIMEOUT_MS = 30 * 60 * 1000;

  if (window.byl && window.byl._initializedV2) {
    window.byl._duplicateInitCount = (window.byl._duplicateInitCount || 0) + 1;
    return;
  }

  var state = {
    initialized: false,
    duplicateInitCount: 0,
    clientId: null,
    installationId: null,
    propertyId: 'default',
    environment: 'production',
    testMode: false,
    writeKey: null,
    endpoint: DEFAULT_COLLECTOR,
    trackPageview: true,
    trackForms: true,
    trackSpa: true,
    trackScroll: true,
    requireExplicitConsent: false,
    allowlistedFormIds: null,
    debug: false,
    consent: {
      analytics: 'granted',
      advertising: 'granted',
      functional: 'granted',
      mechanism: 'default_policy'
    },
    formListenerAttached: false,
    spaListenersAttached: false,
    scrollListenerAttached: false
  };

  function logDebug() {
    if (state.debug && window.console && window.console.log) {
      var args = Array.prototype.slice.call(arguments);
      args.unshift('[BYL SDK v' + SDK_VERSION + ']');
      window.console.log.apply(window.console, args);
    }
  }

  function generateUuid() {
    var cryptoObj = window.crypto || window.msCrypto;
    if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
      return cryptoObj.randomUUID();
    }
    if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
      var buf = new Uint8Array(16);
      cryptoObj.getRandomValues(buf);
      buf[6] = (buf[6] & 0x0f) | 0x40;
      buf[8] = (buf[8] & 0x3f) | 0x80;
      var hex = '';
      for (var i = 0; i < 16; i++) {
        var h = buf[i].toString(16);
        hex += h.length === 1 ? '0' + h : h;
      }
      return (
        hex.slice(0, 8) + '-' +
        hex.slice(8, 12) + '-' +
        hex.slice(12, 16) + '-' +
        hex.slice(16, 20) + '-' +
        hex.slice(20)
      );
    }
    return 'byl-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 12);
  }

  var PII_QUERY_PARAM_SET = {
    'email': 1,
    'e-mail': 1,
    'e_mail': 1,
    'user_email': 1,
    'customer_email': 1,
    'phone': 1,
    'phone_number': 1,
    'phonenumber': 1,
    'tel': 1,
    'telephone': 1,
    'mobile': 1,
    'name': 1,
    'full_name': 1,
    'fullname': 1,
    'first_name': 1,
    'firstname': 1,
    'fname': 1,
    'last_name': 1,
    'lastname': 1,
    'lname': 1,
    'address': 1,
    'street': 1,
    'street_address': 1,
    'zip': 1,
    'zipcode': 1,
    'zip_code': 1,
    'postal': 1,
    'postal_code': 1,
    'postalcode': 1,
    'ssn': 1
  };

  var ATTRIBUTION_PARAM_SET = {
    'gclid': 1,
    'fbclid': 1,
    'msclkid': 1,
    'rdt_cid': 1,
    'ttclid': 1,
    'wbraid': 1,
    'gbraid': 1,
    'sccid': 1,
    'epik': 1,
    'li_fat_id': 1
  };

  function isProtectedAttributionParam(rawKey) {
    var lower = String(rawKey || '').trim().toLowerCase();
    return lower.indexOf('utm_') === 0 || ATTRIBUTION_PARAM_SET[lower] === 1;
  }

  function isPiiQueryParam(rawKey, rawVal) {
    var lower = String(rawKey || '').trim().toLowerCase();
    if (!lower || isProtectedAttributionParam(lower)) return false;
    if (PII_QUERY_PARAM_SET[lower] === 1) return true;
    var collapsed = lower.replace(/[-_]/g, '');
    if (PII_QUERY_PARAM_SET[collapsed] === 1) return true;
    if (typeof rawVal === 'string' && /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(rawVal)) {
      return true;
    }
    return false;
  }

  function sanitizeSearchString(rawSearch) {
    if (!rawSearch || typeof rawSearch !== 'string') return '';
    var trimmed = rawSearch.charAt(0) === '?' ? rawSearch.slice(1) : rawSearch;
    if (!trimmed) return '';
    try {
      var sp = new URLSearchParams(trimmed);
      var kept = new URLSearchParams();
      sp.forEach(function(val, key) {
        if (!isPiiQueryParam(key, val)) {
          kept.append(key, val);
        }
      });
      var serialized = kept.toString();
      return serialized ? '?' + serialized : '';
    } catch (e) {
      var parts = trimmed.split('&');
      var out = [];
      for (var i = 0; i < parts.length; i++) {
        var eq = parts[i].indexOf('=');
        var k = eq === -1 ? parts[i] : parts[i].slice(0, eq);
        var v = eq === -1 ? '' : parts[i].slice(eq + 1);
        var decodedK = k;
        var decodedV = v;
        try { decodedK = decodeURIComponent(k.replace(/\+/g, ' ')); } catch (errK) {}
        try { decodedV = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (errV) {}
        if (!isPiiQueryParam(decodedK, decodedV)) {
          out.push(parts[i]);
        }
      }
      return out.length ? '?' + out.join('&') : '';
    }
  }

  function sanitizeTrackingUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    try {
      var parsed = new URL(rawUrl, window.location && window.location.origin ? window.location.origin : undefined);
      parsed.username = '';
      parsed.password = '';
      parsed.search = sanitizeSearchString(parsed.search);
      if (parsed.hash) {
        var hIdx = parsed.hash.indexOf('?');
        if (hIdx !== -1) {
          var hashBase = parsed.hash.slice(0, hIdx);
          var hashQuery = sanitizeSearchString(parsed.hash.slice(hIdx));
          parsed.hash = hashBase + hashQuery;
        } else if (/[=@]/.test(parsed.hash)) {
          parsed.hash = '';
        }
      }
      return parsed.toString();
    } catch (e) {
      var qIdx = rawUrl.indexOf('?');
      if (qIdx === -1) return rawUrl.split('#')[0];
      var base = rawUrl.slice(0, qIdx);
      var rest = rawUrl.slice(qIdx).split('#')[0];
      return base + sanitizeSearchString(rest);
    }
  }

  function sanitizeAcquisitionSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return snap;
    return Object.assign({}, snap, {
      landingPage: sanitizeTrackingUrl(snap.landingPage || ''),
      referrer: sanitizeTrackingUrl(snap.referrer || '')
    });
  }

  function storageKey(prefix) {
    var scope = (state.propertyId && state.propertyId !== 'default' ? state.propertyId : state.clientId) || 'global';
    return prefix + '_' + String(scope).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  }

  function syncGtmConsentMode() {
    try {
      var ics = window.google_tag_data && window.google_tag_data.ics && window.google_tag_data.ics.entries;
      if (ics) {
        if (ics.analytics_storage && ics.analytics_storage.implicit !== undefined) {
          state.consent.analytics = ics.analytics_storage.default === false || ics.analytics_storage.update === false ? 'denied' : 'granted';
          state.consent.mechanism = 'gtm_consent_mode';
        }
        if (ics.ad_storage && ics.ad_storage.implicit !== undefined) {
          state.consent.advertising = ics.ad_storage.default === false || ics.ad_storage.update === false ? 'denied' : 'granted';
          state.consent.mechanism = 'gtm_consent_mode';
        }
      }
    } catch (e) {}
  }

  function canUseStorage() {
    syncGtmConsentMode();
    return state.consent.analytics !== 'denied';
  }

  function safeGetItem(key) {
    if (!canUseStorage()) return null;
    try {
      var val = window.localStorage.getItem(key);
      if (val) return val;
    } catch (e) {}
    try {
      var match = document.cookie.match(new RegExp('(^| )' + key + '=([^;]+)'));
      if (match) return decodeURIComponent(match[2]);
    } catch (e) {}
    return null;
  }

  function safeSetItem(key, value, maxAgeSeconds) {
    if (!canUseStorage()) return;
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {}
    try {
      var secureFlag = window.location && window.location.protocol === 'https:' ? ';Secure' : '';
      document.cookie = key + '=' + encodeURIComponent(value) + ';max-age=' + (maxAgeSeconds || 31536000) + ';path=/;SameSite=Lax' + secureFlag;
    } catch (e) {}
  }

  function safeRemoveItem(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
    try { document.cookie = key + '=;max-age=0;path=/'; } catch (e) {}
  }

  var ephemeralVisitorId = null;
  function getVisitorId() {
    if (!canUseStorage()) {
      if (!ephemeralVisitorId) ephemeralVisitorId = 'anon_ephem_' + generateUuid();
      return ephemeralVisitorId;
    }
    var key = storageKey('_byl_vid');
    var vid = safeGetItem(key) || safeGetItem('_byl_vid');
    if (!vid) {
      vid = 'byl_' + generateUuid();
      safeSetItem(key, vid, 31536000);
    }
    return vid;
  }

  function extractUrlParams() {
    var utms = {};
    var clickIds = {};
    try {
      var search = window.location.search || '';
      var sp = new URLSearchParams(search);
      var utmFields = [
        ['utmSource', 'utm_source'],
        ['utmMedium', 'utm_medium'],
        ['utmCampaign', 'utm_campaign'],
        ['utmTerm', 'utm_term'],
        ['utmContent', 'utm_content'],
        ['utmId', 'utm_id'],
        ['utmSourcePlatform', 'utm_source_platform'],
        ['utmCreativeFormat', 'utm_creative_format'],
        ['utmMarketingTactic', 'utm_marketing_tactic']
      ];
      for (var i = 0; i < utmFields.length; i++) {
        var v = sp.get(utmFields[i][1]);
        if (v) utms[utmFields[i][0]] = v.slice(0, 256);
      }

      if (state.consent.advertising !== 'denied') {
        var clickFields = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid', 'ttclid', 'sccid', 'ScCid', 'epik', 'rdt_cid', 'li_fat_id'];
        for (var j = 0; j < clickFields.length; j++) {
          var cid = sp.get(clickFields[j]);
          if (cid) {
            var normKey = clickFields[j] === 'ScCid' ? 'sccid' : clickFields[j];
            clickIds[normKey] = cid.slice(0, 256);
          }
        }
      }
    } catch (e) {}
    return { utms: utms, clickIds: clickIds };
  }

  function hasNonDirectSignal(snapshot) {
    if (!snapshot) return false;
    var u = snapshot.utms || {};
    var c = snapshot.clickIds || {};
    for (var k in u) { if (Object.prototype.hasOwnProperty.call(u, k) && u[k]) return true; }
    for (var ck in c) { if (Object.prototype.hasOwnProperty.call(c, ck) && c[ck]) return true; }
    if (snapshot.referrer) {
      try {
        var refHost = new URL(snapshot.referrer).hostname.replace(/^www\./, '');
        var curHost = window.location.hostname.replace(/^www\./, '');
        if (refHost && refHost !== curHost) return true;
      } catch (e) {}
    }
    return false;
  }

  var ephemeralSession = null;
  function getOrRotateSession(currentParams) {
    var now = Date.now();
    var currentSnap = {
      utms: currentParams.utms,
      clickIds: currentParams.clickIds,
      landingPage: sanitizeTrackingUrl(window.location.href),
      referrer: sanitizeTrackingUrl(document.referrer || ''),
      capturedAt: new Date(now).toISOString()
    };

    if (!canUseStorage()) {
      if (!ephemeralSession || (now - ephemeralSession.lastActiveAt > SESSION_TIMEOUT_MS)) {
        ephemeralSession = {
          sessionId: 'sess_' + generateUuid(),
          startedAt: new Date(now).toISOString(),
          lastActiveAt: now,
          sessionAcquisition: currentSnap
        };
      } else {
        ephemeralSession.lastActiveAt = now;
      }
      return {
        sessionId: ephemeralSession.sessionId,
        isNewSession: false,
        firstTouchAcquisition: currentSnap,
        sessionAcquisition: ephemeralSession.sessionAcquisition,
        latestNonDirectAcquisition: hasNonDirectSignal(currentSnap) ? currentSnap : ephemeralSession.sessionAcquisition
      };
    }

    var ftKey = storageKey('_byl_ft');
    var lndKey = storageKey('_byl_lnd');
    var sessKey = storageKey('_byl_sess');

    var firstTouch = null;
    var latestNonDirect = null;
    var sessionObj = null;

    try {
      var rawFt = safeGetItem(ftKey);
      if (rawFt) firstTouch = sanitizeAcquisitionSnapshot(JSON.parse(rawFt));
    } catch (e) {}

    try {
      var rawLnd = safeGetItem(lndKey);
      if (rawLnd) latestNonDirect = sanitizeAcquisitionSnapshot(JSON.parse(rawLnd));
    } catch (e) {}

    try {
      var rawSess = safeGetItem(sessKey);
      if (rawSess) {
        sessionObj = JSON.parse(rawSess);
        if (sessionObj && sessionObj.sessionAcquisition) {
          sessionObj.sessionAcquisition = sanitizeAcquisitionSnapshot(sessionObj.sessionAcquisition);
        }
      }
    } catch (e) {}

    if (!firstTouch) {
      firstTouch = currentSnap;
      safeSetItem(ftKey, JSON.stringify(firstTouch), 31536000);
    }

    if (hasNonDirectSignal(currentSnap)) {
      latestNonDirect = currentSnap;
      safeSetItem(lndKey, JSON.stringify(latestNonDirect), 31536000);
    }

    var isNewSession = false;
    if (!sessionObj || !sessionObj.sessionId || (now - (sessionObj.lastActiveAt || 0) > SESSION_TIMEOUT_MS)) {
      isNewSession = true;
      sessionObj = {
        sessionId: 'sess_' + generateUuid(),
        startedAt: new Date(now).toISOString(),
        lastActiveAt: now,
        sessionAcquisition: hasNonDirectSignal(currentSnap) ? currentSnap : (latestNonDirect || currentSnap)
      };
    } else {
      sessionObj.lastActiveAt = now;
      if (hasNonDirectSignal(currentSnap)) {
        sessionObj.sessionAcquisition = currentSnap;
      }
    }

    safeSetItem(sessKey, JSON.stringify(sessionObj), 1800);

    return {
      sessionId: sessionObj.sessionId,
      isNewSession: isNewSession,
      firstTouchAcquisition: firstTouch,
      sessionAcquisition: sessionObj.sessionAcquisition,
      latestNonDirectAcquisition: latestNonDirect || firstTouch
    };
  }

  function dispatchPayload(payload, attempt) {
    var retryAttempt = attempt || 0;
    var bodyStr = JSON.stringify(payload);

    if (retryAttempt === 0 && navigator.sendBeacon) {
      try {
        var blob = new Blob([bodyStr], { type: 'application/json' });
        var queued = navigator.sendBeacon(state.endpoint, blob);
        if (queued) return;
      } catch (e) {}
    }

    if (typeof window.fetch === 'function') {
      window.fetch(state.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: true,
        mode: 'cors',
        credentials: 'omit'
      }).catch(function() {
        if (retryAttempt < 2) {
          setTimeout(function() {
            dispatchPayload(payload, retryAttempt + 1);
          }, Math.pow(2, retryAttempt) * 1000);
        }
      });
    }
  }

  function sendEvent(eventType, customProperties) {
    if (!state.clientId) {
      logDebug('Skipped event before init:', eventType);
      return;
    }

    // Legacy GTM template compatibility: byl('track', 'forms') enables form tracking instead of firing a bogus event
    if (eventType === 'forms') {
      state.trackForms = true;
      setupFormTracking();
      return;
    }

    syncGtmConsentMode();
    if (state.consent.analytics === 'denied' && eventType !== 'consent_update' && eventType !== 'test_ping') {
      logDebug('Suppressed event because analytics consent is denied:', eventType);
      return;
    }
    if (state.requireExplicitConsent && state.consent.analytics !== 'granted' && eventType !== 'consent_update' && eventType !== 'test_ping') {
      logDebug('Suppressed event awaiting explicit analytics consent:', eventType);
      return;
    }

    var urlParams = extractUrlParams();
    var sessCtx = getOrRotateSession(urlParams);
    var acq = sessCtx.sessionAcquisition || {};
    var mergedUtms = Object.assign({}, acq.utms || {}, urlParams.utms || {});
    var mergedClickIds = state.consent.advertising !== 'denied'
      ? Object.assign({}, acq.clickIds || {}, urlParams.clickIds || {})
      : {};

    var payload = {
      schemaVersion: 2,
      eventId: 'evt_' + generateUuid(),
      sdkVersion: SDK_VERSION,
      clientId: state.installationId || state.clientId,
      installationId: state.installationId || state.clientId,
      propertyId: state.propertyId,
      environment: state.environment,
      testMode: state.testMode || undefined,
      writeKey: state.writeKey || undefined,
      event: eventType,
      eventType: eventType,
      timestamp: new Date().toISOString(),
      visitorId: getVisitorId(),
      sessionId: sessCtx.sessionId,
      url: sanitizeTrackingUrl(window.location.href),
      path: window.location.pathname || '/',
      title: document.title || '',
      referrer: sanitizeTrackingUrl(document.referrer || ''),
      utms: mergedUtms,
      clickIds: mergedClickIds,
      firstTouchAcquisition: sessCtx.firstTouchAcquisition,
      sessionAcquisition: sessCtx.sessionAcquisition,
      latestNonDirectAcquisition: sessCtx.latestNonDirectAcquisition,
      consent: state.consent,
      duplicateInitCount: state.duplicateInitCount,
      properties: customProperties || {}
    };

    logDebug('Dispatching event:', eventType, payload);
    dispatchPayload(payload, 0);
  }

  function getSafeFormMeta(form) {
    var fieldCount = 0;
    var hasEmailField = false;
    var hasPhoneField = false;
    if (form && form.elements) {
      for (var i = 0; i < form.elements.length; i++) {
        var el = form.elements[i];
        if (!el || !el.name || el.type === 'submit' || el.type === 'button' || el.type === 'hidden') continue;
        fieldCount++;
        var lowerName = String(el.name).toLowerCase();
        var lowerType = String(el.type || '').toLowerCase();
        if (lowerType === 'email' || lowerName.indexOf('email') !== -1) hasEmailField = true;
        if (lowerType === 'tel' || lowerName.indexOf('phone') !== -1 || lowerName.indexOf('tel') !== -1) hasPhoneField = true;
      }
    }
    var actionPath = '/';
    try {
      actionPath = form.action ? new URL(form.action, window.location.origin).pathname : window.location.pathname;
    } catch (err) {}
    return {
      formId: (form.id || '').slice(0, 64) || null,
      formName: (form.getAttribute('name') || '').slice(0, 64) || null,
      formActionPath: actionPath.slice(0, 128),
      fieldCount: fieldCount,
      hasEmailField: hasEmailField,
      hasPhoneField: hasPhoneField
    };
  }

  function isFormAllowlisted(form) {
    if (!state.allowlistedFormIds || !state.allowlistedFormIds.length) return true;
    var fid = (form.id || form.getAttribute('name') || '').trim();
    return fid && state.allowlistedFormIds.indexOf(fid) !== -1;
  }

  function setupFormTracking() {
    if (!state.trackForms || state.formListenerAttached) return;
    state.formListenerAttached = true;
    var startedForms = {};

    document.addEventListener('focusin', function(e) {
      try {
        var form = e.target && e.target.form ? e.target.form : null;
        if (!form || !isFormAllowlisted(form)) return;
        var key = form.id || form.getAttribute('name') || form.action || 'default_form';
        if (startedForms[key]) return;
        startedForms[key] = true;
        sendEvent('form_start', getSafeFormMeta(form));
      } catch (err) {}
    }, true);

    document.addEventListener('submit', function(e) {
      try {
        var form = e.target;
        if (!form || !form.elements || !isFormAllowlisted(form)) return;
        // Strict Zero-PII Policy: NEVER read el.value or hash user inputs; capture structural metadata only.
        sendEvent('form_submit', getSafeFormMeta(form));
      } catch (err) {}
    }, true);
  }

  function setupScrollTracking() {
    if (!state.trackScroll || state.scrollListenerAttached) return;
    state.scrollListenerAttached = true;
    var firedMilestones = {};
    var milestones = [25, 50, 75, 100];
    window.addEventListener('scroll', function() {
      try {
        var docEl = document.documentElement;
        var scrollTop = window.pageYOffset || docEl.scrollTop || 0;
        var scrollHeight = Math.max(docEl.scrollHeight || 1, 1);
        var clientHeight = docEl.clientHeight || window.innerHeight || 0;
        var maxScroll = Math.max(scrollHeight - clientHeight, 1);
        var pct = Math.min(100, Math.round((scrollTop / maxScroll) * 100));
        for (var i = 0; i < milestones.length; i++) {
          var m = milestones[i];
          if (pct >= m && !firedMilestones[m]) {
            firedMilestones[m] = true;
            sendEvent('scroll_depth', { percent: m });
          }
        }
      } catch (e) {}
    }, { passive: true });
  }

  function setupSpaTracking() {
    if (!state.trackSpa || state.spaListenersAttached) return;
    state.spaListenersAttached = true;

    var lastTrackedPath = (window.location.pathname || '/') + sanitizeSearchString(window.location.search);
    function checkRouteChange() {
      var currentPath = (window.location.pathname || '/') + sanitizeSearchString(window.location.search);
      if (currentPath !== lastTrackedPath) {
        var previousPath = lastTrackedPath;
        lastTrackedPath = currentPath;
        sendEvent('page_view', {
          spaNavigation: true,
          previousPath: previousPath
        });
      }
    }

    try {
      var origPushState = window.history.pushState;
      if (typeof origPushState === 'function') {
        window.history.pushState = function() {
          var ret = origPushState.apply(this, arguments);
          checkRouteChange();
          return ret;
        };
      }
      // Note: Do NOT hook replaceState to avoid duplicate page_view on URL/UTM cleanup calls.
      window.addEventListener('popstate', checkRouteChange);
    } catch (e) {}
  }

  function initSdk(clientIdOrConfig, maybeOptions) {
    var opts = {};
    if (typeof clientIdOrConfig === 'string') {
      opts = Object.assign({}, maybeOptions || {}, { clientId: clientIdOrConfig });
    } else if (clientIdOrConfig && typeof clientIdOrConfig === 'object') {
      opts = Object.assign({}, clientIdOrConfig);
    }

    if (!opts.installationId && !opts.clientId && !opts.propertyId) {
      logDebug('init called without installationId, clientId, or propertyId');
      return;
    }

    if (state.initialized) {
      state.duplicateInitCount += 1;
      logDebug('Duplicate init call ignored; count =', state.duplicateInitCount);
      return;
    }

    state.initialized = true;
    state.installationId = opts.installationId || opts.clientId || opts.propertyId;
    state.clientId = opts.clientId || state.installationId;
    state.propertyId = opts.propertyId || state.installationId || 'default';
    if (opts.environment) state.environment = opts.environment;
    if (typeof opts.testMode === 'boolean') state.testMode = opts.testMode;
    if (opts.writeKey) state.writeKey = opts.writeKey;
    if (opts.endpoint) state.endpoint = opts.endpoint;
    if (typeof opts.trackPageview === 'boolean') state.trackPageview = opts.trackPageview;
    if (typeof opts.trackForms === 'boolean') state.trackForms = opts.trackForms;
    if (typeof opts.trackSpa === 'boolean') state.trackSpa = opts.trackSpa;
    if (typeof opts.trackScroll === 'boolean') state.trackScroll = opts.trackScroll;
    if (typeof opts.requireExplicitConsent === 'boolean') state.requireExplicitConsent = opts.requireExplicitConsent;
    if (Array.isArray(opts.allowlistedFormIds)) state.allowlistedFormIds = opts.allowlistedFormIds;
    if (typeof opts.debug === 'boolean') state.debug = opts.debug;
    if (opts.consent && typeof opts.consent === 'object') {
      state.consent = Object.assign({}, state.consent, opts.consent);
    }

    if (state.trackPageview) {
      sendEvent('page_view', { initialLoad: true });
    }
    if (state.trackForms) {
      setupFormTracking();
    }
    if (state.trackSpa) {
      setupSpaTracking();
    }
    if (state.trackScroll) {
      setupScrollTracking();
    }
  }

  function identifyContact() {
    // Zero-PII Policy: BYL SDK does not transmit or persist personal identifiers or hashes.
    logDebug('identify() is a no-op under BYL Zero-PII storage policy.');
  }

  function updateConsent(consentUpdate) {
    if (!consentUpdate || typeof consentUpdate !== 'object') return;
    if (consentUpdate.analytics) state.consent.analytics = consentUpdate.analytics;
    if (consentUpdate.advertising) state.consent.advertising = consentUpdate.advertising;
    if (consentUpdate.functional) state.consent.functional = consentUpdate.functional;
    state.consent.mechanism = consentUpdate.mechanism || 'sdk_explicit';
    state.consent.updatedAt = new Date().toISOString();

    if (state.consent.analytics === 'denied') {
      resetVisitorSession();
    }
  }

  function resetVisitorSession() {
    state.contactId = null;
    state.identityHashes = {};
    ephemeralVisitorId = null;
    ephemeralSession = null;
    safeRemoveItem(storageKey('_byl_vid'));
    safeRemoveItem(storageKey('_byl_sess'));
    safeRemoveItem(storageKey('_byl_ft'));
    safeRemoveItem(storageKey('_byl_lnd'));
  }

  function handleCommand(cmd, arg1, arg2) {
    if (cmd === 'init') {
      initSdk(arg1, arg2);
    } else if (cmd === 'track') {
      sendEvent(arg1, arg2);
    } else if (cmd === 'page') {
      sendEvent('page_view', arg1 || {});
    } else if (cmd === 'identify') {
      identifyContact(arg1);
    } else if (cmd === 'consent') {
      updateConsent(arg1);
    } else if (cmd === 'reset') {
      resetVisitorSession();
    } else if (cmd === 'debug') {
      state.debug = Boolean(arg1);
    }
  }

  var existingQueue = (window.byl && window.byl.q) ? window.byl.q.slice() : [];

  var bylApi = function(cmd, arg1, arg2) {
    handleCommand(cmd, arg1, arg2);
  };

  bylApi.version = SDK_VERSION;
  bylApi._initializedV2 = true;
  bylApi.init = function(clientIdOrConfig, opts) { initSdk(clientIdOrConfig, opts); };
  bylApi.track = function(eventType, props) { sendEvent(eventType, props); };
  bylApi.page = function(props) { sendEvent('page_view', props); };
  bylApi.identify = function(identityPayload) { identifyContact(identityPayload); };
  bylApi.consent = function(consentPayload) { updateConsent(consentPayload); };
  bylApi.reset = function() { resetVisitorSession(); };
  bylApi.debug = function(enabled) { state.debug = Boolean(enabled); };
  bylApi.getState = function() {
    return {
      version: SDK_VERSION,
      initialized: state.initialized,
      clientId: state.clientId,
      propertyId: state.propertyId,
      visitorId: getVisitorId(),
      consent: state.consent,
      duplicateInitCount: state.duplicateInitCount
    };
  };

  window.byl = bylApi;

  for (var i = 0; i < existingQueue.length; i++) {
    var item = existingQueue[i];
    if (item && item.length > 0) {
      handleCommand(item[0], item[1], item[2]);
    }
  }
})(window, document);