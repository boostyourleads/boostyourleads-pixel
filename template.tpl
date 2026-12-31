___TERMS_OF_SERVICE___

By creating or modifying this file you agree to Google Tag Manager's Community
Template Gallery Developer Terms of Service available at
https://developers.google.com/tag-manager/gallery-tos (or such other URL as
Google may provide), as modified from time to time.


___INFO___

{
  "type": "TAG",
  "id": "cvt_temp_public_id",
  "version": 1,
  "securityGroups": [],
  "displayName": "BoostYourLeads Official Pixel",
  "categories": [
    "ANALYTICS",
    "ATTRIBUTION",
    "LEAD_GENERATION"
  ],
  "brand": {
    "id": "brand_boostyourleads",
    "displayName": "BoostYourLeads",
    "thumbnail": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAEMUlEQVR42u2YTyh0XRzHv+fec2eSPyVWskA2llMWYsGOsrOxIiVCU2QjpSxEKdmJhZKiRikpJJEiG2XJWJBJRqGY8Sdm7p/vu3jeuZln6OnN8HpyfnW73XN+3XPP5/7+HgGA+MGi4YeLAqAAKAAKgAKgACgACoACoAAoAAqAAqAAKAAKgAKgACgAP0tk2khqGoQQSWNCCNi2DZJJ8yThOE6SnqZp7lxCHwAcxwH5eQfX4iuOxYUQKZt4a+yvtABN0+A4DpqamlBTU4N4PA4AiMfjCAaDWFhYwN3dHfr7+1FSUgIhBGZnZ7G7uwspJSzLQlFREfr7+yGEwM3NDfb29tDQ0ACSGB0dxcnJibvOZwg/cum6TgCcnZ3lW3J8fMy8vDzW19e7Y6enp8zJyaFhGATA1dVVd87v97O9vd19rq6uTlrnE670AJiYmKBpmoxEIuzr6+PKygpN0yRJ9vb2EgDHx8fdjU1MTBAAW1tbSZK2bXNra4sA2NXVRdM0aZomKysr/w4Ak5OTJMnb21sCoNfrZSQSoW3bHBkZoaZpzM7O5uHhIR3HoWVZbGlpYSgUom3bjEajLCsroxCC3d3dLqiqqqpPBSDT7U+6rqOiogJVVVXIysqCpmnY39+H4zh4eHhAZ2cntre3IYTAzMwMHMeBpmkYGBhAMBgEANi2/aWBMC0WMDU1RZKMx+OMx+OuWc/NzREAhRCUUhIAx8bGSJKxWIwkubm5SSGEGxP8fv+XWYD2GSnPMAw3Q9TW1mJychKGYYAkdF3H4OAggsEgDMNANBqF3+8HyZQ64k/r/Bf9T68EEzn96ekJ9fX1qKmpwfr6OvLz89HR0YGGhgbYtg1d1/H09ISjoyMIIXB5eYmzszO36HnLpaSU0HUduq4n1RCvC6b/vRJMiGVZ2NnZwePjI2KxGOrq6mBZFsrLyxEIBNwNeDyeXx8gJQzDQCwWe/N90WgUlmWlwM7NzYWUEjc3N98DQKK81TQNPp8P9/f36O7uhmVZkFLi6uoqRff1/XdJWENjYyN8Ph+klBBCIBAIoLi4GMvLy8jIyEBzczM2NjY+VCilJQhOT0+7gctxnKRi6Pz8nIWFhUmBcG1tjSR5dnbGzMzMXynp37menh6+J6WlpRwaGnKfFxcXPxQk02YB19fXCIfDeH5+dgPe4+MjDg4OMDw8jIuLCwgh3L8UDodxeXmJUCiUYgGRSMR91+sGKuHvS0tLaGtrQ0ZGBubn579HM+TxeGAYhmvSQgiYpun67+/Nj9frhZQStm3j5eUl2S+lhNfrTTFpIQRisRhs20ZBQQE8Hg9CodD37gZ1XU9pf9PZXX60q0wrgLfy8nsf91r3LZ33cvzrjb92qW99HqCOxBQABUABUAAUAAVAAVAAFAAFQAFQABQABUABUAAUAAVAAVAAFAAFQAH4DvIPgD6BRG2dQMAAAAAASUVORK5CYII="
  },
  "description": "Official BoostYourLeads Pixel (v2.2). Multi-brand installation IDs, write keys, native GTM Consent Mode v2, Zero-PII form metadata, SPA/scroll tracking, and conversion events.",
  "containerContexts": [
    "WEB"
  ]
}


___TEMPLATE_PARAMETERS___

[
  {
    "type": "SELECT",
    "name": "tagMode",
    "displayName": "Tag Mode",
    "macrosInSelect": false,
    "selectItems": [
      {
        "value": "init",
        "displayValue": "Initialize BYL Pixel & Auto-Tracking"
      },
      {
        "value": "event",
        "displayValue": "Track Canonical Event (Conversion / Engagement)"
      }
    ],
    "simpleValueType": true,
    "defaultValue": "init"
  },
  {
    "type": "TEXT",
    "name": "clientId",
    "displayName": "BoostYourLeads Installation ID (or Legacy Client ID)",
    "simpleValueType": true,
    "valueValidators": [
      {
        "type": "NON_EMPTY"
      }
    ],
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ],
    "help": "Enter your Brand Tracking Installation ID (e.g. byl_inst_...) from BoostYourLeads Customer Journey Setup."
  },
  {
    "type": "TEXT",
    "name": "writeKey",
    "displayName": "Installation Write Key (Recommended)",
    "simpleValueType": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ],
    "help": "Enter your Installation Write Key (e.g. byl_wk_...) from BoostYourLeads Customer Journey Setup. Required for byl_inst_* installations."
  },
  {
    "type": "SELECT",
    "name": "environment",
    "displayName": "Environment",
    "macrosInSelect": false,
    "selectItems": [
      {
        "value": "production",
        "displayValue": "Production"
      },
      {
        "value": "staging",
        "displayValue": "Staging"
      }
    ],
    "simpleValueType": true,
    "defaultValue": "production",
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ]
  },
  {
    "type": "TEXT",
    "name": "eventType",
    "displayName": "Event Type (when Tag Mode = Track Canonical Event)",
    "simpleValueType": true,
    "valueValidators": [
      {
        "type": "NON_EMPTY"
      }
    ],
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Canonical event name such as lead_created, form_success, cta_click, meeting_booked, add_to_cart, checkout_started, or purchase."
  },
  {
    "type": "TEXT",
    "name": "eventValue",
    "displayName": "Conversion Value (Optional)",
    "simpleValueType": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Optional numeric conversion or order value (e.g. {{Order Total}})."
  },
  {
    "type": "TEXT",
    "name": "eventCurrency",
    "displayName": "Currency Code (Optional)",
    "simpleValueType": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Optional 3-letter ISO currency code (e.g. CAD, USD, GBP, EUR)."
  },
  {
    "type": "TEXT",
    "name": "transactionId",
    "displayName": "Transaction / Order ID (GA4 transaction_id, Optional)",
    "simpleValueType": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Optional non-PII order or transaction ID for conversion deduplication (auto-reads GA4 ecommerce.transaction_id if left blank)."
  },
  {
    "type": "TEXT",
    "name": "quoteId",
    "displayName": "Quote ID (Optional)",
    "simpleValueType": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Optional non-PII quote reference ID (e.g. {{Quote ID}}). Auto-reads quote_id / quoteId from Data Layer if left blank."
  },
  {
    "type": "TEXT",
    "name": "userId",
    "displayName": "Opaque User / Lead ID (GA4 user_id, Optional — Zero-PII)",
    "simpleValueType": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Optional opaque database/CRM ID (e.g. usr_49102 or lead_8821). Never pass emails or phone numbers — PII values are automatically rejected."
  },
  {
    "type": "CHECKBOX",
    "name": "autoReadGa4DataLayer",
    "displayName": "Auto-Read Standard GA4 Data Layer Keys",
    "checkboxText": "Automatically read ecommerce.transaction_id, ecommerce.value, ecommerce.currency, quote_id, deal_id, lead_id, and opaque user_id when fields above are blank",
    "simpleValueType": true,
    "defaultValue": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ]
  },
  {
    "type": "SIMPLE_TABLE",
    "name": "customParameters",
    "displayName": "Additional Event Parameters (Zero-PII)",
    "simpleTableColumns": [
      {
        "defaultValue": "",
        "displayName": "Parameter Name",
        "name": "key",
        "type": "TEXT"
      },
      {
        "defaultValue": "",
        "displayName": "Value",
        "name": "value",
        "type": "TEXT"
      }
    ],
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "event",
        "type": "EQUALS"
      }
    ],
    "help": "Optional non-PII event metadata (e.g. planTier, ctaLabel, productCategory). Keys matching PII/secret patterns are automatically stripped."
  },
  {
    "type": "CHECKBOX",
    "name": "trackPageview",
    "displayName": "Automatically Track Page Views & SPA Route Changes",
    "checkboxText": "Send a page_view event when this tag fires and on SPA pushState navigation",
    "simpleValueType": true,
    "defaultValue": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ]
  },
  {
    "type": "CHECKBOX",
    "name": "trackForms",
    "displayName": "Automatically Track Form Metadata (Zero-PII)",
    "checkboxText": "Capture form_start and form_submit structural metadata without reading or hashing input values",
    "simpleValueType": true,
    "defaultValue": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ]
  },
  {
    "type": "CHECKBOX",
    "name": "trackScroll",
    "displayName": "Automatically Track Scroll Depth Milestones (25%, 50%, 75%, 100%)",
    "checkboxText": "Emit scroll_depth engagement milestones",
    "simpleValueType": true,
    "defaultValue": true,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ]
  },
  {
    "type": "CHECKBOX",
    "name": "requireExplicitConsent",
    "displayName": "Require Explicit Consent Before Persisting Analytics",
    "checkboxText": "Block event persistence until analytics_storage is explicitly granted",
    "simpleValueType": true,
    "defaultValue": false,
    "enablingConditions": [
      {
        "paramName": "tagMode",
        "paramValue": "init",
        "type": "EQUALS"
      }
    ]
  }
]


___SANDBOXED_JS_FOR_WEB_TEMPLATE___

const injectScript = require('injectScript');
const copyFromWindow = require('copyFromWindow');
const copyFromDataLayer = require('copyFromDataLayer');
const callInWindow = require('callInWindow');
const isConsentGranted = require('isConsentGranted');
const addConsentListener = require('addConsentListener');
const makeNumber = require('makeNumber');
const makeString = require('makeString');
const getType = require('getType');

const scriptUrl = 'https://back-end.boostyourleads.ca/byl-tag.js';

const FORBIDDEN_KEY_SUBSTRINGS = [
  'email', 'mail', 'phone', 'tel', 'mobile', 'name', 'fname', 'lname',
  'addr', 'street', 'zip', 'postal', 'ssn', 'sin', 'dob', 'birth',
  'password', 'pass', 'secret', 'token', 'credit', 'card', 'cvv'
];

const isForbiddenKey = (rawKey) => {
  const lower = makeString(rawKey).toLowerCase();
  for (let i = 0; i < FORBIDDEN_KEY_SUBSTRINGS.length; i++) {
    if (lower.indexOf(FORBIDDEN_KEY_SUBSTRINGS[i]) !== -1) {
      return true;
    }
  }
  return false;
};

const isSafeOpaqueId = (rawVal) => {
  if (rawVal === undefined || rawVal === null) return false;
  const s = makeString(rawVal).trim();
  if (!s || s.length > 128) return false;
  if (s.indexOf('@') !== -1 || s.indexOf(' ') !== -1) return false;
  let digitCount = 0;
  let nonPhoneChar = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charAt(i);
    if (ch >= '0' && ch <= '9') {
      digitCount++;
    } else if (ch !== '+' && ch !== '-' && ch !== '(' && ch !== ')' && ch !== '.') {
      nonPhoneChar = true;
    }
  }
  if (!nonPhoneChar && digitCount >= 10 && digitCount <= 15) return false;
  return true;
};

const readConsentState = () => {
  const analyticsGranted = isConsentGranted('analytics_storage');
  const adGranted = isConsentGranted('ad_storage');
  return {
    analytics: analyticsGranted ? 'granted' : 'denied',
    advertising: adGranted ? 'granted' : 'denied',
    mechanism: 'gtm_consent_mode'
  };
};

const buildEventPayload = () => {
  const props = { source: 'gtm_template' };
  const autoDl = data.autoReadGa4DataLayer !== false;
  const dlEcom = autoDl ? copyFromDataLayer('ecommerce') : undefined;
  const hasEcom = getType(dlEcom) === 'object';

  const rawValue = (data.eventValue !== undefined && data.eventValue !== '')
    ? data.eventValue
    : (autoDl ? (hasEcom && dlEcom.value !== undefined ? dlEcom.value : copyFromDataLayer('value')) : undefined);
  if (rawValue !== undefined && rawValue !== '') {
    const parsedVal = makeNumber(rawValue);
    if (parsedVal === parsedVal) {
      props.value = parsedVal;
    }
  }

  const rawCurrency = data.eventCurrency
    ? data.eventCurrency
    : (autoDl ? (hasEcom && dlEcom.currency ? dlEcom.currency : copyFromDataLayer('currency')) : undefined);
  if (rawCurrency) {
    const cleanCurrency = makeString(rawCurrency).trim().toUpperCase();
    if (cleanCurrency.length === 3) {
      props.currency = cleanCurrency;
    }
  }

  const rawTx = data.transactionId
    ? data.transactionId
    : (autoDl
        ? ((hasEcom && dlEcom.transaction_id) ||
           copyFromDataLayer('transaction_id') ||
           copyFromDataLayer('order_id') ||
           copyFromDataLayer('orderId'))
        : undefined);
  if (isSafeOpaqueId(rawTx)) {
    props.transactionId = makeString(rawTx).trim();
  }

  const rawQuote = data.quoteId
    ? data.quoteId
    : (autoDl ? (copyFromDataLayer('quote_id') || copyFromDataLayer('quoteId')) : undefined);
  if (isSafeOpaqueId(rawQuote)) {
    props.quoteId = makeString(rawQuote).trim();
  }

  const rawDeal = autoDl
    ? (copyFromDataLayer('deal_id') || copyFromDataLayer('dealId') || copyFromDataLayer('lead_id') || copyFromDataLayer('leadId'))
    : undefined;
  if (isSafeOpaqueId(rawDeal)) {
    props.dealId = makeString(rawDeal).trim();
  }

  const rawUser = data.userId
    ? data.userId
    : (autoDl ? copyFromDataLayer('user_id') : undefined);
  if (isSafeOpaqueId(rawUser)) {
    props.externalUserId = makeString(rawUser).trim();
  }

  if (getType(data.customParameters) === 'array') {
    for (let i = 0; i < data.customParameters.length; i++) {
      const row = data.customParameters[i];
      if (!row || !row.key) continue;
      const k = makeString(row.key).trim();
      if (!k || isForbiddenKey(k)) continue;
      const vStr = makeString(row.value);
      if (vStr.indexOf('@') !== -1) continue;
      props[k] = row.value;
    }
  }

  return props;
};

const wireConsentListeners = () => {
  addConsentListener('analytics_storage', (_consentType, granted) => {
    if (copyFromWindow('byl')) {
      callInWindow('byl', 'consent', {
        analytics: granted ? 'granted' : 'denied',
        mechanism: 'gtm_consent_mode'
      });
    }
  });
  addConsentListener('ad_storage', (_consentType, granted) => {
    if (copyFromWindow('byl')) {
      callInWindow('byl', 'consent', {
        advertising: granted ? 'granted' : 'denied',
        mechanism: 'gtm_consent_mode'
      });
    }
  });
};

if (data.tagMode === 'event') {
  if (!data.eventType) {
    data.gtmOnSuccess();
    return;
  }
  const eventProps = buildEventPayload();
  const existingByl = copyFromWindow('byl');
  if (existingByl) {
    callInWindow('byl', 'track', data.eventType, eventProps);
    data.gtmOnSuccess();
  } else {
    injectScript(scriptUrl, () => {
      if (copyFromWindow('byl')) {
        callInWindow('byl', 'track', data.eventType, eventProps);
      }
      data.gtmOnSuccess();
    }, data.gtmOnFailure, 'byl_pixel_tag');
  }
} else {
  const initialConsent = readConsentState();
  const initConfig = {
    installationId: data.clientId,
    clientId: data.clientId,
    propertyId: data.clientId,
    environment: data.environment || 'production',
    trackPageview: data.trackPageview !== false,
    trackForms: data.trackForms !== false,
    trackSpa: data.trackPageview !== false,
    trackScroll: data.trackScroll !== false,
    requireExplicitConsent: data.requireExplicitConsent === true,
    consent: initialConsent
  };
  if (data.writeKey) {
    initConfig.writeKey = makeString(data.writeKey).trim();
  }

  injectScript(scriptUrl, () => {
    if (copyFromWindow('byl')) {
      callInWindow('byl', 'init', data.clientId, initConfig);
      wireConsentListeners();
    }
    data.gtmOnSuccess();
  }, data.gtmOnFailure, 'byl_pixel_tag');
}


___WEB_PERMISSIONS___

[
  {
    "instance": {
      "key": {
        "publicId": "inject_script",
        "versionId": "1"
      },
      "param": [
        {
          "key": "urls",
          "value": {
            "type": 2,
            "listItem": [
              {
                "type": 1,
                "string": "https://back-end.boostyourleads.ca/byl-tag.js"
              }
            ]
          }
        }
      ]
    },
    "clientAnnotations": {
      "isEditedByUser": true
    },
    "isRequired": true
  },
  {
    "instance": {
      "key": {
        "publicId": "access_globals",
        "versionId": "1"
      },
      "param": [
        {
          "key": "keys",
          "value": {
            "type": 2,
            "listItem": [
              {
                "type": 3,
                "mapKey": [
                  {
                    "type": 1,
                    "string": "key"
                  },
                  {
                    "type": 1,
                    "string": "read"
                  },
                  {
                    "type": 1,
                    "string": "write"
                  },
                  {
                    "type": 1,
                    "string": "execute"
                  }
                ],
                "mapValue": [
                  {
                    "type": 1,
                    "string": "byl"
                  },
                  {
                    "type": 8,
                    "boolean": true
                  },
                  {
                    "type": 8,
                    "boolean": false
                  },
                  {
                    "type": 8,
                    "boolean": true
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    "clientAnnotations": {
      "isEditedByUser": true
    },
    "isRequired": true
  },
  {
    "instance": {
      "key": {
        "publicId": "access_consent",
        "versionId": "1"
      },
      "param": [
        {
          "key": "consentTypes",
          "value": {
            "type": 2,
            "listItem": [
              {
                "type": 3,
                "mapKey": [
                  {
                    "type": 1,
                    "string": "consentType"
                  },
                  {
                    "type": 1,
                    "string": "read"
                  },
                  {
                    "type": 1,
                    "string": "write"
                  }
                ],
                "mapValue": [
                  {
                    "type": 1,
                    "string": "analytics_storage"
                  },
                  {
                    "type": 8,
                    "boolean": true
                  },
                  {
                    "type": 8,
                    "boolean": false
                  }
                ]
              },
              {
                "type": 3,
                "mapKey": [
                  {
                    "type": 1,
                    "string": "consentType"
                  },
                  {
                    "type": 1,
                    "string": "read"
                  },
                  {
                    "type": 1,
                    "string": "write"
                  }
                ],
                "mapValue": [
                  {
                    "type": 1,
                    "string": "ad_storage"
                  },
                  {
                    "type": 8,
                    "boolean": true
                  },
                  {
                    "type": 8,
                    "boolean": false
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    "clientAnnotations": {
      "isEditedByUser": true
    },
    "isRequired": true
  },
  {
    "instance": {
      "key": {
        "publicId": "read_data_layer",
        "versionId": "1"
      },
      "param": [
        {
          "key": "allowedKeys",
          "value": {
            "type": 1,
            "string": "specific"
          }
        },
        {
          "key": "keyPatterns",
          "value": {
            "type": 2,
            "listItem": [
              { "type": 1, "string": "ecommerce" },
              { "type": 1, "string": "transaction_id" },
              { "type": 1, "string": "value" },
              { "type": 1, "string": "currency" },
              { "type": 1, "string": "quote_id" },
              { "type": 1, "string": "quoteId" },
              { "type": 1, "string": "order_id" },
              { "type": 1, "string": "orderId" },
              { "type": 1, "string": "deal_id" },
              { "type": 1, "string": "dealId" },
              { "type": 1, "string": "lead_id" },
              { "type": 1, "string": "leadId" },
              { "type": 1, "string": "user_id" }
            ]
          }
        }
      ]
    },
    "clientAnnotations": {
      "isEditedByUser": true
    },
    "isRequired": true
  }
]


___TESTS___

scenarios:
- name: Initializes BYL pixel with installationId, writeKey, and granted Consent Mode v2 state
  code: |-
    const mockData = {
      tagMode: 'init',
      clientId: 'byl_inst_test_123',
      writeKey: 'byl_wk_secret_456',
      environment: 'production',
      trackPageview: true,
      trackForms: true,
      trackScroll: true,
      requireExplicitConsent: false
    };

    let initArgs = null;
    mock('isConsentGranted', () => true);
    mock('addConsentListener', () => {});
    mock('injectScript', (url, onSuccess) => {
      assertThat(url).isEqualTo('https://back-end.boostyourleads.ca/byl-tag.js');
      onSuccess();
    });
    mock('copyFromWindow', (key) => key === 'byl' ? {} : undefined);
    mock('callInWindow', (fn, cmd, id, cfg) => {
      if (fn === 'byl' && cmd === 'init') {
        initArgs = { id: id, cfg: cfg };
      }
    });

    runCode(mockData);

    assertApi('gtmOnSuccess').wasCalled();
    assertThat(initArgs.id).isEqualTo('byl_inst_test_123');
    assertThat(initArgs.cfg.writeKey).isEqualTo('byl_wk_secret_456');
    assertThat(initArgs.cfg.consent.analytics).isEqualTo('granted');
    assertThat(initArgs.cfg.consent.advertising).isEqualTo('granted');
- name: Tracks conversion event with value, currency, transactionId, and strips PII keys
  code: |-
    const mockData = {
      tagMode: 'event',
      eventType: 'purchase',
      eventValue: '149.95',
      eventCurrency: 'cad',
      transactionId: 'ORD-1001',
      customParameters: [
        { key: 'planTier', value: 'Enterprise' },
        { key: 'customer_email', value: 'alice@example.com' },
        { key: 'notes', value: 'contact alice@example.com' }
      ]
    };

    let tracked = null;
    mock('copyFromDataLayer', () => undefined);
    mock('copyFromWindow', (key) => key === 'byl' ? {} : undefined);
    mock('callInWindow', (fn, cmd, eventType, props) => {
      if (fn === 'byl' && cmd === 'track') {
        tracked = { eventType: eventType, props: props };
      }
    });

    runCode(mockData);

    assertApi('gtmOnSuccess').wasCalled();
    assertThat(tracked.eventType).isEqualTo('purchase');
    assertThat(tracked.props.value).isEqualTo(149.95);
    assertThat(tracked.props.currency).isEqualTo('CAD');
    assertThat(tracked.props.transactionId).isEqualTo('ORD-1001');
    assertThat(tracked.props.planTier).isEqualTo('Enterprise');
    assertThat(tracked.props.customer_email).isUndefined();
    assertThat(tracked.props.notes).isUndefined();
- name: Propagates denied Consent Mode v2 state on init
  code: |-
    const mockData = {
      tagMode: 'init',
      clientId: 'byl_inst_eu_123',
      requireExplicitConsent: true
    };

    let initCfg = null;
    mock('isConsentGranted', () => false);
    mock('addConsentListener', () => {});
    mock('injectScript', (_url, onSuccess) => { onSuccess(); });
    mock('copyFromWindow', (key) => key === 'byl' ? {} : undefined);
    mock('callInWindow', (fn, cmd, _id, cfg) => {
      if (fn === 'byl' && cmd === 'init') initCfg = cfg;
    });

    runCode(mockData);

    assertApi('gtmOnSuccess').wasCalled();
    assertThat(initCfg.requireExplicitConsent).isTrue();
    assertThat(initCfg.consent.analytics).isEqualTo('denied');
    assertThat(initCfg.consent.advertising).isEqualTo('denied');
- name: Calls gtmOnFailure when script injection fails
  code: |-
    const mockData = {
      tagMode: 'init',
      clientId: 'byl_inst_fail_123'
    };

    mock('isConsentGranted', () => true);
    mock('addConsentListener', () => {});
    mock('injectScript', (_url, _onSuccess, onFailure) => { onFailure(); });

    runCode(mockData);

    assertApi('gtmOnFailure').wasCalled();
    assertApi('gtmOnSuccess').wasNotCalled();
- name: Auto-reads GA4 dataLayer ecommerce, quote_id, and rejects email PII in user_id
  code: |-
    const mockData = {
      tagMode: 'event',
      eventType: 'quote_completed',
      autoReadGa4DataLayer: true
    };

    let tracked = null;
    mock('copyFromDataLayer', (key) => {
      if (key === 'ecommerce') return { transaction_id: 'TX-GA4-99', value: 320, currency: 'CAD' };
      if (key === 'quote_id') return 'Q-90412';
      if (key === 'user_id') return 'leak@example.com';
      return undefined;
    });
    mock('copyFromWindow', (key) => key === 'byl' ? {} : undefined);
    mock('callInWindow', (fn, cmd, eventType, props) => {
      if (fn === 'byl' && cmd === 'track') {
        tracked = { eventType: eventType, props: props };
      }
    });

    runCode(mockData);

    assertApi('gtmOnSuccess').wasCalled();
    assertThat(tracked.eventType).isEqualTo('quote_completed');
    assertThat(tracked.props.transactionId).isEqualTo('TX-GA4-99');
    assertThat(tracked.props.quoteId).isEqualTo('Q-90412');
    assertThat(tracked.props.value).isEqualTo(320);
    assertThat(tracked.props.currency).isEqualTo('CAD');
    assertThat(tracked.props.externalUserId).isUndefined();


___NOTES___

BoostYourLeads Official GTM Template v2.2 (Multi-Brand, Write Key, Zero-PII, Native Consent Mode v2, Conversion Parameters)
