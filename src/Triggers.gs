/**
 * Triggers.gs - idempotent weekly schedule for the summary email.
 */

/**
 * Creates the weekly trigger for sendWeeklySummary (Monday, 8am, script
 * timezone). Idempotent: any existing trigger pointing at the same
 * handler is deleted first, so running this twice never duplicates
 * emails.
 */
function setupTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === CONFIG.TRIGGER_HANDLER) {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger(CONFIG.TRIGGER_HANDLER)
    .timeBased()
    .onWeekDay(CONFIG.TRIGGER_DAY)
    .atHour(CONFIG.TRIGGER_HOUR)
    .create();

  SpreadsheetApp.getActive().toast(
    'Weekly email scheduled: Monday around ' + CONFIG.TRIGGER_HOUR + ':00.',
    'Reports', 5
  );
}
