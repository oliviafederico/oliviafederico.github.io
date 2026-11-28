// =====================================================================
//  GUESTS AND QUESTIONS
// =====================================================================
//  The guest list, the questions and your answers come from the Google
//  Sheet (tab "Domande per sito e invitati"). After editing the sheet, run
//      python3 tools/sync_guests.py
//  which rewrites assets/guests-data.js. Don't edit that file by hand.
//
//  This file only holds the fallback questions for guests who have no
//  question of their own in the sheet (or whose name isn't found).
// =====================================================================

// The entrance question step was removed (Nov 28): guests go from their name straight into the site.
window.DEFAULT_QUESTIONS = [];

// Optional: where to send the answers (e.g. a Google Apps Script web app or
// a Formspree form URL). Leave empty while testing: answers then stay only in
// the guest's own browser.
window.ANSWERS_ENDPOINT = "https://script.google.com/macros/s/AKfycbzGZC5B8EfLxZUtPmlT1Gx9VkNgGiKyNT68tbU6_hdXvuvY6IeSZ04wEAKFPqrduqP3/exec"; // same Google Sheet script as the RSVP (answers go to the tab "Entrance answers")
