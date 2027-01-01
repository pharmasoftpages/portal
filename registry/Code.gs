/**
 * UPFSDA Pharmacy Portal — Google Apps Script Web App
 *
 * ACTIVE ROLE (docs/ARCHITECTURE.md):
 *   Serves the temporary hour-1 `TempIndex` tab so brand-new/delisted pharmacies resolve
 *   via public Google `gviz` reads without ever hitting the Worker/D1 on unknown slugs.
 *   Actions (authenticated via Script Property `TEMP_SHEET_SECRET`):
 *     - `temp_append`: appends [username, sheetId, status, createdAt, changeId]
 *     - `temp_clear` : batch-removes rows where changeId <= maxChangeId after ACK
 *
 * LEGACY / FALLBACK ROLE:
 *   Full-sheet `Registry` / `Disputes` handlers (`claim`, `delist`, `dispute`) remain
 *   hardened below (network calls & email run OUTSIDE LockService) in case Apps Script
 *   is ever used standalone without the Worker.
 *
 * Optional Script Properties:
 *   - TEMP_SHEET_SECRET : shared secret matching Worker env `TEMP_SHEET_SECRET`
 *   - ADMIN_EMAIL       : email for dispute notifications
 *   - GITHUB_TOKEN      : (fallback only) fine-grained PAT with `actions: write`
 *   - GITHUB_REPO       : e.g. pharmasoftpages/portal
 *   - GITHUB_WORKFLOW   : e.g. deploy.yml
 *   - GITHUB_REF        : e.g. main
 */
var STATUS_OPTIONS = ['active', 'overdue', 'suspended', 'reset', 'delisted'];
var SYNC_DEBOUNCE_MS = 60 * 1000;
var SYNC_TIMER_FLAG = 'SYNC_TIMER_SET';
var SYNC_HANDLER_NAME = 'runRegistrySync';
var EDIT_HANDLER_NAME = 'onRegistryEdit';

function doGet() {
  var sheet = ensureRegistrySheet();
  var props = PropertiesService.getScriptProperties();
  return jsonResponse({
    ok: true,
    service: 'upfsda-registry',
    rows: Math.max(0, sheet.getLastRow() - 1),
    syncConfigured: Boolean(props.getProperty('GITHUB_TOKEN')),
    syncPending: props.getProperty(SYNC_TIMER_FLAG) === '1',
  });
}

function setupTriggers() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === EDIT_HANDLER_NAME) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger(EDIT_HANDLER_NAME).forSpreadsheet(ss).onEdit().create();
}

function onRegistryEdit(e) {
  if (!e || !e.range) return;
  var sheet = e.range.getSheet();
  if (sheet.getName() !== 'Registry') return;
  // Ignore header row edits and columns outside A:D
  if (e.range.getLastRow() < 2) return;
  if (e.range.getColumn() > 4) return;
  scheduleRegistrySync(false);

  // Notify owner by email when admin changes a single row's Status dropdown (col D)
  if (e.range.getColumn() === 4 && e.range.getNumRows() === 1) {
    var rowIdx = e.range.getRow();
    var rowVals = sheet.getRange(rowIdx, 1, 1, 6).getValues()[0];
    var username = String(rowVals[0] || '').trim();
    var status = String(rowVals[3] || '').trim().toLowerCase();
    var ownerEmail = String(rowVals[5] || '').trim();
    if (username && ownerEmail && status) {
      sendPortalEmail_(
        ownerEmail,
        'UPFSDA Pharmacy Portal status update / स्थिति अपडेट: ' + username,
        'English:\n' +
          'Your pharmacy listing "' + username + '" status has been updated to: ' + status.toUpperCase() + '.\n' +
          'Changes go live within 1-2 minutes.\n\n' +
          'हिन्दी:\n' +
          'आपकी फ़ार्मेसी लिस्टिंग "' + username + '" की स्थिति बदलकर ' + status.toUpperCase() + ' कर दी गई है।\n' +
          'ये बदलाव 1-2 मिनट में लाइव हो जाएंगे।'
      );
    }
  }
}

function scheduleRegistrySync(hasLock) {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('GITHUB_TOKEN')) return false;

  var lock = null;
  if (!hasLock) {
    lock = LockService.getScriptLock();
    if (!lock.tryLock(3000)) return false;
  }
  try {
    if (props.getProperty(SYNC_TIMER_FLAG) === '1') {
      return false;
    }
    // Remove any stale one-shot sync triggers before creating a fresh one
    clearSyncTriggers_();
    ScriptApp.newTrigger(SYNC_HANDLER_NAME).timeBased().after(SYNC_DEBOUNCE_MS).create();
    props.setProperty(SYNC_TIMER_FLAG, '1');
    return true;
  } catch (err) {
    // Never fail a valid pharmacy registration if trigger permission/quota fails
    return false;
  } finally {
    if (lock) lock.releaseLock();
  }
}

function runRegistrySync() {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    props.deleteProperty(SYNC_TIMER_FLAG);
    clearSyncTriggers_();
  } finally {
    lock.releaseLock();
  }
  return dispatchFallbackGitHubBuild_();
}

function clearSyncTriggers_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === SYNC_HANDLER_NAME) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

function dispatchFallbackGitHubBuild_() {
  var props = PropertiesService.getScriptProperties();
  var token = String(props.getProperty('GITHUB_TOKEN') || '').trim();
  if (!token) return false;

  var repo = String(props.getProperty('GITHUB_REPO') || 'pharmasoftpages/portal').trim();
  var workflow = String(props.getProperty('GITHUB_WORKFLOW') || 'deploy.yml').trim();
  var ref = String(props.getProperty('GITHUB_REF') || 'main').trim();
  var url = 'https://api.github.com/repos/' + repo + '/actions/workflows/' + encodeURIComponent(workflow) + '/dispatches';

  try {
    var res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      payload: JSON.stringify({ ref: ref }),
      muteHttpExceptions: true,
    });
    return res.getResponseCode() === 204;
  } catch (err) {
    return false;
  }
}

function setupDropdowns() {
  var sheet = ensureRegistrySheet();
  var maxRows = Math.max(sheet.getMaxRows(), 1000);
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUS_OPTIONS, true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, 4, maxRows - 1, 1).setDataValidation(rule);

  var lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    var statusRange = sheet.getRange(2, 4, lastRow - 1, 1);
    var values = statusRange.getValues();
    var updated = false;
    for (var i = 0; i < values.length; i++) {
      if (!String(values[i][0] || '').trim()) {
        values[i][0] = 'active';
        updated = true;
      }
    }
    if (updated) statusRange.setValues(values);
  }
}

function ensureTempIndexSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('TempIndex');
  if (!sheet) {
    sheet = ss.insertSheet('TempIndex');
    sheet.appendRow(['username', 'sheetId', 'status', 'createdAt', 'changeId']);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(['username', 'sheetId', 'status', 'createdAt', 'changeId']);
  }
  return sheet;
}

function verifyTempSecret_(provided) {
  var expected = String(PropertiesService.getScriptProperties().getProperty('TEMP_SHEET_SECRET') || '').trim();
  if (!expected) return false;
  var actual = String(provided || '').trim();
  if (actual.length !== expected.length) return false;
  var diff = 0;
  for (var i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function handleTempAppend_(body) {
  if (!verifyTempSecret_(body.secret)) {
    return jsonResponse({ ok: false, error: 'Forbidden' });
  }
  var username = String(body.username || '').toLowerCase().trim();
  var sheetId = String(body.sheetId || '').trim();
  var status = String(body.status || 'active').toLowerCase().trim() || 'active';
  var createdAt = String(body.createdAt || new Date().toISOString());
  var changeId = Number(body.changeId || 0);
  if (!username) {
    return jsonResponse({ ok: false, error: 'Missing username' });
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return jsonResponse({ ok: false, error: 'Temp sheet is busy' });
  }
  try {
    var sheet = ensureTempIndexSheet_();
    sheet.appendRow([username, sheetId, status, createdAt, changeId]);
    return jsonResponse({ ok: true, username: username, changeId: changeId });
  } finally {
    lock.releaseLock();
  }
}

function handleTempClear_(body) {
  if (!verifyTempSecret_(body.secret)) {
    return jsonResponse({ ok: false, error: 'Forbidden' });
  }
  var maxChangeId = Number(body.maxChangeId || 0);
  if (!isFinite(maxChangeId) || maxChangeId <= 0) {
    return jsonResponse({ ok: false, error: 'Invalid maxChangeId' });
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return jsonResponse({ ok: false, error: 'Temp sheet is busy' });
  }
  try {
    var sheet = ensureTempIndexSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return jsonResponse({ ok: true, cleared: 0, remaining: 0 });
    }
    var values = sheet.getDataRange().getValues();
    var header = values[0];
    var kept = [header];
    var cleared = 0;
    for (var i = 1; i < values.length; i++) {
      var rowChangeId = Number(values[i][4] || 0);
      if (rowChangeId > 0 && rowChangeId <= maxChangeId) {
        cleared += 1;
      } else {
        kept.push(values[i]);
      }
    }
    if (cleared > 0) {
      if (typeof sheet.clearContents === 'function') {
        sheet.clearContents();
      }
      sheet.getRange(1, 1, kept.length, header.length).setValues(kept);
    }
    return jsonResponse({ ok: true, cleared: cleared, remaining: kept.length - 1 });
  } finally {
    lock.releaseLock();
  }
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Invalid request body.' });
  }
  var action = String(body.action || 'claim').toLowerCase().trim();

  // Fast TempIndex handlers (used by Worker for hour-1 live lookup; short lock only)
  if (action === 'temp_append') {
    return handleTempAppend_(body);
  }
  if (action === 'temp_clear') {
    return handleTempClear_(body);
  }

  // Fallback/legacy full-sheet actions below: run ALL slow HTTP calls BEFORE acquiring lock.
  var sheetId = String(body.sheetId || '').trim();
  var accessToken = String(body.accessToken || '').trim();
  var pendingEmail = null;

  if (action === 'dispute') {
    var dReason = String(body.reason || 'Dispute').trim().slice(0, 80);
    var dUsername = String(body.username || '').trim().slice(0, 60);
    var dTargetSheet = String(body.sheetId || '').trim().slice(0, 120);
    var dContact = String(body.reporterContact || '').trim().slice(0, 120);
    var dNote = String(body.note || '').trim().slice(0, 500);
    var dLicHash = hashComplianceValue_(String(body.licenseNumber || body.licenseHash || ''));
    if (!dContact) {
      return jsonResponse({ ok: false, error: 'Please provide your phone number or email so we can contact you.' });
    }
    var disputeLock = LockService.getScriptLock();
    if (!disputeLock.tryLock(5000)) {
      return jsonResponse({ ok: false, error: 'Please try again in a minute.' });
    }
    try {
      logDispute_('user_dispute', dReason, dUsername, dTargetSheet, dLicHash, dContact, dNote);
    } finally {
      disputeLock.releaseLock();
    }
    notifyAdminDispute_('user_dispute', dReason, dUsername, dTargetSheet, dContact, dNote);
    return jsonResponse({ ok: true, submitted: true });
  }

  if (!/^[a-zA-Z0-9-_]{15,}$/.test(sheetId)) {
    return jsonResponse({ ok: false, error: 'Invalid sheet identifier.' });
  }
  if (!accessToken) {
    return jsonResponse({ ok: false, error: 'Sign in with Google to manage your pharmacy link.' });
  }

  // Run slow Google API calls OUTSIDE the global lock so concurrent signups never stall each other
  if (!verifySheetOwnership(sheetId, accessToken)) {
    return jsonResponse({ ok: false, error: 'Unauthorized: you can only manage a link for your own pharmacy sheet.' });
  }
  var identity = action === 'delist' ? { ownerHash: '', email: '' } : getCallerIdentity_(accessToken);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    return jsonResponse({ ok: false, error: 'Registration is busy right now. Please try again in a minute.' });
  }

  var responsePayload = null;
  var delistSheetPending = false;
  var delistResultMeta = null;

  try {
    if (action === 'delist') {
      var delistSheet = ensureRegistrySheet();
      var delistValues = delistSheet.getDataRange().getValues();
      for (var d = 1; d < delistValues.length; d++) {
        var dUser = String(delistValues[d][0] || '').toLowerCase().trim();
        var dSheet = String(delistValues[d][1] || '').trim();
        var dStatus = String(delistValues[d][3] || 'active').toLowerCase().trim() || 'active';
        var dOwnerHash = String(delistValues[d][4] || '').trim();
        var dEmail = String(delistValues[d][5] || '').trim();
        if (dSheet === sheetId) {
          if (dStatus === 'suspended') {
            return jsonResponse({ ok: false, error: 'This listing is suspended by the administrator and cannot be self-deleted.' });
          }
          delistSheet.getRange(d + 1, 1, 1, 6).setValues([[dUser, '', new Date().toISOString(), 'delisted', dOwnerHash, dEmail]]);
          scheduleRegistrySync(true);
          delistSheetPending = true;
          delistResultMeta = { dUser: dUser, dEmail: dEmail };
          break;
        }
      }
      if (!delistSheetPending) {
        return jsonResponse({ ok: false, error: 'No active listing found for this pharmacy.' });
      }
    } else {
      var username = String(body.username || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);

      if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(username)) {
        return jsonResponse({ ok: false, error: 'Use 3-40 letters, numbers, or hyphens.' });
      }

      var callerOwnerHash = identity.ownerHash;
      var callerEmail = identity.email;
      var incomingLicenseHash = normalizeHashOrRaw_(body.licenseHash, body.licenseNumber);
      var incomingPharmRegHash = normalizeHashOrRaw_(body.pharmacistRegHash, body.pharmacistRegNo);
      var incomingPhoneHash = normalizeHashOrRaw_(body.phoneHash, body.phone);
      var autoSlug = buildAutoSlug_(sheetId);
      var sheet = ensureRegistrySheet();
      var values = sheet.getDataRange().getValues();
      var existingRowIndex = -1;
      var existingRow = null;

      // 1. Check duplicate owner account, license, pharmacist registration, and verified mobile number
      for (var j = 1; j < values.length; j++) {
        var rUser = String(values[j][0] || '').toLowerCase().trim();
        var rSheet = String(values[j][1] || '').trim();
        var rStatus = String(values[j][3] || 'active').toLowerCase().trim() || 'active';
        var rOwnerHash = String(values[j][4] || '').trim();
        var rLicHash = String(values[j][6] || '').trim();
        var rPharmHash = String(values[j][7] || '').trim();
        var rPhoneHash = String(values[j][9] || '').trim();

        if (rSheet === sheetId) {
          existingRowIndex = j;
          existingRow = values[j];
          continue;
        }
        if (rStatus === 'delisted' || rStatus === 'reset') continue;

        var sameOwner = Boolean(callerOwnerHash && rOwnerHash && callerOwnerHash === rOwnerHash);
        if (sameOwner) {
          return jsonResponse({
            ok: false,
            error: 'This Google account already has an active pharmacy listing (' + rUser + '). Contact support to update or remove it.',
          });
        }

        var licCollision = Boolean(incomingLicenseHash && rLicHash && incomingLicenseHash === rLicHash);
        var pharmCollision = Boolean(incomingPharmRegHash && rPharmHash && incomingPharmRegHash === rPharmHash);
        var phoneCollision = Boolean(incomingPhoneHash && rPhoneHash && incomingPhoneHash === rPhoneHash);
        if (licCollision || pharmCollision || phoneCollision) {
          var collisionFields = [];
          if (licCollision) collisionFields.push('drug license number');
          if (pharmCollision) collisionFields.push('pharmacist registration number');
          if (phoneCollision) collisionFields.push('verified mobile number');
          var fieldSummary =
            collisionFields.length === 1
              ? collisionFields[0]
              : collisionFields.length === 2
                ? collisionFields[0] + ' and ' + collisionFields[1]
                : collisionFields.slice(0, -1).join(', ') + ', and ' + collisionFields[collisionFields.length - 1];
          var collisionReason = 'Duplicate ' + fieldSummary;
          var collisionHash = licCollision ? incomingLicenseHash : pharmCollision ? incomingPharmRegHash : incomingPhoneHash;
          logDispute_('duplicate_collision', collisionReason, rUser, rSheet, collisionHash, callerEmail, 'Blocked automatic duplicate claim');
          pendingEmail = {
            admin: true,
            type: 'duplicate_collision',
            reason: collisionReason,
            username: rUser,
            sheetId: rSheet,
            contact: callerEmail,
            note: 'Blocked duplicate claim on new sheetId ' + sheetId,
          };
          responsePayload = {
            ok: false,
            duplicateCollision: true,
            collisionFields: collisionFields,
            error:
              (collisionFields.length === 1 ? 'This ' : 'These ') +
              fieldSummary +
              (collisionFields.length === 1 ? ' is' : ' are') +
              ' already registered with another active listing. Please use ' +
              (collisionFields.length === 1 ? 'a different one' : 'different values') +
              ', or file a dispute and contact support if this is your pharmacy.',
          };
          break;
        }
      }

      if (!responsePayload) {
        var effectiveUsername = username;

        for (var i = 1; i < values.length; i++) {
          var existingUser = String(values[i][0] || '').toLowerCase().trim();
          var existingSheet = String(values[i][1] || '').trim();
          var existingStatus = String(values[i][3] || 'active').toLowerCase().trim() || 'active';
          var existingOwnerHash = String(values[i][4] || '').trim();
          var existingEmail = String(values[i][5] || '').trim();
          var existingLicHash = String(values[i][6] || '').trim();
          var existingPharmHash = String(values[i][7] || '').trim();
          var existingVerState = normalizeVerificationState_(values[i][8]);
          var existingPhoneHash = String(values[i][9] || '').trim();

          if (existingUser === effectiveUsername && existingSheet !== sheetId) {
            if (callerOwnerHash && existingOwnerHash && callerOwnerHash === existingOwnerHash) {
              var reclaimedEmail = callerEmail || existingEmail;
              var reclaimedStatus = existingStatus === 'delisted' ? 'active' : existingStatus;
              var reclaimedLic = incomingLicenseHash || existingLicHash;
              var reclaimedPharm = incomingPharmRegHash || existingPharmHash;
              var reclaimedPhone = incomingPhoneHash || existingPhoneHash;
              sheet.getRange(i + 1, 1, 1, 10).setValues([[effectiveUsername, sheetId, new Date().toISOString(), reclaimedStatus, callerOwnerHash, reclaimedEmail, reclaimedLic, reclaimedPharm, existingVerState, reclaimedPhone]]);
              scheduleRegistrySync(true);
              pendingEmail = {
                to: reclaimedEmail,
                subject: 'Pharmacy link reclaimed / फ़ार्मेसी लिंक पुनः सक्रिय: ' + effectiveUsername,
                body:
                  'English:\n' +
                  'Your pharmacy link "' + effectiveUsername + '" is now linked to your new Google Sheet.\n' +
                  'Status: ' + reclaimedStatus.toUpperCase() + '\n' +
                  'Updates go live within 1-2 minutes.\n\n' +
                  'हिन्दी:\n' +
                  'आपका फ़ार्मेसी लिंक "' + effectiveUsername + '" अब आपकी नई Google Sheet से जुड़ गया है।\n' +
                  'स्थिति: ' + reclaimedStatus.toUpperCase() + '\n' +
                  'अपडेट 1-2 मिनट में लाइव हो जाएंगे।',
              };
              responsePayload = { ok: true, username: effectiveUsername, status: reclaimedStatus, verificationState: existingVerState, reclaimed: true };
              break;
            }
            responsePayload = { ok: false, error: 'That name is already taken. Try another one.' };
            break;
          }
          if (existingSheet === sheetId) {
            var nextHash = callerOwnerHash || existingOwnerHash;
            var nextEmail = callerEmail || existingEmail;
            var nextLic = incomingLicenseHash || existingLicHash;
            var nextPharm = incomingPharmRegHash || existingPharmHash;
            var nextPhone = incomingPhoneHash || existingPhoneHash;
            var nextSlug = existingVerState === 'verified' ? username : existingUser || autoSlug;
            sheet.getRange(i + 1, 1, 1, 10).setValues([[nextSlug, sheetId, new Date().toISOString(), existingStatus, nextHash, nextEmail, nextLic, nextPharm, existingVerState, nextPhone]]);
            if (existingUser !== nextSlug) {
              scheduleRegistrySync(true);
              pendingEmail = {
                to: nextEmail,
                subject: 'Pharmacy link updated / फ़ार्मेसी लिंक अपडेट: ' + nextSlug,
                body:
                  'English:\n' +
                  'Your pharmacy link has been updated to "' + nextSlug + '".\n' +
                  'Changes go live within 1-2 minutes.\n\n' +
                  'हिन्दी:\n' +
                  'आपका फ़ार्मेसी लिंक अपडेट करके "' + nextSlug + '" कर दिया गया है।\n' +
                  'ये बदलाव 1-2 मिनट में लाइव हो जाएंगे।',
              };
            }
            responsePayload = { ok: true, username: nextSlug, status: existingStatus, verificationState: existingVerState };
            break;
          }
        }
      }

      if (!responsePayload) {
        sheet.appendRow([effectiveUsername, sheetId, new Date().toISOString(), 'active', callerOwnerHash, callerEmail, incomingLicenseHash, incomingPharmRegHash, 'unverified', incomingPhoneHash]);
        scheduleRegistrySync(true);
        pendingEmail = {
          to: callerEmail,
          subject: 'Your UPFSDA pharmacy link is publishing / फ़ार्मेसी लिंक लाइव हो रहा है: ' + effectiveUsername,
          body:
            'English:\n' +
            'Your pharmacy link "' + effectiveUsername + '" has been registered as Unverified.\n' +
            'It will go live within 1-2 minutes. Complete verification to unlock a custom link.\n\n' +
            'हिन्दी:\n' +
            'आपका फ़ार्मेसी लिंक "' + effectiveUsername + '" रजिस्टर हो गया है।\n' +
            'यह 1-2 मिनट में लाइव हो जाएगा।',
        };
        responsePayload = { ok: true, username: effectiveUsername, status: 'active', verificationState: 'unverified' };
      }
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Please try again later.' });
  } finally {
    lock.releaseLock();
  }

  // Slow post-lock work (Drive DELETE + email) runs outside the lock
  if (delistSheetPending && delistResultMeta) {
    var sheetDeleted = deleteOwnerSheet_(sheetId, accessToken);
    sendPortalEmail_(
      delistResultMeta.dEmail,
      'Pharmacy listing delisted / फ़ार्मेसी लिस्टिंग हटाई गई: ' + delistResultMeta.dUser,
      'English:\n' +
        'Your pharmacy listing "' + delistResultMeta.dUser + '" has been marked as DELISTED on the portal.\n' +
        'Your public link will stop working within 1-2 minutes, and your Google Sheet has been ' +
        (sheetDeleted ? 'deleted from your Drive.' : 'marked for removal.') + '\n\n' +
        'हिन्दी:\n' +
        'आपकी फ़ार्मेसी लिस्टिंग "' + delistResultMeta.dUser + '" पोर्टल पर DELISTED कर दी गई है।\n' +
        'आपका पब्लिक लिंक 1-2 मिनट में बंद हो जाएगा और आपकी Google Sheet ' +
        (sheetDeleted ? 'आपके Drive से हटा दी गई है।' : 'हटाने के लिए चिह्नित की गई है।')
    );
    return jsonResponse({ ok: true, delisted: true, username: delistResultMeta.dUser, status: 'delisted', sheetDeleted: sheetDeleted });
  }

  if (pendingEmail) {
    if (pendingEmail.admin) {
      notifyAdminDispute_(pendingEmail.type, pendingEmail.reason, pendingEmail.username, pendingEmail.sheetId, pendingEmail.contact, pendingEmail.note);
    } else {
      sendPortalEmail_(pendingEmail.to, pendingEmail.subject, pendingEmail.body);
    }
  }

  return jsonResponse(responsePayload);
}

function verifySheetOwnership(sheetId, accessToken) {
  var url = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(sheetId)
    + '?fields=id,name,trashed,capabilities(canEdit)';
  var res = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: { Authorization: 'Bearer ' + accessToken },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    return false;
  }
  var file = JSON.parse(res.getContentText() || '{}');
  return Boolean(
    file.id === sheetId &&
    file.name === 'UPFSDA_Pharmacy_Portal' &&
    file.trashed === false &&
    file.capabilities &&
    file.capabilities.canEdit === true
  );
}

function deleteOwnerSheet_(sheetId, accessToken) {
  try {
    var url = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(sheetId);
    var res = UrlFetchApp.fetch(url, {
      method: 'delete',
      headers: { Authorization: 'Bearer ' + accessToken },
      muteHttpExceptions: true,
    });
    var code = res.getResponseCode();
    return code === 204 || code === 200 || code === 404;
  } catch (err) {
    return false;
  }
}

function getCallerIdentity_(accessToken) {
  try {
    var res = UrlFetchApp.fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      method: 'get',
      headers: { Authorization: 'Bearer ' + accessToken },
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() !== 200) return { ownerHash: '', email: '' };
    var info = JSON.parse(res.getContentText() || '{}');
    var sub = String(info.sub || '').trim();
    var email = String(info.email || '').trim().toLowerCase();
    var hex = '';
    if (sub) {
      var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sub, Utilities.Charset.UTF_8);
      for (var i = 0; i < digest.length; i++) {
        var b = digest[i] < 0 ? digest[i] + 256 : digest[i];
        var s = b.toString(16);
        hex += s.length === 1 ? '0' + s : s;
      }
    }
    return { ownerHash: hex, email: email };
  } catch (err) {
    return { ownerHash: '', email: '' };
  }
}

function sendPortalEmail_(to, subject, body) {
  try {
    if (!to || to.indexOf('@') === -1) return false;
    if (MailApp.getRemainingDailyQuota() <= 0) return false;
    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body,
      name: 'UPFSDA Pharmacy Portal',
    });
    return true;
  } catch (err) {
    // Never fail registration or edits if email quota/permission fails
    return false;
  }
}

function buildAutoSlug_(sheetId) {
  var clean = String(sheetId || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  if (!clean || clean.length < 4) return 'p-listing';
  return 'p-' + clean;
}

function normalizeVerificationState_(raw) {
  return String(raw || '').toLowerCase().trim() === 'verified' ? 'verified' : 'unverified';
}

function hashComplianceValue_(raw) {
  var normalized = String(raw || '').toUpperCase().replace(/[^A-Z0-9]+/g, '').trim();
  if (!normalized) return '';
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, normalized, Utilities.Charset.UTF_8);
  var hex = '';
  for (var i = 0; i < digest.length; i++) {
    var b = digest[i] < 0 ? digest[i] + 256 : digest[i];
    var s = b.toString(16);
    hex += s.length === 1 ? '0' + s : s;
  }
  return hex;
}

function normalizeHashOrRaw_(hashVal, rawVal) {
  var h = String(hashVal || '').toLowerCase().trim();
  if (/^[a-f0-9]{64}$/.test(h)) return h;
  return hashComplianceValue_(rawVal);
}

function ensureDisputesSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Disputes');
  if (!sheet) {
    sheet = ss.insertSheet('Disputes');
    sheet.appendRow(['createdAt', 'type', 'reason', 'username', 'sheetId', 'licenseHash', 'reporterContact', 'note', 'status']);
  }
  return sheet;
}

function logDispute_(type, reason, username, sheetId, licenseHash, reporterContact, note) {
  try {
    var sheet = ensureDisputesSheet_();
    sheet.appendRow([
      new Date().toISOString(),
      String(type || ''),
      String(reason || ''),
      String(username || ''),
      String(sheetId || ''),
      String(licenseHash || ''),
      String(reporterContact || ''),
      String(note || ''),
      'open',
    ]);
    return true;
  } catch (err) {
    return false;
  }
}

function notifyAdminDispute_(type, reason, username, sheetId, reporterContact, note) {
  try {
    var adminEmail = PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') || '';
    if (!adminEmail) return false;
    return sendPortalEmail_(
      adminEmail,
      '[Dispute] ' + reason + (username ? ': ' + username : ''),
      'Type: ' + type + '\n' +
        'Reason: ' + reason + '\n' +
        'Username: ' + (username || '—') + '\n' +
        'Sheet ID: ' + (sheetId || '—') + '\n' +
        'Reporter contact: ' + (reporterContact || '—') + '\n' +
        'Note: ' + (note || '—')
    );
  } catch (err) {
    return false;
  }
}

function ensureRegistrySheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Registry') || ss.getSheets()[0];
  if (sheet.getName() !== 'Registry') {
    sheet.setName('Registry');
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['username', 'sheetId', 'createdAt', 'status', 'ownerHash', 'ownerEmail', 'licenseHash', 'pharmacistRegHash', 'verificationState', 'phoneHash']);
  }
  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
