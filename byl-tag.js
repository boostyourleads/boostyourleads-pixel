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
    cookieDomain: 'auto',
    debug: false,
    consent: {
      analytics: 'granted',
      advertising: 'granted',
      functional: 'granted',
      mechanism: 'default_policy'
    },
    formListenerAttached: false,
    spaListenersAttached: false,
    scrollListenerAttached: false,
    linkClickListenerAttached: false,
    initialPageviewSent: false
  };

  var pendingPreInitEvents = [];
  var resolvedCookieDomainCache = undefined;

  function resolveCookieDomain() {
    if (resolvedCookieDomainCache !== undefined) return resolvedCookieDomainCache;
    try {
      if (state.cookieDomain && state.cookieDomain !== 'auto') {
        resolvedCookieDomainCache = String(state.cookieDomain).replace(/^\.+/, '').toLowerCase();
        return resolvedCookieDomainCache;
      }
      var host = (window.location && window.location.hostname ? String(window.location.hostname).toLowerCase() : '');
      if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.indexOf(':') !== -1) {
        resolvedCookieDomainCache = '';
        return '';
      }
      var parts = host.split('.');
      if (parts.length < 2) {
        resolvedCookieDomainCache = '';
        return '';
      }
      // GA4-style cookie_domain='auto': probe from shallowest registrable parent domain downward.
      // Browser Public Suffix List automatically rejects bare TLDs/eTLDs (.com, .ca, .co.uk)
      // and accepts the exact registrable apex domain (.insurely.ca, .brand.co.uk) for subdomain sharing.
      var probeKey = '_byl_cd_' + Math.floor(Math.random() * 100000);
      for (var i = parts.length - 2; i >= 0; i--) {
        var candidate = parts.slice(i).join('.');
        try {
          document.cookie = probeKey + '=1;domain=.' + candidate + ';path=/;max-age=5;SameSite=Lax';
          if (document.cookie && document.cookie.indexOf(probeKey + '=1') !== -1) {
            document.cookie = probeKey + '=;domain=.' + candidate + ';path=/;max-age=0';
            resolvedCookieDomainCache = candidate;
            return candidate;
          }
        } catch (probeErr) {}
      }
    } catch (e) {}
    resolvedCookieDomainCache = '';
    return '';
  }

  function isSameRootDomain(hostA, hostB) {
    var a = String(hostA || '').toLowerCase().replace(/^www\./, '');
    var b = String(hostB || '').toLowerCase().replace(/^www\./, '');
    if (!a || !b) return false;
    if (a === b) return true;
    var rootDom = resolveCookieDomain();
    if (rootDom) {
      var aMatches = a === rootDom || a.slice(-(rootDom.length + 1)) === '.' + rootDom;
      var bMatches = b === rootDom || b.slice(-(rootDom.length + 1)) === '.' + rootDom;
      if (aMatches && bMatches) return true;
    }
    return false;
  }

  function logDebug() {
    if (state.debug && window.console && window.console.log) {
      var args = Array.prototype.slice.call(arguments);
      args.unshift('[BYL SDK v' + SDK_VERSION + ']');
      window.console.log.apply(window.console, args);
    }
  }

  function generateUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      var buf = new Uint8Array(16);
      window.crypto.getRandomValues(buf);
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

  function storageKey(prefix) {
    var scope = (state.propertyId && state.propertyId !== 'default' ? state.propertyId : state.clientId) || 'global';
    return prefix + '_' + String(scope).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  }

  function detectConsentModeV2() {
    try {
      if (window.google_tag_data && window.google_tag_data.ics) return true;
      if (state.consent && state.consent.mechanism === 'gtm_consent_mode') return true;
      var dl = window.dataLayer;
      if (Array.isArray(dl)) {
        for (var i = 0; i < dl.length; i++) {
          var item = dl[i];
          if (item && item[0] === 'consent') return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function resolveIcsEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    if (typeof entry.update === 'boolean') return entry.update ? 'granted' : 'denied';
    if (typeof entry.default === 'boolean') return entry.default ? 'granted' : 'denied';
    if (typeof entry.implicit === 'boolean') return entry.implicit ? 'granted' : 'denied';
    return null;
  }

  function syncGtmConsentMode() {
    try {
      var ics = window.google_tag_data && window.google_tag_data.ics && window.google_tag_data.ics.entries;
      if (ics) {
        var icsAnalytics = resolveIcsEntry(ics.analytics_storage);
        if (icsAnalytics) {
          state.consent.analytics = icsAnalytics;
          state.consent.mechanism = 'gtm_consent_mode';
        }
        var icsAdvertising = resolveIcsEntry(ics.ad_storage) || resolveIcsEntry(ics.ad_user_data);
        if (icsAdvertising) {
          state.consent.advertising = icsAdvertising;
          state.consent.mechanism = 'gtm_consent_mode';
        }
      }
      var dl = window.dataLayer;
      if (Array.isArray(dl)) {
        for (var i = 0; i < dl.length; i++) {
          var item = dl[i];
          if (!item) continue;
          var cmd = item[0];
          var action = item[1];
          var params = item[2];
          if (cmd === 'consent' && (action === 'default' || action === 'update') && params && typeof params === 'object') {
            if (params.analytics_storage === 'denied' || params.analytics_storage === 'granted') {
              state.consent.analytics = params.analytics_storage;
              state.consent.mechanism = 'gtm_consent_mode';
            }
            if (params.ad_storage === 'denied' || params.ad_storage === 'granted') {
              state.consent.advertising = params.ad_storage;
              state.consent.mechanism = 'gtm_consent_mode';
            } else if (params.ad_user_data === 'denied' || params.ad_user_data === 'granted') {
              state.consent.advertising = params.ad_user_data;
              state.consent.mechanism = 'gtm_consent_mode';
            }
          }
        }
      }
    } catch (e) {}
  }

  function canUseStorage() {
    syncGtmConsentMode();
    if (state.requireExplicitConsent) {
      return state.consent.analytics === 'granted';
    }
    return state.consent.analytics !== 'denied';
  }

  function readCookieRaw(key) {
    try {
      var raw = document.cookie || '';
      if (!raw) return null;
      var parts = raw.split(';');
      var prefix = key + '=';
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i].trim();
        if (part.indexOf(prefix) === 0) {
          return decodeURIComponent(part.slice(prefix.length));
        }
      }
    } catch (e) {}
    return null;
  }

  function writeCookieRaw(key, value, maxAgeSeconds) {
    try {
      var encoded = encodeURIComponent(value);
      // Respect browser ~4KB per-cookie limit so oversized values never get silently dropped
      if (key.length + encoded.length > 3800) return false;
      var secureFlag = window.location && window.location.protocol === 'https:' ? ';Secure' : '';
      var rootDom = resolveCookieDomain();
      var domAttr = rootDom ? ';domain=.' + rootDom : '';
      document.cookie = key + '=' + encoded + ';max-age=' + (maxAgeSeconds || 31536000) + ';path=/' + domAttr + ';SameSite=Lax' + secureFlag;
      return true;
    } catch (e) {
      return false;
    }
  }

  function safeGetItem(key) {
    if (!canUseStorage()) return null;
    // Prefer shared root-domain cookie first so subdomains (www. -> quote. -> checkout.) stay in sync
    var cookieVal = readCookieRaw(key);
    if (cookieVal) return cookieVal;
    try {
      var val = window.localStorage.getItem(key);
      if (val) return val;
    } catch (e) {}
    return null;
  }

  function safeSetItem(key, value, maxAgeSeconds) {
    if (!canUseStorage()) return;
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {}
    writeCookieRaw(key, value, maxAgeSeconds);
  }

  function safeRemoveItem(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
    try { document.cookie = key + '=;max-age=0;path=/'; } catch (e) {}
    try {
      var rootDom = resolveCookieDomain();
      if (rootDom) {
        document.cookie = key + '=;max-age=0;path=/;domain=.' + rootDom;
      }
    } catch (e) {}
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

  var PII_QUERY_KEY_RE = /(mail|phone|tel|mobile|name|fname|lname|addr|street|zip|postal|city|ssn|sin|dob|birth|token|pass|secret)/i;
  var PII_PHONE_VAL_RE = /^(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}|\d{3}[\s.-]\d{3}[\s.-]\d{4}|\+\d{10,15})$/;
  var SAFE_ID_KEYS = { utm_id: 1, campaign_id: 1, adgroup_id: 1, ad_group_id: 1, ad_id: 1, creative_id: 1, page_id: 1 };

  function isPiiParamValue(key, rawVal) {
    if (!rawVal) return false;
    var str = String(rawVal).trim();
    if (!str) return false;
    var dec = str;
    try { dec = decodeURIComponent(str); } catch (e) {}
    if (str.indexOf('@') !== -1 || dec.indexOf('@') !== -1 || /%40/i.test(str)) return true;
    if (PII_PHONE_VAL_RE.test(dec)) return true;
    var lk = String(key || '').toLowerCase();
    if (!SAFE_ID_KEYS[lk] && /^\+?1?\d{10}$/.test(dec.replace(/[\s()-]/g, ''))) return true;
    return false;
  }

  function sanitizeTrackingUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    try {
      var base = (window.location && window.location.origin) ? window.location.origin : 'https://localhost';
      var isRelative = rawUrl.charAt(0) === '/';
      var u = new URL(rawUrl, base);
      var keys = [];
      u.searchParams.forEach(function(_val, k) { keys.push(k); });
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var vals = u.searchParams.getAll(k);
        var hasPiiVal = false;
        for (var j = 0; j < vals.length; j++) {
          if (isPiiParamValue(k, vals[j])) { hasPiiVal = true; break; }
        }
        if (PII_QUERY_KEY_RE.test(k) || hasPiiVal) {
          u.searchParams.delete(k);
        }
      }
      if (u.hash && (u.hash.indexOf('@') !== -1 || /%40/i.test(u.hash) || PII_QUERY_KEY_RE.test(u.hash))) {
        u.hash = '';
      }
      if (isRelative) {
        return (u.pathname + u.search + u.hash).slice(0, 1024);
      }
      return u.toString().slice(0, 1024);
    } catch (e) {
      return String(rawUrl).split('?')[0].split('#')[0].slice(0, 1024);
    }
  }

  function sanitizeSnapshotObject(snap) {
    if (!snap || typeof snap !== 'object') return snap;
    if (snap.landingPage) snap.landingPage = sanitizeTrackingUrl(snap.landingPage);
    if (snap.referrer) snap.referrer = sanitizeTrackingUrl(snap.referrer);
    return snap;
  }

  function extractUrlParams() {
    var utms = {};
    var clickIds = {};
    try {
      var search = window.location.search || '';
      var sp = new URLSearchParams(search);
      var lowerMap = {};
      sp.forEach(function(val, key) {
        if (val && key) {
          var lk = String(key).toLowerCase();
          if (!lowerMap[lk]) lowerMap[lk] = String(val).trim();
        }
      });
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
        var v = lowerMap[utmFields[i][1]];
        if (v && !isPiiParamValue(utmFields[i][1], v)) utms[utmFields[i][0]] = v.slice(0, 256);
      }

      if (state.consent.advertising !== 'denied') {
        var clickAliases = [
          ['gclid', 'gclid'],
          ['gbraid', 'gbraid'],
          ['wbraid', 'wbraid'],
          ['dclid', 'dclid'],
          ['srsltid', 'srsltid'],
          ['msclkid', 'msclkid'],
          ['msclkid', 'mclick'],
          ['fbclid', 'fbclid'],
          ['fbc', 'fbc'],
          ['fbp', 'fbp'],
          ['ttclid', 'ttclid'],
          ['sccid', 'sccid'],
          ['sccid', 'sc_click_id'],
          ['epik', 'epik'],
          ['rdt_cid', 'rdt_cid'],
          ['rdt_cid', 'rdt_uid'],
          ['li_fat_id', 'li_fat_id'],
          ['twclid', 'twclid'],
          ['sp_cid', 'sp_cid'],
          ['tblci', 'tblci'],
          ['irclickid', 'irclickid']
        ];
        for (var j = 0; j < clickAliases.length; j++) {
          var targetField = clickAliases[j][0];
          var paramKey = clickAliases[j][1];
          var cid = lowerMap[paramKey];
          if (cid && !clickIds[targetField]) {
            clickIds[targetField] = cid.slice(0, 256);
          }
        }
        if (!clickIds.fbc || !clickIds.fbp) {
          try {
            var cookieStr = document.cookie || '';
            if (!clickIds.fbc) {
              var fbcMatch = cookieStr.match(/(?:^|;s*)_fbc=([^;]+)/);
              if (fbcMatch && fbcMatch[1]) {
                var decodedFbc = decodeURIComponent(fbcMatch[1]).trim();
                if (/^fb.d+./.test(decodedFbc)) {
                  clickIds.fbc = decodedFbc.slice(0, 256);
                }
              }
            }
            if (!clickIds.fbp) {
              var fbpMatch = cookieStr.match(/(?:^|;s*)_fbp=([^;]+)/);
              if (fbpMatch && fbpMatch[1]) {
                var decodedFbp = decodeURIComponent(fbpMatch[1]).trim();
                if (/^fb.d+./.test(decodedFbp)) {
                  clickIds.fbp = decodedFbp.slice(0, 256);
                }
              }
            }
          } catch (cookieErr) {}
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
    for (var ck in c) { if (ck !== 'fbp' && Object.prototype.hasOwnProperty.call(c, ck) && c[ck]) return true; }
    if (snapshot.referrer) {
      try {
        var refHost = new URL(snapshot.referrer).hostname;
        var curHost = window.location.hostname;
        if (refHost && !isSameRootDomain(refHost, curHost)) return true;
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
    var tpKey = storageKey('_byl_tp');

    var firstTouch = null;
    var latestNonDirect = null;
    var sessionObj = null;
    var touchpointHistory = [];

    try {
      var rawFt = safeGetItem(ftKey);
      if (rawFt) firstTouch = sanitizeSnapshotObject(JSON.parse(rawFt));
    } catch (e) {}

    try {
      var rawLnd = safeGetItem(lndKey);
      if (rawLnd) latestNonDirect = sanitizeSnapshotObject(JSON.parse(rawLnd));
    } catch (e) {}

    try {
      var rawSess = safeGetItem(sessKey);
      if (rawSess) {
        sessionObj = JSON.parse(rawSess);
        if (sessionObj && sessionObj.sessionAcquisition) {
          sessionObj.sessionAcquisition = sanitizeSnapshotObject(sessionObj.sessionAcquisition);
        }
      }
    } catch (e) {}

    try {
      var rawTpLs = null;
      try { rawTpLs = window.localStorage.getItem(tpKey); } catch (lsErr) {}
      var rawTpCk = readCookieRaw(tpKey);
      var parsedLs = rawTpLs ? JSON.parse(rawTpLs) : [];
      var parsedCk = rawTpCk ? JSON.parse(rawTpCk) : [];
      // Merge localStorage (up to 25) and cross-subdomain cookie mirror, keeping chronological order
      var baseArr = Array.isArray(parsedLs) && parsedLs.length >= (Array.isArray(parsedCk) ? parsedCk.length : 0)
        ? parsedLs
        : (Array.isArray(parsedCk) ? parsedCk : []);
      touchpointHistory = baseArr.slice(-25);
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

    // Maintain chronological multi-touch history (up to 25 distinct visits/sources)
    try {
      var hasSignal = hasNonDirectSignal(currentSnap);
      var shouldRecordTouch = hasSignal || isNewSession || touchpointHistory.length === 0;
      if (shouldRecordTouch) {
        var touchSig = JSON.stringify({
          s: (currentSnap.utms && currentSnap.utms.utmSource) || '',
          m: (currentSnap.utms && currentSnap.utms.utmMedium) || '',
          c: (currentSnap.utms && currentSnap.utms.utmCampaign) || '',
          g: (currentSnap.clickIds && (currentSnap.clickIds.gclid || currentSnap.clickIds.gbraid || currentSnap.clickIds.wbraid || currentSnap.clickIds.dclid || currentSnap.clickIds.srsltid || currentSnap.clickIds.fbclid || currentSnap.clickIds.msclkid || currentSnap.clickIds.ttclid || currentSnap.clickIds.rdt_cid || currentSnap.clickIds.li_fat_id || currentSnap.clickIds.epik || currentSnap.clickIds.sccid || currentSnap.clickIds.twclid || currentSnap.clickIds.sp_cid || currentSnap.clickIds.tblci || currentSnap.clickIds.irclickid)) || '',
          r: currentSnap.referrer || ''
        });
        var lastTp = touchpointHistory.length > 0 ? touchpointHistory[touchpointHistory.length - 1] : null;
        if (lastTp && lastTp.sessionId === sessionObj.sessionId && lastTp._sig === touchSig) {
          lastTp.visitCount = (lastTp.visitCount || 1) + 1;
          lastTp.lastSeenAt = currentSnap.capturedAt;
          if (state.consent.advertising !== 'denied' && currentSnap.clickIds) {
            lastTp.clickIds = Object.assign({}, lastTp.clickIds || {}, currentSnap.clickIds);
          }
        } else {
          touchpointHistory.push({
            _sig: touchSig,
            sessionId: sessionObj.sessionId,
            utms: currentSnap.utms || {},
            clickIds: state.consent.advertising !== 'denied' ? (currentSnap.clickIds || {}) : {},
            landingPage: currentSnap.landingPage,
            referrer: currentSnap.referrer,
            visitCount: 1,
            firstSeenAt: currentSnap.capturedAt,
            lastSeenAt: currentSnap.capturedAt
          });
          if (touchpointHistory.length > 25) {
            touchpointHistory = touchpointHistory.slice(-25);
          }
        }
        try { window.localStorage.setItem(tpKey, JSON.stringify(touchpointHistory)); } catch (lsSetErr) {}
        // Write compact cross-subdomain cookie mirror (trimming oldest touches if needed to stay under 3.8KB)
        var cookieTp = touchpointHistory.slice(-10);
        while (cookieTp.length > 0 && !writeCookieRaw(tpKey, JSON.stringify(cookieTp), 31536000)) {
          cookieTp = cookieTp.slice(1);
        }
      }
    } catch (tpErr) {}

    safeSetItem(sessKey, JSON.stringify(sessionObj), 1800);

    return {
      sessionId: sessionObj.sessionId,
      isNewSession: isNewSession,
      sessionObj: sessionObj,
      sessKey: sessKey,
      firstTouchAcquisition: firstTouch,
      sessionAcquisition: sessionObj.sessionAcquisition,
      latestNonDirectAcquisition: latestNonDirect || firstTouch,
      touchpointHistory: (function() {
        var cleanHistory = [];
        for (var hi = 0; hi < touchpointHistory.length; hi++) {
          var hItem = touchpointHistory[hi];
          if (!hItem) continue;
          cleanHistory.push({
            sessionId: hItem.sessionId,
            utms: hItem.utms || {},
            clickIds: state.consent.advertising !== 'denied' ? (hItem.clickIds || {}) : {},
            landingPage: hItem.landingPage,
            referrer: hItem.referrer,
            visitCount: hItem.visitCount || 1,
            firstSeenAt: hItem.firstSeenAt,
            lastSeenAt: hItem.lastSeenAt
          });
        }
        return cleanHistory;
      })()
    };
  }

  function dispatchPayload(payload, attempt) {
    var retryAttempt = attempt || 0;
    var bodyStr = JSON.stringify(payload);

    if (retryAttempt === 0 && navigator.sendBeacon) {
      try {
        var blob = new Blob([bodyStr], { type: 'text/plain;charset=UTF-8' });
        var queued = navigator.sendBeacon(state.endpoint, blob);
        if (queued) return;
      } catch (e) {}
    }

    if (typeof window.fetch === 'function') {
      var fetchHeaders = { 'Content-Type': 'application/json' };
      if (state.writeKey) {
        fetchHeaders['X-BYL-Write-Key'] = state.writeKey;
      }
      window.fetch(state.endpoint, {
        method: 'POST',
        headers: fetchHeaders,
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
      if (pendingPreInitEvents.length < 20) {
        pendingPreInitEvents.push({ eventType: eventType, customProperties: customProperties });
      }
      logDebug('Queued pre-init event:', eventType);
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
    var lnd = sessCtx.latestNonDirectAcquisition || {};
    var mergedUtms = Object.assign({}, acq.utms || {}, urlParams.utms || {});
    var mergedClickIds = state.consent.advertising !== 'denied'
      ? Object.assign({}, lnd.clickIds || {}, acq.clickIds || {}, urlParams.clickIds || {})
      : {};

    var consentModeV2Detected = detectConsentModeV2();
    var eventProps = Object.assign({ consentModeV2Detected: consentModeV2Detected }, customProperties || {});

    function sanitizeOpaqueClientId(raw) {
      if (raw === undefined || raw === null) return undefined;
      var s = String(raw).trim();
      if (!s || s.length > 128) return undefined;
      if (s.indexOf('@') !== -1 || /%40/i.test(s) || /\s/.test(s)) return undefined;
      if (PII_PHONE_VAL_RE.test(s) || /^\+?1?\d{10,15}$/.test(s.replace(/[\s()-]/g, ''))) return undefined;
      return s;
    }

    // Automatic GA4 dataLayer fallback for standard opaque IDs & conversion value/currency
    var dlCtx = {};
    try {
      var dl = window.dataLayer;
      if (Array.isArray(dl)) {
        for (var di = Math.max(0, dl.length - 25); di < dl.length; di++) {
          var entry = dl[di];
          if (!entry || typeof entry !== 'object') continue;
          if (entry.user_id) dlCtx.user_id = entry.user_id;
          if (entry.quote_id || entry.quoteId) dlCtx.quote_id = entry.quote_id || entry.quoteId;
          if (entry.deal_id || entry.dealId) dlCtx.deal_id = entry.deal_id || entry.dealId;
          if (entry.lead_id || entry.leadId) dlCtx.lead_id = entry.lead_id || entry.leadId;
          if (entry.order_id || entry.orderId) dlCtx.order_id = entry.order_id || entry.orderId;
          if (entry.transaction_id) dlCtx.transaction_id = entry.transaction_id;
          if (entry.ecommerce && typeof entry.ecommerce === 'object') {
            if (entry.ecommerce.transaction_id) dlCtx.transaction_id = entry.ecommerce.transaction_id;
            if (entry.ecommerce.value !== undefined) dlCtx.value = entry.ecommerce.value;
            if (entry.ecommerce.currency) dlCtx.currency = entry.ecommerce.currency;
          }
        }
      }
    } catch (dlErr) {}

    var isConvEvent =
      eventType === 'purchase' ||
      eventType === 'checkout_started' ||
      eventType === 'add_to_cart' ||
      eventType === 'lead_created' ||
      eventType === 'form_success' ||
      eventType === 'form_submit' ||
      eventType === 'meeting_booked' ||
      eventType === 'quote_created' ||
      eventType === 'quote_completed' ||
      eventType === 'policy_bound';

    var commerceObj = undefined;
    var orderIdVal = undefined;
    var quoteIdVal = undefined;
    var dealIdVal = undefined;
    var externalUserIdVal = undefined;
    var cp = (customProperties && typeof customProperties === 'object') ? customProperties : {};

    quoteIdVal = sanitizeOpaqueClientId(cp.quoteId || cp.quote_id || dlCtx.quote_id || (sessCtx.sessionObj && sessCtx.sessionObj.quoteId));
    dealIdVal = sanitizeOpaqueClientId(cp.dealId || cp.deal_id || cp.leadId || cp.lead_id || dlCtx.deal_id || dlCtx.lead_id || (sessCtx.sessionObj && sessCtx.sessionObj.dealId));
    externalUserIdVal = sanitizeOpaqueClientId(cp.externalUserId || cp.userId || cp.user_id || dlCtx.user_id || (sessCtx.sessionObj && sessCtx.sessionObj.externalUserId));

    // Persist non-PII opaque quoteId / dealId / externalUserId on the 30-min shared subdomain session
    if (sessCtx.sessionObj && sessCtx.sessKey && (quoteIdVal || dealIdVal || externalUserIdVal)) {
      var sessUpdated = false;
      if (quoteIdVal && sessCtx.sessionObj.quoteId !== quoteIdVal) { sessCtx.sessionObj.quoteId = quoteIdVal; sessUpdated = true; }
      if (dealIdVal && sessCtx.sessionObj.dealId !== dealIdVal) { sessCtx.sessionObj.dealId = dealIdVal; sessUpdated = true; }
      if (externalUserIdVal && sessCtx.sessionObj.externalUserId !== externalUserIdVal) { sessCtx.sessionObj.externalUserId = externalUserIdVal; sessUpdated = true; }
      if (sessUpdated) {
        safeSetItem(sessCtx.sessKey, JSON.stringify(sessCtx.sessionObj), 1800);
      }
    }

    var rawTx = cp.transactionId || cp.orderId || cp.transaction_id || cp.order_id || (isConvEvent ? (dlCtx.transaction_id || dlCtx.order_id) : undefined);
    orderIdVal = sanitizeOpaqueClientId(rawTx);

    var rawValSource = cp.value !== undefined ? cp.value : (isConvEvent ? dlCtx.value : undefined);
    var rawVal = rawValSource !== undefined && rawValSource !== '' ? Number(rawValSource) : NaN;
    var rawCurSource = typeof cp.currency === 'string' && cp.currency.trim() ? cp.currency : (isConvEvent && typeof dlCtx.currency === 'string' ? dlCtx.currency : '');
    var rawCur = rawCurSource ? String(rawCurSource).trim().toUpperCase().slice(0, 8) : '';

    if (isFinite(rawVal) || rawCur || orderIdVal) {
      commerceObj = {
        value: isFinite(rawVal) ? rawVal : undefined,
        currency: rawCur || undefined,
        orderId: orderIdVal || undefined
      };
    }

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
      orderId: orderIdVal,
      transactionId: orderIdVal,
      quoteId: quoteIdVal,
      dealId: dealIdVal,
      externalUserId: externalUserIdVal,
      commerce: commerceObj,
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
      touchpointHistory: sessCtx.touchpointHistory || [],
      consent: state.consent,
      consentModeV2Detected: consentModeV2Detected,
      duplicateInitCount: state.duplicateInitCount,
      properties: eventProps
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

    var lastTrackedPath = sanitizeTrackingUrl(window.location.pathname + window.location.search);
    function checkRouteChange() {
      var currentPath = sanitizeTrackingUrl(window.location.pathname + window.location.search);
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

  function setupLinkClickTracking() {
    if (state.linkClickListenerAttached) return;
    state.linkClickListenerAttached = true;
    document.addEventListener('click', function(e) {
      try {
        var el = e.target;
        while (el && el !== document && el.tagName !== 'A') {
          el = el.parentNode;
        }
        if (!el || el.tagName !== 'A') return;
        var href = String(el.getAttribute('href') || '').trim();
        if (!href) return;
        var lowerHref = href.toLowerCase();
        if (lowerHref.indexOf('tel:') === 0) {
          // Strict Zero-PII Policy: Never capture raw phone number from tel: link
          sendEvent('phone_click', { linkType: 'tel', pagePath: window.location.pathname || '/' });
        } else if (lowerHref.indexOf('mailto:') === 0) {
          // Strict Zero-PII Policy: Never capture raw email address from mailto: link
          sendEvent('email_click', { linkType: 'mailto', pagePath: window.location.pathname || '/' });
        }
      } catch (err) {}
    }, true);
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
    if (opts.cookieDomain) {
      state.cookieDomain = opts.cookieDomain;
      resolvedCookieDomainCache = undefined;
    }
    if (typeof opts.debug === 'boolean') state.debug = opts.debug;
    if (state.requireExplicitConsent) {
      state.consent.analytics = 'unknown';
      state.consent.advertising = 'unknown';
      state.consent.mechanism = 'explicit_required';
    }
    if (opts.consent && typeof opts.consent === 'object') {
      state.consent = Object.assign({}, state.consent, opts.consent);
    }
    syncGtmConsentMode();

    if (state.trackPageview) {
      if (!state.requireExplicitConsent || state.consent.analytics === 'granted') {
        state.initialPageviewSent = true;
      }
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
    setupLinkClickTracking();

    // Flush any GTM/page events that fired just before init() completed
    if (pendingPreInitEvents.length > 0) {
      var queued = pendingPreInitEvents.splice(0, pendingPreInitEvents.length);
      for (var qi = 0; qi < queued.length; qi++) {
        sendEvent(queued[qi].eventType, queued[qi].customProperties);
      }
    }
  }

  function identifyContact() {
    // Zero-PII Policy: BYL SDK does not transmit or persist personal identifiers or hashes.
    logDebug('identify() is a no-op under BYL Zero-PII storage policy.');
  }

  function updateConsent(consentUpdate) {
    if (!consentUpdate || typeof consentUpdate !== 'object') return;
    var prevAnalytics = state.consent.analytics;
    if (consentUpdate.analytics) state.consent.analytics = consentUpdate.analytics;
    if (consentUpdate.advertising) state.consent.advertising = consentUpdate.advertising;
    if (consentUpdate.functional) state.consent.functional = consentUpdate.functional;
    state.consent.mechanism = consentUpdate.mechanism || 'sdk_explicit';
    state.consent.updatedAt = new Date().toISOString();

    if (state.consent.analytics === 'denied') {
      resetVisitorSession();
    } else if (
      state.initialized &&
      state.trackPageview &&
      !state.initialPageviewSent &&
      prevAnalytics !== 'granted' &&
      state.consent.analytics === 'granted'
    ) {
      state.initialPageviewSent = true;
      sendEvent('page_view', { initialLoad: true, consentGrantedLater: true });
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
    safeRemoveItem(storageKey('_byl_tp'));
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
  bylApi.getClickIds = function() {
    syncGtmConsentMode();
    if (state.consent.advertising === 'denied') return {};
    var urlParams = extractUrlParams();
    var sessCtx = getOrRotateSession(urlParams);
    var merged = {};
    var hist = sessCtx.touchpointHistory || [];
    for (var i = 0; i < hist.length; i++) {
      if (hist[i] && hist[i].clickIds) {
        Object.assign(merged, hist[i].clickIds);
      }
    }
    if (sessCtx.firstTouchAcquisition && sessCtx.firstTouchAcquisition.clickIds) {
      Object.assign(merged, sessCtx.firstTouchAcquisition.clickIds);
    }
    if (sessCtx.latestNonDirectAcquisition && sessCtx.latestNonDirectAcquisition.clickIds) {
      Object.assign(merged, sessCtx.latestNonDirectAcquisition.clickIds);
    }
    if (sessCtx.sessionAcquisition && sessCtx.sessionAcquisition.clickIds) {
      Object.assign(merged, sessCtx.sessionAcquisition.clickIds);
    }
    if (urlParams.clickIds) {
      Object.assign(merged, urlParams.clickIds);
    }
    return merged;
  };
  bylApi.getAttribution = function() {
    var urlParams = extractUrlParams();
    var sessCtx = getOrRotateSession(urlParams);
    var hist = sessCtx.touchpointHistory || [];
    return {
      visitorId: getVisitorId(),
      sessionId: sessCtx.sessionId,
      firstTouch: sessCtx.firstTouchAcquisition || null,
      latestNonDirect: sessCtx.latestNonDirectAcquisition || null,
      currentSession: sessCtx.sessionAcquisition || null,
      touchpointHistory: hist,
      totalTouchpoints: hist.length,
      clickIds: bylApi.getClickIds()
    };
  };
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

  if (!state.initialized) {
    try {
      var scriptEl = document.currentScript || document.querySelector('script[data-installation-id]');
      if (scriptEl && typeof scriptEl.getAttribute === 'function') {
        var attrInstId = (scriptEl.getAttribute('data-installation-id') || '').trim();
        var attrWriteKey = (scriptEl.getAttribute('data-write-key') || '').trim();
        var attrEnv = (scriptEl.getAttribute('data-environment') || '').trim();
        if (attrInstId) {
          initSdk(attrInstId, {
            installationId: attrInstId,
            clientId: attrInstId,
            propertyId: attrInstId,
            writeKey: attrWriteKey || undefined,
            environment: attrEnv || 'production'
          });
        }
      }
    } catch (autoInitErr) {}
  }
})(window, document);
