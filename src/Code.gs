/**
 * Self-updating sales report for Google Sheets.
 *
 * Files:
 *   Code.gs     - configuration + custom menu (this file)
 *   Report.gs   - refreshReport(): rebuilds the Report tab from RawData
 *   Email.gs    - sendWeeklySummary(): emails the KPIs to the active user
 *   Triggers.gs - setupTriggers(): idempotent weekly schedule
 *
 * All sheet names, colors, and layout constants live in CONFIG below.
 * Nothing else in the codebase hard-codes a name or a range.
 */

const CONFIG = {
  RAW_SHEET: 'RawData',       // tab holding the imported sales_data.csv
  REPORT_SHEET: 'Report',     // tab (re)built by refreshReport()
  TIMEZONE: SpreadsheetApp.getActive().getSpreadsheetTimeZone(),

  // Palette
  INK: '#1F2A44',
  SECONDARY: '#5A6B8C',
  ACCENT: '#2E6BE6',
  ACCENT_LIGHT: '#EAF1FD',
  BG: '#F8F9FB',

  // Weekly email trigger
  TRIGGER_HANDLER: 'sendWeeklySummary',
  TRIGGER_DAY: ScriptApp.WeekDay.MONDAY,
  TRIGGER_HOUR: 8, // 8am, script timezone
};

/**
 * Adds the custom "Reports" menu every time the spreadsheet opens.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Reports')
    .addItem('Refresh report', 'refreshReport')
    .addItem('Send weekly summary now', 'sendWeeklySummary')
    .addSeparator()
    .addItem('Setup weekly email trigger', 'setupTriggers')
    .addToUi();
}
