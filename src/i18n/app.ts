import type { Lang } from './index';

export interface AppCopy {
  header: {
    subtitle: string;
    backHomeTitle: string;
    tabsAria: string;
    tabProfile: string;
    tabStock: (n: number) => string;
    tabQr: string;
    langLabel: string;
    langAria: string;
    themeLight: string;
    themeDark: string;
    themeAriaLight: string;
    themeAriaDark: string;
  };
  pub: {
    loading: string;
    defaultPharmacy: string;
    pharmacySuffix: (type: string) => string;
    unverified: string;
    noPhoto: string;
    drugLicense: string;
    licenseValidUpto: string;
    licensee: string;
    pharmacist: string;
    regNo: string;
    pharmacyPhone: string;
    openingHours: string;
    address: string;
    getDirections: string;
    callPharmacy: string;
    stockTitle: string;
    emptyCatalog: string;
    updated: string;
    searchPlaceholder: string;
    filterAria: string;
    filterAll: (n: number) => string;
    filterIn: string;
    filterOut: string;
    colMedicine: string;
    colSalt: string;
    colManufacturer: string;
    colPtr: string;
    colPrice: string;
    colAvailability: string;
    noResults: string;
    ownerSignIn: string;
  };
  footer: {
    desc: string;
    colPortal: string;
    home: string;
    colCompliance: string;
    privacy: string;
    terms: string;
    dispute: string;
    colContact: string;
    whatsapp: (num: string) => string;
    dataNote: string;
  };
  hero: {
    title: string;
    sub: string;
    cta: string;
    ctaBusy: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  actionBar: {
    defaultPharmacy: string;
    unsaved: string;
    draftSaved: string;
    enablePublicView: string;
    saveDraft: string;
    saving: string;
    savePublish: string;
    publishing: string;
    verifyTitle: string;
    signOut: string;
    resetMsg: string;
    creating: string;
    setupAgain: string;
  };
  wizard: {
    aria: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    stepOf: (n: number) => string;
    back: string;
    next: string;
    unlockHint: string;
    errStep1: string;
    errStep2: string;
    errStep3: string;
  };
  profile: {
    s1Title: string;
    pharmacyName: string;
    pharmacyNamePh: string;
    pharmacyType: string;
    typeHospital: string;
    typeRetail: string;
    drugLicense: string;
    formType: string;
    form2021: string;
    form20: string;
    form21: string;
    form20B21B: string;
    licenseeName: string;
    licenseeNamePh: string;
    licenseValidUpto: string;
    lockedLicensePrefix: string;
    lockedPharmacistPrefix: string;
    waLink: string;
    orWord: string;
    emailSupportLink: string;
    s2Title: string;
    premisesAddress: string;
    premisesAddressPh: string;
    district: string;
    districtPh: string;
    pincode: string;
    pincodePh: string;
    openingHours: string;
    openingHoursPh: string;
    mapPinLabel: string;
    s3Title: string;
    pharmacistName: string;
    pharmacistNamePh: string;
    pharmacistRegNo: string;
    publicPhone: string;
    publicPhonePh: string;
    passportPhoto: string;
    remove: string;
    formDocLabel: string;
    checkingImg: (pct: number) => string;
    docMatched: string;
    docMismatch: string;
    docCheckLicense: string;
    docCheckReg: string;
    docCheckName: string;
    docDetected: (types: string) => string;
    docFormNotDetected: string;
    lastCheck: string;
  };
  verify: {
    title: string;
    subLive: string;
    subLocal: string;
    mobileLabel: string;
    invalidMobile: string;
    generating: string;
    wait: (s: number) => string;
    newCode: string;
    generateCode: string;
    startFailed: string;
    checkFailed: string;
    statusVerified: string;
    statusExpired: string;
    statusPending: string;
    codeLabel: string;
    qrAlt: string;
    instructionsBefore: (phone: string) => string;
    sendBold: string;
    instructionsMid: string;
    checkStatusBold: string;
    instructionsAfter: string;
    savePublishBold: string;
    instructionsEnd: string;
    shareWa: string;
    openWa: string;
    shareTg: string;
    openTg: string;
    channelWhatsApp: string;
    channelTelegram: string;
    tgQrAlt: string;
    tgInstructionsBefore: (phone: string) => string;
    tgInstructionsMid: string;
    statusPendingTg: string;
    copied: string;
    copyLink: string;
    checkStatus: string;
    checkStatusWait: (s: number) => string;
  };
  stock: {
    importTitle: string;
    importSub: string;
    readingBill: (pct: number) => string;
    ocrWarn: string;
    colMedicine: string;
    colSalt: string;
    colManufacturer: string;
    colPtr: string;
    colPrice: string;
    colStock: string;
    addItems: (n: number) => string;
    cancel: string;
    skip: string;
    importMedicines: (n: number) => string;
    medicinesTitle: (n: number) => string;
    brandName: string;
    saltGeneric: string;
    manufacturer: string;
    ptr: string;
    ptc: string;
    stockStatus: string;
    addMedicine: string;
    remove: string;
    empty: string;
  };
  qr: {
    linkTitle: string;
    lockedDesc: string;
    chooseDesc: string;
    autoFallback: string;
    slugPh: string;
    claiming: string;
    claimLink: string;
    publishing: string;
    settingUpTitle: string;
    settingUpSub: string;
    checkAgain: string;
    live: string;
    timeout: string;
    posterBadge: string;
    defaultPharmacy: string;
    license: string;
    qrAlt: string;
    scanPrompt: string;
    copyLink: string;
    copiedNotice: string;
    openLive: string;
    printPoster: string;
    downloadPng: string;
    downloadA4: string;
    downloadQrOnly: string;
    emptyPrompt: string;
  };
  support: {
    title: string;
    desc: string;
    waBtn: string;
    emailBtn: string;
  };
  map: {
    locating: string;
    useMyLocation: string;
    searching: string;
    findAddress: string;
    clearPin: string;
    openGmaps: string;
    mapAria: string;
    clickToPin: string;
    pinned: string;
    dragHint: string;
    noGeo: string;
    geoError: string;
    enterAddressFirst: string;
    noMatch: string;
    searchError: string;
  };
  dispute: {
    back: string;
    title: string;
    sub: string;
    listing: string;
    license: string;
    submittedPrefix: string;
    returnToListing: string;
    reason: string;
    reasons: {
      usingMyLicense: string;
      wrongPharmacist: string;
      fakeListing: string;
      other: string;
    };
    licenseLabel: string;
    contactLabel: string;
    contactPh: string;
    detailsLabel: string;
    detailsPh: string;
    sending: string;
    submit: string;
    waUs: string;
    emailUs: string;
  };
  delist: {
    back: string;
    title: (u: string) => string;
    sub: string;
    warn1: string;
    warn2Prefix: string;
    warn2Bold: string;
    warn3: string;
    confirmLabel: string;
    delisting: string;
    confirmBtn: string;
    cancel: string;
  };
  msg: {
    draftRestored: string;
    draftRestoredPhoto: string;
    welcomeBack: string;
    fillToPublish: string;
    sessionExpired: string;
    signInRequired: string;
    draftSaved: string;
    draftSavedLocalOnly: string;
    draftSaveFailed: string;
    publishedClaimed: string;
    publishedLive: string;
    publishedNewLive: string;
    verifyWaitErr: string;
    verifyCheckErr: string;
    verifyStartErr: string;
    invalidSlug: string;
    photoUpdated: string;
    photoErr: string;
    fileEmpty: string;
    fileReadErr: string;
    noValidRows: string;
    noClearLines: string;
    addedMedicines: (n: number) => string;
    addedScanned: (n: number) => string;
    foundRows: (n: number) => string;
    scannedItems: (n: number) => string;
    linkLive: (url: string) => string;
    linkSaved: string;
    publicVisible: string;
    publicBlocked: string;
    resetOk: string;
    resetErr: string;
    saveErr: string;
    signInErr: string;
  };
}

const EN: AppCopy = {
  header: {
    subtitle: '· by pharmasoft.pages',
    backHomeTitle: 'Back to home',
    tabsAria: 'Dashboard sections',
    tabProfile: 'Profile',
    tabStock: (n) => `Stock (${n})`,
    tabQr: 'QR Poster',
    langLabel: 'हिं',
    langAria: 'Switch to Hindi',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeAriaLight: 'Switch to light mode',
    themeAriaDark: 'Switch to dark mode',
  },
  pub: {
    loading: 'Loading pharmacy details…',
    defaultPharmacy: 'Pharmacy',
    pharmacySuffix: (t) => `${t} Pharmacy`,
    unverified: 'Verification Pending',
    noPhoto: 'No Photo',
    drugLicense: 'Drug License',
    licenseValidUpto: 'License Valid Upto',
    licensee: 'Licensee',
    pharmacist: 'Pharmacist',
    regNo: 'Registration No.',
    pharmacyPhone: 'Pharmacy Phone',
    openingHours: 'Opening Hours',
    address: 'Address',
    getDirections: 'Get Directions',
    callPharmacy: 'Call Pharmacy',
    stockTitle: 'Medicine Stock & Pricing',
    emptyCatalog: 'No medicines have been listed by this pharmacy yet.',
    updated: 'Updated',
    searchPlaceholder: 'Search medicine name, salt, or manufacturer',
    filterAria: 'Filter stock',
    filterAll: (n) => `All (${n})`,
    filterIn: 'In Stock',
    filterOut: 'Out of Stock',
    colMedicine: 'Medicine',
    colSalt: 'Salt / Generic',
    colManufacturer: 'Manufacturer',
    colPtr: 'PTR',
    colPrice: 'Price (PTC)',
    colAvailability: 'Availability',
    noResults: 'No medicines match your search.',
    ownerSignIn: 'Pharmacy owner sign in',
  },
  footer: {
    desc: 'UPFSDA pharmacy directory by pharmasoft.pages. Verified compliance, licence, pharmacist, and weekly stock portal.',
    colPortal: 'Portal',
    home: 'Home',
    colCompliance: 'Compliance',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    dispute: 'Dispute this listing',
    colContact: 'Contact',
    whatsapp: (num) => `WhatsApp ${num}`,
    dataNote: 'Data provided by respective pharmacy',
  },
  hero: {
    title: 'Publish your pharmacy stock & pricing QR code in minutes.',
    sub: 'Create your UPFSDA-compliant public price list and printable counter QR poster. Your records stay under your own pharmacy account and can be updated anytime.',
    cta: 'Continue with Google',
    ctaBusy: 'Signing in…',
    step1Title: 'Add license & pharmacist',
    step1Desc: 'Enter your pharmacy details and passport photo once.',
    step2Title: 'Upload stock & prices',
    step2Desc: 'Import Excel, CSV, or scan a distributor bill photo.',
    step3Title: 'Print your counter QR',
    step3Desc: 'Customers and inspectors view live prices without logging in.',
  },
  actionBar: {
    defaultPharmacy: 'Your pharmacy',
    unsaved: 'Unsaved changes',
    draftSaved: 'Draft saved locally',
    enablePublicView: 'Enable Public View',
    saveDraft: 'Save Draft',
    saving: 'Saving…',
    savePublish: 'Save & Publish',
    publishing: 'Publishing…',
    verifyTitle: 'Verify pharmacist mobile number via WhatsApp before publishing',
    signOut: 'Sign out',
    resetMsg: 'This site was reset by the administrator. Click below to start a fresh pharmacy setup.',
    creating: 'Creating…',
    setupAgain: 'Set Up Again',
  },
  wizard: {
    aria: 'Setup steps',
    step1: 'Pharmacy',
    step2: 'Address & Map',
    step3: 'Pharmacist',
    step4: 'Verify & Publish',
    stepOf: (n) => `Step ${n} of 4`,
    back: 'Back',
    next: 'Next',
    unlockHint: 'Verify mobile number above to unlock publishing',
    errStep1: 'Please enter Pharmacy Name and Drug License Number before continuing.',
    errStep2: 'Please enter Premises Address and a valid 6-digit Pincode before continuing.',
    errStep3: 'Please enter the Pharmacist Registration No. (UPPC) before continuing.',
  },
  profile: {
    s1Title: 'Step 1: Pharmacy & Licence Details',
    pharmacyName: 'Pharmacy Name *',
    pharmacyNamePh: 'e.g. Jeevan Jyoti Hospital Pharmacy',
    pharmacyType: 'Pharmacy Type',
    typeHospital: 'Hospital Pharmacy (shows PTR)',
    typeRetail: 'Retail Pharmacy',
    drugLicense: 'Drug License Number (Form 20/21) *',
    formType: 'Form Type',
    form2021: 'Form 20 & 21 (Retail)',
    form20: 'Form 20 Only',
    form21: 'Form 21 Only',
    form20B21B: 'Form 20B & 21B (Wholesale)',
    licenseeName: 'Licensee / Proprietor Name',
    licenseeNamePh: 'Name printed on licence',
    licenseValidUpto: 'License Valid Upto',
    lockedLicensePrefix: 'Contact support to change this field',
    lockedPharmacistPrefix: 'Contact support to change this field',
    waLink: 'message us on WhatsApp',
    orWord: 'or',
    emailSupportLink: 'email support',
    s2Title: 'Step 2: Address & Map Location',
    premisesAddress: 'Premises Address (Shop / Street / Landmark) *',
    premisesAddressPh: 'Shop No., Road, Area, Landmark',
    district: 'District / City (Uttar Pradesh)',
    districtPh: 'e.g. Lucknow',
    pincode: 'Pincode *',
    pincodePh: 'e.g. 226001',
    openingHours: 'Opening Hours (Optional)',
    openingHoursPh: 'e.g. Mon–Sun 9:00 AM – 9:00 PM or Open 24×7',
    mapPinLabel: 'Map Pin (Optional — adds “Get Directions” on your page)',
    s3Title: 'Step 3: Pharmacist Details',
    pharmacistName: 'Appointed Pharmacist Name',
    pharmacistNamePh: 'Full name as registered',
    pharmacistRegNo: 'Pharmacist Registration No. (UPPC) *',
    publicPhone: 'Public Pharmacy Phone (Optional)',
    publicPhonePh: 'e.g. 9876543210',
    passportPhoto: 'Pharmacist Passport Photo',
    remove: 'Remove',
    formDocLabel: 'Form 20 / 21 Photo Cross-Check (Optional — checked locally, never uploaded)',
    checkingImg: (pct) => `Checking licence image… ${pct}%`,
    docMatched: 'All entered licence details matched the uploaded document.',
    docMismatch: 'Some details did not match — check for typos or upload a clearer photo.',
    docCheckLicense: 'Drug License Number',
    docCheckReg: 'Pharmacist Registration Number',
    docCheckName: 'Pharmacy Name',
    docDetected: (types) => `Detected: ${types}`,
    docFormNotDetected: 'Form 20 / Form 21 header not clearly detected',
    lastCheck: 'Last check:',
  },
  verify: {
    title: 'Pharmacist Mobile Verification',
    subLive: 'Verify the appointed pharmacist’s mobile number via WhatsApp.',
    subLocal: 'Generate a verification code for the appointed pharmacist to confirm via WhatsApp.',
    mobileLabel: 'Pharmacist Mobile Number (+91)',
    invalidMobile: 'Enter a valid 10-digit Indian mobile number.',
    generating: 'Generating…',
    wait: (s) => `Wait ${s}s`,
    newCode: 'New Code',
    generateCode: 'Generate Verification Code',
    startFailed: 'Could not start verification.',
    checkFailed: 'Could not check verification status right now. Try again shortly.',
    statusVerified: 'Pharmacist Verified',
    statusExpired: 'Code Expired',
    statusPending: 'Waiting for Pharmacist WhatsApp Message',
    codeLabel: 'Code:',
    qrAlt: 'WhatsApp verification QR code',
    instructionsBefore: (phone) => `Forward this link to the pharmacist (${phone}), or let them scan the QR on screen. They tap`,
    sendBold: 'Send',
    instructionsMid: 'on WhatsApp with',
    checkStatusBold: 'Check Status',
    instructionsAfter: 'Then click',
    savePublishBold: 'Save & Publish',
    instructionsEnd: '. (Does not need to match the number printed on Form 20/21.)',
    shareWa: 'Share to Pharmacist on WhatsApp',
    openWa: 'Open wa.me Link',
    shareTg: 'Share to Pharmacist on Telegram',
    openTg: 'Open Telegram Bot',
    channelWhatsApp: 'WhatsApp',
    channelTelegram: 'Telegram',
    tgQrAlt: 'Telegram verification QR code',
    tgInstructionsBefore: (phone) => `Forward this Telegram link to the pharmacist (${phone}), or let them scan the QR on screen. They tap Start and`,
    tgInstructionsMid: 'Share my phone number for code',
    statusPendingTg: 'Waiting for Pharmacist Telegram Confirmation',
    copied: 'Copied',
    copyLink: 'Copy Link',
    checkStatus: 'Check Status',
    checkStatusWait: (s) => `Check Status (${s}s)`,
  },
  stock: {
    importTitle: 'Import Stock List or Bill Photo',
    importSub: 'Upload an Excel file, CSV export from your billing software, or a photo of a bill.',
    readingBill: (pct) => `Reading bill photo… ${pct}%`,
    ocrWarn: 'Please double-check the scanned prices and medicine names before adding them.',
    colMedicine: 'Medicine',
    colSalt: 'Salt / Generic',
    colManufacturer: 'Manufacturer',
    colPtr: 'PTR',
    colPrice: 'Price (PTC)',
    colStock: 'Stock',
    addItems: (n) => `Add ${n} Items`,
    cancel: 'Cancel',
    skip: 'Skip',
    importMedicines: (n) => `Import ${n} Medicines`,
    medicinesTitle: (n) => `Medicines (${n})`,
    brandName: 'Brand Name',
    saltGeneric: 'Salt / Generic',
    manufacturer: 'Manufacturer',
    ptr: 'PTR (₹)',
    ptc: 'Price / PTC (₹)',
    stockStatus: 'Stock Status',
    addMedicine: 'Add Medicine',
    remove: 'Remove',
    empty: 'No medicines added yet. Import a file or add one above.',
  },
  qr: {
    linkTitle: 'Pharmacy Link',
    lockedDesc: 'Your custom link, Drug License Number, and Pharmacist Registration are locked after setup to protect your printed QR poster and prevent misuse. To request a link change, licence update, or delisting, contact support below.',
    chooseDesc: 'Choose your custom link carefully — it will be locked after claim to protect your printed QR poster',
    autoFallback: 'auto slug fallback:',
    slugPh: 'e.g. sharma-medical',
    claiming: 'Claiming…',
    claimLink: 'Claim Link',
    publishing: 'Link saved. Setting up your website and QR code…',
    settingUpTitle: 'Setting up your website and QR code',
    settingUpSub: 'This usually takes 1–3 minutes. Your link and QR code will appear automatically once live.',
    checkAgain: 'Check Again',
    live: 'Your website and QR code are live.',
    timeout: 'Your link is saved and still publishing in the background. Please refresh in a minute.',
    posterBadge: 'Verified Price & Stock List',
    defaultPharmacy: 'Your Pharmacy',
    license: 'License:',
    qrAlt: 'Pharmacy Counter QR Code',
    scanPrompt: 'Scan to view live medicine stock & prices',
    copyLink: 'Copy Link',
    copiedNotice: 'Copied public link.',
    openLive: 'Open Live Page',
    printPoster: 'Print A4',
    downloadPng: 'Download PNG',
    downloadA4: 'Download A4 Poster',
    downloadQrOnly: 'Download QR Only',
    emptyPrompt: 'Claim a custom pharmacy link above to generate your public URL and printable counter QR code.',
  },
  support: {
    title: 'Need help? Contact support',
    desc: 'We can set up your page for you, help with manual verification for a Verified badge, or assist with custom link changes, licence/UPPC updates, and listing removal.',
    waBtn: 'WhatsApp Support',
    emailBtn: 'Email Support',
  },
  map: {
    locating: 'Locating…',
    useMyLocation: 'Use My Location',
    searching: 'Searching…',
    findAddress: 'Find Address on Map',
    clearPin: 'Clear Pin',
    openGmaps: 'Open in Google Maps',
    mapAria: 'Interactive pharmacy location map',
    clickToPin: 'Click anywhere on the map to pin your exact pharmacy location.',
    pinned: 'Pinned:',
    dragHint: '(drag pin to adjust)',
    noGeo: 'Location access is not supported in this browser.',
    geoError: 'Could not get your current location. Allow location permission or click on the map.',
    enterAddressFirst: 'Enter your address, city, or pincode above first.',
    noMatch: 'No exact match found. Click on the map to drop your pin manually.',
    searchError: 'Map search is temporarily unavailable. Click directly on the map to place your pin.',
  },
  dispute: {
    back: 'Back',
    title: 'Dispute this listing',
    sub: 'Report unauthorized use of your drug license, pharmacist details, or an inaccurate listing.',
    listing: 'Listing:',
    license: 'License:',
    submittedPrefix: 'Dispute submitted. We will review it and follow up at',
    returnToListing: 'Return to listing',
    reason: 'Reason',
    reasons: {
      usingMyLicense: 'Using my license',
      wrongPharmacist: 'Wrong pharmacist',
      fakeListing: 'Fake listing',
      other: 'Other',
    },
    licenseLabel: 'Drug License Number (optional)',
    contactLabel: 'Your Phone or Email',
    contactPh: '9876543210 or name@example.com',
    detailsLabel: 'Details',
    detailsPh: 'Briefly describe the issue',
    sending: 'Sending…',
    submit: 'Submit Dispute',
    waUs: 'WhatsApp Us',
    emailUs: 'Email Us',
  },
  delist: {
    back: 'Back to dashboard',
    title: (u) => (u.trim() ? `Delist “${u}”?` : 'Delist this listing?'),
    sub: 'This removes your public listing and deletes your backing Google Sheet.',
    warn1: 'Your public link will stop working within 1–2 minutes.',
    warn2Prefix: 'Your listing status in the directory will be marked as',
    warn2Bold: 'delisted',
    warn3: 'Your Google Sheet will be permanently deleted from your Google Drive.',
    confirmLabel: 'I understand my Google Sheet will be permanently deleted.',
    delisting: 'Delisting…',
    confirmBtn: 'Permanently Delist',
    cancel: 'Cancel',
  },
  msg: {
    draftRestored: 'Restored your unsaved draft.',
    draftRestoredPhoto: 'Restored your unsaved draft. Please re-attach your pharmacist photo if needed.',
    welcomeBack: 'Welcome back. Your pharmacy listing is loaded.',
    fillToPublish: 'Fill in your pharmacy details and click Save & Publish to create your page and QR code.',
    sessionExpired: 'Your session expired. Please sign in to continue — your draft is saved on this device.',
    signInRequired: 'Please sign in to access your pharmacy dashboard.',
    draftSaved: 'Draft saved. You can finish the remaining steps and publish anytime.',
    draftSavedLocalOnly: 'Draft saved locally in this browser. Could not sync to Google Drive right now.',
    draftSaveFailed: 'Could not save draft right now. Please try again.',
    publishedClaimed: 'Details saved. Setting up your website and QR code — this usually takes 1–3 minutes.',
    publishedLive: 'Published. Your QR code and public price list are now live.',
    publishedNewLive: 'Page created and published. Pharmacist mobile number verified. Your QR code and public price list are now live.',
    verifyWaitErr: 'Pharmacist mobile verification is required before publishing. Wait for the WhatsApp confirmation, then click Check Status.',
    verifyCheckErr: 'Could not confirm pharmacist mobile verification. Please try again shortly.',
    verifyStartErr: 'Please complete Pharmacist Mobile Verification via WhatsApp before publishing.',
    invalidSlug: 'Use 3–40 letters, numbers, or hyphens (for example: sharma-medical).',
    photoUpdated: 'Photo updated. Remember to click Save & Publish.',
    photoErr: 'Please choose a smaller or clearer image.',
    fileEmpty: 'This file appears to be empty.',
    fileReadErr: 'Could not read that file. Please try another Excel, CSV, or image file.',
    noValidRows: 'No valid medicine rows found.',
    noClearLines: 'No clear medicine lines were found in that photo. Try a sharper, well-lit image.',
    addedMedicines: (n) => `Added ${n} medicines. Click Save & Publish to update your live page.`,
    addedScanned: (n) => `Added ${n} scanned items. Click Save & Publish to update your live page.`,
    foundRows: (n) => `Found ${n} rows. Confirm the column matches below and import.`,
    scannedItems: (n) => `Scanned ${n} items. Review prices carefully before adding.`,
    linkLive: (url) => `Your custom link is live: ${url}`,
    linkSaved: 'Link saved. It will be live in a few minutes.',
    publicVisible: 'Your listing is now publicly visible.',
    publicBlocked: 'Public sharing is still blocked by your Google Workspace admin. Try a personal Gmail account.',
    resetOk: 'Fresh pharmacy setup created. Add your details and claim a new link.',
    resetErr: 'Could not reset your setup right now. Please try again.',
    saveErr: 'Could not save changes right now. Please try again in a moment.',
    signInErr: 'Could not sign in with Google. Please try again.',
  },
};

const HI: AppCopy = {
  header: {
    subtitle: '· pharmasoft.pages द्वारा',
    backHomeTitle: 'होम पेज पर जाएँ',
    tabsAria: 'डैशबोर्ड अनुभाग',
    tabProfile: 'प्रोफ़ाइल',
    tabStock: (n) => `स्टॉक (${n})`,
    tabQr: 'QR पोस्टर',
    langLabel: 'EN',
    langAria: 'Switch to English',
    themeLight: 'लाइट',
    themeDark: 'डार्क',
    themeAriaLight: 'लाइट मोड में बदलें',
    themeAriaDark: 'डार्क मोड में बदलें',
  },
  pub: {
    loading: 'फ़ार्मेसी विवरण लोड हो रहा है…',
    defaultPharmacy: 'फ़ार्मेसी',
    pharmacySuffix: (t) => (t === 'Hospital' ? 'अस्पताल फ़ार्मेसी' : 'रिटेल फ़ार्मेसी'),
    unverified: 'सत्यापन लंबित',
    noPhoto: 'फ़ोटो नहीं',
    drugLicense: 'ड्रग लाइसेंस',
    licenseValidUpto: 'लाइसेंस वैधता',
    licensee: 'लाइसेंसधारी',
    pharmacist: 'फ़ार्मासिस्ट',
    regNo: 'पंजीकरण संख्या',
    pharmacyPhone: 'फ़ार्मेसी फ़ोन',
    openingHours: 'खुलने का समय',
    address: 'पता',
    getDirections: 'रास्ता देखें',
    callPharmacy: 'फ़ार्मेसी को कॉल करें',
    stockTitle: 'दवा स्टॉक और मूल्य सूची',
    emptyCatalog: 'इस फ़ार्मेसी द्वारा अभी कोई दवा सूचीबद्ध नहीं की गई है।',
    updated: 'अंतिम अपडेट',
    searchPlaceholder: 'दवा का नाम, सॉल्ट या निर्माता खोजें',
    filterAria: 'स्टॉक फ़िल्टर करें',
    filterAll: (n) => `सभी (${n})`,
    filterIn: 'उपलब्ध',
    filterOut: 'स्टॉक में नहीं',
    colMedicine: 'दवा',
    colSalt: 'सॉल्ट / जेनेरिक',
    colManufacturer: 'निर्माता',
    colPtr: 'PTR',
    colPrice: 'मूल्य (PTC)',
    colAvailability: 'उपलब्धता',
    noResults: 'आपकी खोज से कोई दवा नहीं मिली।',
    ownerSignIn: 'फ़ार्मेसी मालिक साइन इन',
  },
  footer: {
    desc: 'pharmasoft.pages द्वारा UPFSDA फ़ार्मेसी डायरेक्टरी। लाइसेंस, फ़ार्मासिस्ट और साप्ताहिक स्टॉक पोर्टल।',
    colPortal: 'पोर्टल',
    home: 'होम',
    colCompliance: 'अनुपालन',
    privacy: 'गोपनीयता नीति',
    terms: 'सेवा की शर्तें',
    dispute: 'इस लिस्टिंग पर आपत्ति दर्ज करें',
    colContact: 'संपर्क',
    whatsapp: (num) => `WhatsApp ${num}`,
    dataNote: 'जानकारी संबंधित फ़ार्मेसी द्वारा प्रदान की गई है',
  },
  hero: {
    title: 'कुछ ही मिनटों में अपनी फ़ार्मेसी का स्टॉक व मूल्य QR कोड प्रकाशित करें।',
    sub: 'UPFSDA-अनुपालक सार्वजनिक मूल्य सूची और प्रिंट करने योग्य काउंटर QR पोस्टर बनाएँ। आपका रिकॉर्ड आपके अपने खाते में रहता है और कभी भी अपडेट किया जा सकता है।',
    cta: 'Google से जारी रखें',
    ctaBusy: 'साइन इन हो रहा है…',
    step1Title: 'लाइसेंस और फ़ार्मासिस्ट जोड़ें',
    step1Desc: 'फ़ार्मेसी विवरण और पासपोर्ट फ़ोटो एक बार दर्ज करें।',
    step2Title: 'स्टॉक और मूल्य अपलोड करें',
    step2Desc: 'Excel, CSV या डिस्ट्रीब्यूटर बिल की फ़ोटो स्कैन करें।',
    step3Title: 'काउंटर QR प्रिंट करें',
    step3Desc: 'ग्राहक और निरीक्षक बिना लॉगिन के लाइव मूल्य देख सकते हैं।',
  },
  actionBar: {
    defaultPharmacy: 'आपकी फ़ार्मेसी',
    unsaved: 'बिना सहेजे बदलाव',
    draftSaved: 'ड्राफ़्ट स्थानीय रूप से सहेजा गया',
    enablePublicView: 'पब्लिक व्यू चालू करें',
    saveDraft: 'ड्राफ़्ट सहेजें',
    saving: 'सहेजा जा रहा है…',
    savePublish: 'सहेजें और प्रकाशित करें',
    publishing: 'प्रकाशित हो रहा है…',
    verifyTitle: 'प्रकाशित करने से पहले WhatsApp द्वारा फ़ार्मासिस्ट मोबाइल नंबर सत्यापित करें',
    signOut: 'साइन आउट',
    resetMsg: 'यह साइट व्यवस्थापक द्वारा रीसेट की गई थी। नया सेटअप शुरू करने के लिए नीचे क्लिक करें।',
    creating: 'बनाया जा रहा है…',
    setupAgain: 'फिर से सेटअप करें',
  },
  wizard: {
    aria: 'सेटअप चरण',
    step1: 'फ़ार्मेसी',
    step2: 'पता और नक्शा',
    step3: 'फ़ार्मासिस्ट',
    step4: 'सत्यापित व प्रकाशित',
    stepOf: (n) => `चरण ${n} / 4`,
    back: 'वापस',
    next: 'आगे',
    unlockHint: 'प्रकाशित करने के लिए ऊपर मोबाइल नंबर सत्यापित करें',
    errStep1: 'आगे बढ़ने से पहले फ़ार्मेसी का नाम और ड्रग लाइसेंस नंबर दर्ज करें।',
    errStep2: 'आगे बढ़ने से पहले परिसर का पता और सही 6 अंकों का पिनकोड दर्ज करें।',
    errStep3: 'आगे बढ़ने से पहले फ़ार्मासिस्ट पंजीकरण संख्या (UPPC) दर्ज करें।',
  },
  profile: {
    s1Title: 'चरण 1: फ़ार्मेसी और लाइसेंस विवरण',
    pharmacyName: 'फ़ार्मेसी का नाम *',
    pharmacyNamePh: 'जैसे जीवन ज्योति अस्पताल फ़ार्मेसी',
    pharmacyType: 'फ़ार्मेसी प्रकार',
    typeHospital: 'अस्पताल फ़ार्मेसी (PTR दिखाती है)',
    typeRetail: 'रिटेल फ़ार्मेसी',
    drugLicense: 'ड्रग लाइसेंस नंबर (फ़ॉर्म 20/21) *',
    formType: 'फ़ॉर्म प्रकार',
    form2021: 'फ़ॉर्म 20 और 21 (रिटेल)',
    form20: 'केवल फ़ॉर्म 20',
    form21: 'केवल फ़ॉर्म 21',
    form20B21B: 'फ़ॉर्म 20B और 21B (होलसेल)',
    licenseeName: 'लाइसेंसधारी / मालिक का नाम',
    licenseeNamePh: 'लाइसेंस पर लिखा नाम',
    licenseValidUpto: 'लाइसेंस वैधता तिथि',
    lockedLicensePrefix: 'इस फ़ील्ड को बदलने के लिए सहायता से संपर्क करें',
    lockedPharmacistPrefix: 'इस फ़ील्ड को बदलने के लिए सहायता से संपर्क करें',
    waLink: 'WhatsApp पर संदेश भेजें',
    orWord: 'या',
    emailSupportLink: 'सपोर्ट को ईमेल करें',
    s2Title: 'चरण 2: पता और नक्शा लोकेशन',
    premisesAddress: 'परिसर का पता (दुकान / सड़क / लैंडमार्क) *',
    premisesAddressPh: 'दुकान संख्या, रोड, क्षेत्र, लैंडमार्क',
    district: 'ज़िला / शहर (उत्तर प्रदेश)',
    districtPh: 'जैसे लखनऊ',
    pincode: 'पिनकोड *',
    pincodePh: 'जैसे 226001',
    openingHours: 'खुलने का समय (वैकल्पिक)',
    openingHoursPh: 'जैसे सोम–रवि सुबह 9:00 – रात 9:00 या 24×7 खुला',
    mapPinLabel: 'मैप पिन (वैकल्पिक — आपके पेज पर “रास्ता देखें” जोड़ता है)',
    s3Title: 'चरण 3: फ़ार्मासिस्ट विवरण',
    pharmacistName: 'नियुक्त फ़ार्मासिस्ट का नाम',
    pharmacistNamePh: 'पंजीकृत पूरा नाम',
    pharmacistRegNo: 'फ़ार्मासिस्ट पंजीकरण संख्या (UPPC) *',
    publicPhone: 'सार्वजनिक फ़ार्मेसी फ़ोन (वैकल्पिक)',
    publicPhonePh: 'जैसे 9876543210',
    passportPhoto: 'फ़ार्मासिस्ट पासपोर्ट फ़ोटो',
    remove: 'हटाएँ',
    formDocLabel: 'फ़ॉर्म 20 / 21 फ़ोटो क्रॉस-चेक (वैकल्पिक — स्थानीय जाँच, अपलोड नहीं होता)',
    checkingImg: (pct) => `लाइसेंस छवि जाँची जा रही है… ${pct}%`,
    docMatched: 'दर्ज सभी लाइसेंस विवरण अपलोड किए गए दस्तावेज़ से मेल खा गए।',
    docMismatch: 'कुछ विवरण मेल नहीं खाए — टाइपिंग त्रुटि जाँचें या स्पष्ट फ़ोटो अपलोड करें।',
    docCheckLicense: 'ड्रग लाइसेंस नंबर',
    docCheckReg: 'फ़ार्मासिस्ट पंजीकरण संख्या',
    docCheckName: 'फ़ार्मेसी का नाम',
    docDetected: (types) => `पहचाना गया: ${types}`,
    docFormNotDetected: 'फ़ॉर्म 20 / फ़ॉर्म 21 शीर्षक स्पष्ट रूप से नहीं मिला',
    lastCheck: 'पिछली जाँच:',
  },
  verify: {
    title: 'फ़ार्मासिस्ट मोबाइल सत्यापन',
    subLive: 'नियुक्त फ़ार्मासिस्ट का मोबाइल नंबर WhatsApp द्वारा सत्यापित करें।',
    subLocal: 'WhatsApp पर पुष्टि करने के लिए नियुक्त फ़ार्मासिस्ट हेतु सत्यापन कोड बनाएँ।',
    mobileLabel: 'फ़ार्मासिस्ट मोबाइल नंबर (+91)',
    invalidMobile: 'सही 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।',
    generating: 'बन रहा है…',
    wait: (s) => `${s} सेकंड प्रतीक्षा`,
    newCode: 'नया कोड',
    generateCode: 'सत्यापन कोड बनाएँ',
    startFailed: 'सत्यापन शुरू नहीं हो सका।',
    checkFailed: 'अभी सत्यापन स्थिति जाँची नहीं जा सकी। थोड़ी देर बाद प्रयास करें।',
    statusVerified: 'फ़ार्मासिस्ट सत्यापित',
    statusExpired: 'कोड की समय-सीमा समाप्त',
    statusPending: 'फ़ार्मासिस्ट के WhatsApp संदेश की प्रतीक्षा',
    codeLabel: 'कोड:',
    qrAlt: 'WhatsApp सत्यापन QR कोड',
    instructionsBefore: (phone) => `यह लिंक फ़ार्मासिस्ट (${phone}) को भेजें या उन्हें स्क्रीन पर QR स्कैन करने दें। वे WhatsApp पर`,
    sendBold: 'Send',
    instructionsMid: 'दबाकर यह कोड भेजें:',
    checkStatusBold: 'स्थिति जाँचें',
    instructionsAfter: 'फिर',
    savePublishBold: 'सहेजें और प्रकाशित करें',
    instructionsEnd: 'अनलॉक करने के लिए क्लिक करें। (फ़ॉर्म 20/21 वाले नंबर से मिलना ज़रूरी नहीं है।)',
    shareWa: 'फ़ार्मासिस्ट को WhatsApp पर भेजें',
    openWa: 'wa.me लिंक खोलें',
    shareTg: 'फ़ार्मासिस्ट को Telegram पर भेजें',
    openTg: 'Telegram बॉट खोलें',
    channelWhatsApp: 'WhatsApp',
    channelTelegram: 'Telegram',
    tgQrAlt: 'Telegram सत्यापन QR कोड',
    tgInstructionsBefore: (phone) => `यह Telegram लिंक फ़ार्मासिस्ट (${phone}) को भेजें या उन्हें स्क्रीन पर QR स्कैन करने दें। वे Start दबाकर`,
    tgInstructionsMid: 'Share my phone number दबाएँ, कोड:',
    statusPendingTg: 'फ़ार्मासिस्ट की Telegram पुष्टि की प्रतीक्षा',
    copied: 'कॉपी हुआ',
    copyLink: 'लिंक कॉपी करें',
    checkStatus: 'स्थिति जाँचें',
    checkStatusWait: (s) => `स्थिति जाँचें (${s}s)`,
  },
  stock: {
    importTitle: 'स्टॉक सूची या बिल फ़ोटो आयात करें',
    importSub: 'Excel फ़ाइल, बिलिंग सॉफ़्टवेयर से CSV निर्यात, या बिल की फ़ोटो अपलोड करें।',
    readingBill: (pct) => `बिल फ़ोटो पढ़ी जा रही है… ${pct}%`,
    ocrWarn: 'जोड़ने से पहले कृपया स्कैन किए गए मूल्य और दवा के नाम जाँच लें।',
    colMedicine: 'दवा',
    colSalt: 'सॉल्ट / जेनेरिक',
    colManufacturer: 'निर्माता',
    colPtr: 'PTR',
    colPrice: 'मूल्य (PTC)',
    colStock: 'स्टॉक',
    addItems: (n) => `${n} आइटम जोड़ें`,
    cancel: 'रद्द करें',
    skip: 'छोड़ें',
    importMedicines: (n) => `${n} दवाएँ आयात करें`,
    medicinesTitle: (n) => `दवाएँ (${n})`,
    brandName: 'ब्रांड नाम',
    saltGeneric: 'सॉल्ट / जेनेरिक',
    manufacturer: 'निर्माता',
    ptr: 'PTR (₹)',
    ptc: 'मूल्य / PTC (₹)',
    stockStatus: 'स्टॉक स्थिति',
    addMedicine: 'दवा जोड़ें',
    remove: 'हटाएँ',
    empty: 'अभी कोई दवा नहीं जोड़ी गई। फ़ाइल आयात करें या ऊपर से जोड़ें।',
  },
  qr: {
    linkTitle: 'फ़ार्मेसी लिंक',
    lockedDesc: 'प्रिंट किए गए QR पोस्टर की सुरक्षा और दुरुपयोग रोकने के लिए आपका कस्टम लिंक, ड्रग लाइसेंस नंबर और फ़ार्मासिस्ट पंजीकरण लॉक हैं। बदलाव या हटाने के लिए नीचे सपोर्ट से संपर्क करें।',
    chooseDesc: 'अपना कस्टम लिंक सावधानी से चुनें — प्रिंटेड QR पोस्टर की सुरक्षा के लिए यह दावा करने के बाद लॉक हो जाएगा',
    autoFallback: 'ऑटो स्लग फ़ॉलबैक:',
    slugPh: 'जैसे sharma-medical',
    claiming: 'दावा हो रहा है…',
    claimLink: 'लिंक सुरक्षित करें',
    publishing: 'लिंक सहेजा गया। आपकी वेबसाइट और QR कोड तैयार हो रहे हैं…',
    settingUpTitle: 'आपकी वेबसाइट और QR कोड तैयार हो रहे हैं',
    settingUpSub: 'इसमें आमतौर पर 1–3 मिनट लगते हैं। लाइव होते ही आपका लिंक और QR कोड अपने आप दिखाई देंगे।',
    checkAgain: 'फिर से जाँचें',
    live: 'आपकी वेबसाइट और QR कोड अब लाइव हैं।',
    timeout: 'आपका लिंक सहेजा गया है और अभी प्रकाशित हो रहा है। कृपया एक मिनट बाद रीफ़्रेश करें।',
    posterBadge: 'सत्यापित मूल्य और स्टॉक सूची',
    defaultPharmacy: 'आपकी फ़ार्मेसी',
    license: 'लाइसेंस:',
    qrAlt: 'फ़ार्मेसी काउंटर QR कोड',
    scanPrompt: 'लाइव दवा स्टॉक और मूल्य देखने के लिए स्कैन करें',
    copyLink: 'लिंक कॉपी करें',
    copiedNotice: 'पब्लिक लिंक कॉपी किया गया।',
    openLive: 'लाइव पेज खोलें',
    printPoster: 'A4 प्रिंट करें',
    downloadPng: 'PNG डाउनलोड करें',
    downloadA4: 'A4 पोस्टर डाउनलोड करें',
    downloadQrOnly: 'सिर्फ़ QR डाउनलोड करें',
    emptyPrompt: 'अपना सार्वजनिक URL और प्रिंट करने योग्य काउंटर QR कोड बनाने के लिए ऊपर कस्टम लिंक चुनें।',
  },
  support: {
    title: 'मदद चाहिए? सपोर्ट से संपर्क करें',
    desc: 'हम आपके लिए पेज सेटअप कर सकते हैं, वेरिफ़ाइड बैज हेतु मैनुअल सत्यापन में मदद कर सकते हैं, या कस्टम लिंक, लाइसेंस/UPPC बदलाव और लिस्टिंग हटाने में सहायता कर सकते हैं।',
    waBtn: 'WhatsApp सपोर्ट',
    emailBtn: 'ईमेल सपोर्ट',
  },
  map: {
    locating: 'लोकेशन ढूँढी जा रही है…',
    useMyLocation: 'मेरी लोकेशन इस्तेमाल करें',
    searching: 'खोजा जा रहा है…',
    findAddress: 'नक्शे पर पता खोजें',
    clearPin: 'पिन हटाएँ',
    openGmaps: 'Google Maps में खोलें',
    mapAria: 'इंटरैक्टिव फ़ार्मेसी लोकेशन नक्शा',
    clickToPin: 'सटीक फ़ार्मेसी लोकेशन पिन करने के लिए नक्शे पर कहीं भी क्लिक करें।',
    pinned: 'पिन किया गया:',
    dragHint: '(बदलने के लिए पिन खींचें)',
    noGeo: 'इस ब्राउज़र में लोकेशन सुविधा उपलब्ध नहीं है।',
    geoError: 'वर्तमान लोकेशन नहीं मिल सकी। अनुमति दें या नक्शे पर क्लिक करें।',
    enterAddressFirst: 'पहले ऊपर अपना पता, शहर या पिनकोड दर्ज करें।',
    noMatch: 'सटीक परिणाम नहीं मिला। नक्शे पर मैनुअल रूप से पिन लगाएँ।',
    searchError: 'मैप खोज अभी उपलब्ध नहीं है। पिन लगाने के लिए सीधे नक्शे पर क्लिक करें।',
  },
  dispute: {
    back: 'वापस',
    title: 'इस लिस्टिंग पर आपत्ति दर्ज करें',
    sub: 'अपने ड्रग लाइसेंस, फ़ार्मासिस्ट विवरण के अनधिकृत उपयोग या गलत लिस्टिंग की रिपोर्ट करें।',
    listing: 'लिस्टिंग:',
    license: 'लाइसेंस:',
    submittedPrefix: 'आपत्ति दर्ज कर ली गई है। हम इसकी समीक्षा करेंगे और यहाँ संपर्क करेंगे:',
    returnToListing: 'लिस्टिंग पर वापस जाएँ',
    reason: 'कारण',
    reasons: {
      usingMyLicense: 'मेरे लाइसेंस का उपयोग',
      wrongPharmacist: 'गलत फ़ार्मासिस्ट',
      fakeListing: 'नकली लिस्टिंग',
      other: 'अन्य',
    },
    licenseLabel: 'ड्रग लाइसेंस नंबर (वैकल्पिक)',
    contactLabel: 'आपका फ़ोन या ईमेल',
    contactPh: '9876543210 या name@example.com',
    detailsLabel: 'विवरण',
    detailsPh: 'समस्या का संक्षिप्त विवरण लिखें',
    sending: 'भेजा जा रहा है…',
    submit: 'आपत्ति सबमिट करें',
    waUs: 'WhatsApp करें',
    emailUs: 'ईमेल करें',
  },
  delist: {
    back: 'डैशबोर्ड पर वापस',
    title: (u) => (u.trim() ? `“${u}” को हटाएँ?` : 'इस लिस्टिंग को हटाएँ?'),
    sub: 'इससे आपकी सार्वजनिक लिस्टिंग हट जाएगी और संबंधित Google Sheet स्थायी रूप से डिलीट हो जाएगी।',
    warn1: 'आपका पब्लिक लिंक 1–2 मिनट में काम करना बंद कर देगा।',
    warn2Prefix: 'डायरेक्टरी में आपकी लिस्टिंग की स्थिति यह हो जाएगी:',
    warn2Bold: 'हटाई गई (delisted)',
    warn3: 'आपकी Google Sheet आपके Google Drive से स्थायी रूप से डिलीट हो जाएगी।',
    confirmLabel: 'मैं समझता/समझती हूँ कि मेरी Google Sheet स्थायी रूप से डिलीट हो जाएगी।',
    delisting: 'हटाया जा रहा है…',
    confirmBtn: 'स्थायी रूप से हटाएँ',
    cancel: 'रद्द करें',
  },
  msg: {
    draftRestored: 'आपका बिना सहेजा ड्राफ़्ट वापस लोड कर दिया गया है।',
    draftRestoredPhoto: 'आपका बिना सहेजा ड्राफ़्ट वापस लोड हो गया है। ज़रूरत हो तो फ़ार्मासिस्ट फ़ोटो फिर से जोड़ें।',
    welcomeBack: 'वापस स्वागत है। आपकी फ़ार्मेसी लिस्टिंग लोड हो गई है।',
    fillToPublish: 'अपना पेज और QR कोड बनाने के लिए फ़ार्मेसी विवरण भरें और सहेजें और प्रकाशित करें पर क्लिक करें।',
    sessionExpired: 'आपका सत्र समाप्त हो गया है। जारी रखने के लिए कृपया फिर से साइन इन करें — आपका ड्राफ़्ट इस डिवाइस पर सुरक्षित है।',
    signInRequired: 'अपने फ़ार्मेसी डैशबोर्ड तक पहुँचने के लिए कृपया साइन इन करें।',
    draftSaved: 'ड्राफ़्ट सहेजा गया। आप बाकी चरण कभी भी पूरा कर प्रकाशित कर सकते हैं।',
    draftSavedLocalOnly: 'ड्राफ़्ट इस ब्राउज़र में सहेजा गया। अभी Google Drive से सिंक नहीं हो सका।',
    draftSaveFailed: 'अभी ड्राफ़्ट सहेजा नहीं जा सका। कृपया फिर से प्रयास करें।',
    publishedClaimed: 'विवरण सहेजा गया। आपकी वेबसाइट और QR कोड तैयार हो रहे हैं — इसमें आमतौर पर 1–3 मिनट लगते हैं।',
    publishedLive: 'प्रकाशित हो गया। आपका QR कोड और सार्वजनिक मूल्य सूची अब लाइव हैं।',
    publishedNewLive: 'पेज बनकर प्रकाशित हो गया। फ़ार्मासिस्ट मोबाइल नंबर सत्यापित है। आपका QR कोड और मूल्य सूची अब लाइव हैं।',
    verifyWaitErr: 'प्रकाशित करने से पहले फ़ार्मासिस्ट मोबाइल सत्यापन आवश्यक है। WhatsApp पुष्टि की प्रतीक्षा करें और फिर स्थिति जाँचें पर क्लिक करें।',
    verifyCheckErr: 'फ़ार्मासिस्ट मोबाइल सत्यापन की पुष्टि नहीं हो सकी। कृपया थोड़ी देर में फिर प्रयास करें।',
    verifyStartErr: 'प्रकाशित करने से पहले कृपया WhatsApp द्वारा फ़ार्मासिस्ट मोबाइल सत्यापन पूरा करें।',
    invalidSlug: '3–40 अक्षर, अंक या हाइफ़न का उपयोग करें (जैसे: sharma-medical)।',
    photoUpdated: 'फ़ोटो अपडेट हुई। बदलाव लागू करने के लिए सहेजें और प्रकाशित करें पर क्लिक करें।',
    photoErr: 'कृपया छोटी या स्पष्ट छवि चुनें।',
    fileEmpty: 'यह फ़ाइल खाली प्रतीत होती है।',
    fileReadErr: 'यह फ़ाइल पढ़ी नहीं जा सकी। कृपया दूसरी Excel, CSV या इमेज फ़ाइल आज़माएँ।',
    noValidRows: 'कोई मान्य दवा पंक्ति नहीं मिली।',
    noClearLines: 'उस फ़ोटो में दवा के स्पष्ट नाम नहीं मिले। अधिक साफ़ और उजली फ़ोटो का प्रयास करें।',
    addedMedicines: (n) => `${n} दवाएँ जोड़ी गईं। लाइव पेज अपडेट करने के लिए सहेजें और प्रकाशित करें पर क्लिक करें।`,
    addedScanned: (n) => `${n} स्कैन किए गए आइटम जोड़े गए। लाइव पेज अपडेट करने के लिए सहेजें और प्रकाशित करें पर क्लिक करें।`,
    foundRows: (n) => `${n} पंक्तियाँ मिलीं। नीचे कॉलम मिलान की पुष्टि कर आयात करें।`,
    scannedItems: (n) => `${n} आइटम स्कैन हुए। जोड़ने से पहले मूल्य ध्यान से जाँच लें।`,
    linkLive: (url) => `आपका कस्टम लिंक लाइव है: ${url}`,
    linkSaved: 'लिंक सहेजा गया। यह कुछ ही मिनटों में लाइव होगा।',
    publicVisible: 'आपकी लिस्टिंग अब सार्वजनिक रूप से दिखाई दे रही है।',
    publicBlocked: 'आपके Google Workspace एडमिन द्वारा पब्लिक शेयरिंग ब्लॉक है। कृपया व्यक्तिगत Gmail खाते से प्रयास करें।',
    resetOk: 'नया फ़ार्मेसी सेटअप बन गया है। अपना विवरण भरें और नया लिंक चुनें।',
    resetErr: 'अभी सेटअप रीसेट नहीं हो सका। कृपया फिर प्रयास करें।',
    saveErr: 'अभी बदलाव सहेजे नहीं जा सके। कृपया थोड़ी देर में फिर प्रयास करें।',
    signInErr: 'Google से साइन इन नहीं हो सका। कृपया फिर प्रयास करें।',
  },
};

export function getAppCopy(lang: Lang): AppCopy {
  return lang === 'hi' ? HI : EN;
}

const SERVER_MSG_HI: Array<[RegExp, string | ((m: RegExpMatchArray) => string)]> = [
  [/^That name is already taken\. Try another one\.$/i, 'यह नाम पहले से उपयोग में है। कोई दूसरा नाम आज़माएँ।'],
  [/^This Google account already has an active pharmacy listing \(([^)]+)\)\./i, (m) => `इस Google खाते से पहले से एक सक्रिय फ़ार्मेसी लिस्टिंग (${m[1]}) जुड़ी है। बदलाव या हटाने के लिए सपोर्ट से संपर्क करें।`],
  [/^(?:This|These)\s+(.+?)\s+(?:is|are)\s+already registered with another active listing\./i, (m) => {
    const hiFields = m[1]
      .replace(/drug license number/gi, 'ड्रग लाइसेंस संख्या')
      .replace(/pharmacist registration number/gi, 'फ़ार्मासिस्ट पंजीकरण संख्या')
      .replace(/verified mobile number/gi, 'सत्यापित मोबाइल नंबर')
      .replace(/\s+and\s+/gi, ' और ');
    return `यह ${hiFields} पहले से किसी अन्य सक्रिय लिस्टिंग पर दर्ज है। कृपया दूसरा मान उपयोग करें, या यदि यह आपकी फ़ार्मेसी है तो आपत्ति दर्ज करें और सपोर्ट से संपर्क करें।`;
  }],
  [/^Already registered on another active listing:\s*([^.]+)\./i, (m) => {
    const hiFields = m[1]
      .replace(/drug license number/gi, 'ड्रग लाइसेंस संख्या')
      .replace(/pharmacist registration number/gi, 'फ़ार्मासिस्ट पंजीकरण संख्या')
      .replace(/verified mobile number/gi, 'सत्यापित मोबाइल नंबर');
    return `यह ${hiFields} पहले से किसी अन्य सक्रिय लिस्टिंग पर दर्ज है। कृपया दूसरा मान उपयोग करें, या यदि यह आपकी फ़ार्मेसी है तो आपत्ति दर्ज करें और सपोर्ट से संपर्क करें।`;
  }],
  [/^This mobile number is already used on another active listing\./i, 'यह मोबाइल नंबर पहले से किसी अन्य सक्रिय लिस्टिंग में उपयोग किया जा चुका है। यदि यह आपकी फ़ार्मेसी है तो सपोर्ट से संपर्क करें।'],
  [/^This license (or pharmacist registration )?is already registered on another account\./i, 'यह लाइसेंस या फ़ार्मासिस्ट पंजीकरण पहले से किसी अन्य खाते पर दर्ज है। यदि यह आपकी फ़ार्मेसी है तो सपोर्ट से संपर्क करें।'],
  [/^Registration is (temporarily )?busy right now\.|^Registration is temporarily busy\./i, 'पंजीकरण अभी व्यस्त है। कृपया एक मिनट बाद फिर प्रयास करें।'],
  [/^Service is busy right now\./i, 'सेवा अभी व्यस्त है। कृपया एक मिनट बाद फिर प्रयास करें।'],
  [/^Please try again later\.$/i, 'कृपया बाद में फिर प्रयास करें।'],
  [/^Could not claim this name\./i, 'यह नाम सुरक्षित नहीं किया जा सका। कृपया थोड़ी देर में फिर प्रयास करें।'],
  [/^Use 3[–-]40 letters, numbers, or hyphens/i, '3–40 अक्षर, अंक या हाइफ़न का उपयोग करें (जैसे: sharma-medical)।'],
  [/^Please sign in with Google again/i, 'कृपया पहले Google से फिर से साइन इन करें।'],
  [/^Sign in with Google to manage your pharmacy link\./i, 'अपना फ़ार्मेसी लिंक प्रबंधित करने के लिए Google से साइन इन करें।'],
  [/^Unauthorized: you can only manage a link for your own pharmacy sheet\./i, 'अनधिकृत: आप केवल अपनी फ़ार्मेसी शीट का लिंक प्रबंधित कर सकते हैं।'],
  [/^Custom web addresses are not enabled yet\./i, 'कस्टम वेब पता अभी सक्षम नहीं है।'],
  [/^Invalid sheet identifier\./i, 'अमान्य शीट पहचानकर्ता।'],
  [/^No active listing found for this pharmacy\./i, 'इस फ़ार्मेसी के लिए कोई सक्रिय लिस्टिंग नहीं मिली।'],
  [/^This listing is suspended by the administrator/i, 'यह लिस्टिंग व्यवस्थापक द्वारा निलंबित है और स्वयं हटाई नहीं जा सकती।'],
  [/^Enter your phone number or email\.$/i, 'अपना फ़ोन नंबर या ईमेल दर्ज करें।'],
  [/^Please provide your phone number or email/i, 'कृपया अपना फ़ोन नंबर या ईमेल दर्ज करें ताकि हम आपसे संपर्क कर सकें।'],
  [/^Use our WhatsApp or email below to submit a dispute\./i, 'आपत्ति दर्ज करने के लिए नीचे WhatsApp या ईमेल का उपयोग करें।'],
  [/^Could not submit dispute right now\./i, 'अभी आपत्ति दर्ज नहीं की जा सकी। कृपया बाद में फिर प्रयास करें।'],
  [/^Could not reach the portal right now\./i, 'अभी पोर्टल से संपर्क नहीं हो पा रहा है। कृपया सीधे संपर्क करें।'],
  [/^Could not delist your listing right now\./i, 'अभी आपकी लिस्टिंग हटाई नहीं जा सकी। कृपया बाद में फिर प्रयास करें।'],
  [/^Your custom link is locked after setup/i, 'आपका QR पोस्टर सुरक्षित रखने के लिए सेटअप के बाद कस्टम लिंक लॉक है। बदलाव के लिए WhatsApp या ईमेल से सपोर्ट से संपर्क करें।'],
  [/^This pharmacy listing is unavailable or not active\.$/i, 'यह फ़ार्मेसी लिस्टिंग उपलब्ध नहीं है या सक्रिय नहीं है।'],
  [/^This pharmacy price list is temporarily unavailable\./i, 'यह फ़ार्मेसी मूल्य सूची अस्थायी रूप से उपलब्ध नहीं है। कृपया थोड़ी देर में फिर प्रयास करें।'],
  [/^This page is busy right now\./i, 'यह पेज अभी व्यस्त है। कृपया कुछ सेकंड बाद रीफ़्रेश करें।'],
  [/^This pharmacy listing is temporarily suspended\.$/i, 'यह फ़ार्मेसी लिस्टिंग अस्थायी रूप से निलंबित है।'],
  [/^This pharmacy listing has been delisted\.$/i, 'यह फ़ार्मेसी लिस्टिंग हटा दी गई है।'],
  [/^This listing has been delisted\.$/i, 'यह लिस्टिंग हटा दी गई है।'],
  [/^Subscription renewal pending/i, 'सदस्यता नवीनीकरण लंबित है — नवीनीकरण तक इस लिस्टिंग के कुछ विवरण छिपे हैं।'],
  [/^Subscription renewal is overdue\./i, 'सदस्यता नवीनीकरण लंबित है। सहेजना और प्रकाशित करना रोका गया है और कुछ सार्वजनिक विवरण छिपे हैं।'],
  [/^Your listing is currently suspended\./i, 'आपकी लिस्टिंग अभी निलंबित है। पुनः सक्रिय होने तक बदलाव बंद हैं।'],
  [/^Updates are currently disabled for this listing\.$/i, 'इस लिस्टिंग के लिए अभी अपडेट बंद हैं।'],
  [/^Sign-in is not configured for this deployment\.$/i, 'इस डिप्लॉयमेंट के लिए साइन-इन कॉन्फ़िगर नहीं है।'],
  [/^Please upload a clear photo or screenshot of Form 20 \/ 21/i, 'कृपया Form 20 / 21 की स्पष्ट फ़ोटो या स्क्रीनशॉट (JPG, PNG या WebP) अपलोड करें।'],
  [/^Could not read text from this image\./i, 'इस छवि से टेक्स्ट पढ़ा नहीं जा सका। कृपया साफ़ और अच्छी रोशनी वाली फ़ोटो आज़माएँ।'],
  [/^Your listing has been marked as delisted\. Please delete your Google Sheet manually/i, 'आपकी लिस्टिंग को हटाया गया चिह्नित कर दिया गया है। यदि Google Sheet अभी भी दिखे तो उसे Drive से मैन्युअल रूप से हटाएँ।'],
  [/^Your listing has been marked as delisted and your Google Sheet has been deleted\./i, 'आपकी लिस्टिंग हटा दी गई है और आपकी Google Sheet भी हटा दी गई है। आपका सार्वजनिक लिंक 1–2 मिनट में बंद हो जाएगा।'],
  [/^Your session expired\./i, 'आपका सत्र समाप्त हो गया है। जारी रखने के लिए कृपया फिर से साइन इन करें — आपका ड्राफ़्ट इस डिवाइस पर सुरक्षित है।'],
  [/^Your organization account restricts public sharing\./i, 'आपका संगठन खाता सार्वजनिक शेयरिंग को रोकता है। कृपया व्यक्तिगत Gmail खाते से साइन इन करें।'],
  [/^Permission was denied\./i, 'अनुमति अस्वीकृत हुई। कृपया साइन आउट करके फिर से साइन इन करें और अनुमति दें।'],
  [/^Your saved listing could not be found\./i, 'आपकी सहेजी गई लिस्टिंग नहीं मिली। कृपया साइन आउट करके फिर से साइन इन करें।'],
  [/^Restored your unsaved draft\.$/i, 'आपका बिना सहेजा ड्राफ़्ट पुनर्स्थापित किया गया।'],
  [/^Restored your unsaved draft/i, 'आपका बिना सहेजा ड्राफ़्ट पुनर्स्थापित किया गया (कृपया फ़ोटो फिर से अपलोड करें)।'],
  [/^Draft saved in this browser \(photo skipped/i, 'ड्राफ़्ट इस ब्राउज़र में सहेजा गया (स्टोरेज सीमा के कारण फ़ोटो छोड़ी गई)।'],
  [/^Draft saved in this browser\./i, 'ड्राफ़्ट इस ब्राउज़र में सहेजा गया। तैयार होने पर साइन इन कर सहेजें और प्रकाशित करें।'],
  [/^Draft saved/i, 'ड्राफ़्ट सहेजा गया।'],
  [/^Your custom link is locked after setup/i, 'आपका कस्टम लिंक QR पोस्टर की सुरक्षा के लिए सेटअप के बाद लॉक है। बदलाव के लिए WhatsApp या ईमेल से संपर्क करें।'],
  [/^Use 3–40 letters, numbers, or hyphens/i, '3–40 अक्षर, अंक या हाइफ़न का उपयोग करें (जैसे: sharma-medical)।'],
  [/^Failed to save template\.$/i, 'टेम्पलेट सहेजा नहीं जा सका।'],
  [/^The service is busy right now\./i, 'सेवा अभी व्यस्त है। कृपया थोड़ी देर में फिर प्रयास करें।'],
  [/^Welcome back/i, 'वापसी पर स्वागत है।'],
  [/^Link copied/i, 'लिंक कॉपी किया गया।'],
];

export function localizeServerMessage(msg: string, lang: Lang): string {
  if (!msg || lang !== 'hi') return msg;
  const trimmed = msg.trim();
  for (const [re, out] of SERVER_MSG_HI) {
    const match = trimmed.match(re);
    if (match) return typeof out === 'function' ? out(match) : out;
  }
  return msg;
}
