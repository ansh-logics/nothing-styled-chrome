// Background worker. Its only job is to keep "Nothing everywhere" (including
// Nothing YouTube) switched on across extension reloads, updates and browser
// restarts. The browser drops registered page scripts when the extension
// updates, so register them again and restyle tabs that are already open.
import { refresh } from './everywhere/control.js';

chrome.runtime.onInstalled.addListener(() => refresh({ injectOpen: true }));
chrome.runtime.onStartup.addListener(() => refresh());
chrome.permissions.onAdded.addListener(() => refresh({ injectOpen: true }));
