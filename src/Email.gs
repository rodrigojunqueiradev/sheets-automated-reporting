/**
 * Email.gs - weekly KPI summary sent to whoever owns the trigger.
 *
 * The recipient is Session.getEffectiveUser().getEmail() (the account that
 * owns the trigger), falling back to Session.getActiveUser().getEmail() for
 * manual runs: no address is ever hard-coded, so the same code works for
 * any account that authorizes it.
 */

/**
 * Sends the KPI summary email to the active user. Also wired to the
 * Reports menu ("Send weekly summary now") and to the weekly trigger.
 */
function sendWeeklySummary() {
  const data = aggregateRawData();
  const recipient = Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail();
  if (!recipient) {
    throw new Error('Could not resolve the active user email. Run this from the script editor once to authorize.');
  }

  const money = function (n) {
    return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  const lastMonthKey = data.months[data.months.length - 1];
  const bestMonthKey = data.months.reduce(function (best, m) {
    return data.monthlyRevenue[m] > data.monthlyRevenue[best] ? m : best;
  }, data.months[0]);
  const url = SpreadsheetApp.getActive().getUrl();

  const htmlBody =
    '<div style="font-family:Arial,Helvetica,sans-serif;color:#1F2A44;max-width:520px">' +
    '<h2 style="margin:0 0 4px">Weekly Sales Summary</h2>' +
    '<p style="color:#5A6B8C;margin:0 0 16px">Auto-generated from the RawData tab.</p>' +
    '<table cellpadding="8" style="border-collapse:collapse;width:100%">' +
    kpiRow_('Total revenue', money(data.totalRevenue)) +
    kpiRow_('Units sold', String(data.totalUnits)) +
    kpiRow_('Best month', data.bestMonthLabel + ' (' + money(data.monthlyRevenue[bestMonthKey]) + ')') +
    kpiRow_('Top category', data.topCategory) +
    kpiRow_('Latest month (' + monthLabel_(lastMonthKey) + ')', money(data.monthlyRevenue[lastMonthKey])) +
    '</table>' +
    '<p style="margin:16px 0 0"><a href="' + url + '" style="color:#2E6BE6">Open the live report</a></p>' +
    '</div>';

  MailApp.sendEmail({
    to: recipient,
    subject: 'Weekly Sales Summary - ' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd'),
    htmlBody: htmlBody,
  });
  SpreadsheetApp.getActive().toast('Summary sent to ' + recipient, 'Reports', 5);
}

/**
 * One label/value row of the KPI table in the email body.
 * @param {string} label
 * @param {string} value
 * @return {string} HTML fragment
 */
function kpiRow_(label, value) {
  return '<tr style="border-bottom:1px solid #C7CFDD">' +
    '<td style="color:#5A6B8C">' + label + '</td>' +
    '<td style="text-align:right;font-weight:bold">' + value + '</td></tr>';
}
