/**
 * Report.gs - builds the Report tab from RawData.
 *
 * refreshReport() is safe to run repeatedly: it clears and rebuilds the
 * whole tab (values, formats, conditional rules, and chart) every time.
 */

/**
 * Reads RawData and returns every aggregate the report and the email need.
 * Pure data in, plain object out: no side effects on the spreadsheet.
 *
 * @return {{
 *   totalRevenue: number, totalUnits: number, rowCount: number,
 *   months: string[], monthLabels: string[],
 *   monthlyRevenue: Object<string, number>,
 *   categories: string[],
 *   byCategoryMonth: Object<string, Object<string, number>>,
 *   bestMonthLabel: string, topCategory: string
 * }}
 */
function aggregateRawData() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(CONFIG.RAW_SHEET);
  if (!sheet) {
    throw new Error('Sheet "' + CONFIG.RAW_SHEET + '" not found. Import data/sales_data.csv into it first.');
  }
  const rows = sheet.getDataRange().getValues().slice(1); // drop header

  const monthlyRevenue = {};
  const byCategoryMonth = {};
  let totalRevenue = 0;
  let totalUnits = 0;

  rows.forEach(function (row) {
    const monthKey = toMonthKey_(row[0]);
    const category = String(row[2]);
    const units = Number(row[4]);
    const revenue = Number(row[5]);
    if (!monthKey || !category || isNaN(revenue)) return;

    totalRevenue += revenue;
    totalUnits += units;
    monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + revenue;
    if (!byCategoryMonth[category]) byCategoryMonth[category] = {};
    byCategoryMonth[category][monthKey] = (byCategoryMonth[category][monthKey] || 0) + revenue;
  });

  const months = Object.keys(monthlyRevenue).sort();
  if (months.length === 0) {
    throw new Error('No valid rows found in "' + CONFIG.RAW_SHEET + '". Import data/sales_data.csv into it first.');
  }
  const categories = Object.keys(byCategoryMonth).sort();
  const bestMonth = months.reduce(function (best, m) {
    return monthlyRevenue[m] > (monthlyRevenue[best] || 0) ? m : best;
  }, months[0]);
  const topCategory = categories.reduce(function (best, c) {
    const sum = function (cat) {
      return months.reduce(function (s, m) { return s + (byCategoryMonth[cat][m] || 0); }, 0);
    };
    return sum(c) > sum(best) ? c : best;
  }, categories[0]);

  return {
    totalRevenue: totalRevenue,
    totalUnits: totalUnits,
    rowCount: rows.length,
    months: months,
    monthLabels: months.map(monthLabel_),
    monthlyRevenue: monthlyRevenue,
    categories: categories,
    byCategoryMonth: byCategoryMonth,
    bestMonthLabel: monthLabel_(bestMonth),
    topCategory: topCategory,
  };
}

/**
 * Rebuilds the Report tab: KPI cards, category x month table with a
 * heatmap, and a monthly revenue column chart. Wired to the Reports menu.
 */
function refreshReport() {
  const ss = SpreadsheetApp.getActive();
  const data = aggregateRawData();
  const sheet = ss.getSheetByName(CONFIG.REPORT_SHEET) || ss.insertSheet(CONFIG.REPORT_SHEET);

  sheet.clear();
  sheet.setConditionalFormatRules([]);
  sheet.getCharts().forEach(function (chart) { sheet.removeChart(chart); });
  sheet.setHiddenGridlines(true);

  const lastCol = 2 + data.months.length; // Category + months + Total

  // --- Title ---------------------------------------------------------
  sheet.getRange(1, 1, 1, lastCol).merge()
    .setValue('Sales Report (auto-generated)')
    .setFontSize(16).setFontWeight('bold').setFontColor(CONFIG.INK);
  sheet.getRange(2, 1)
    .setValue('Refreshed ' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm'))
    .setFontColor(CONFIG.SECONDARY).setFontSize(9);

  // --- KPI cards (label row 3, value row 4) --------------------------
  const cards = [
    ['TOTAL REVENUE', data.totalRevenue, '$#,##0'],
    ['UNITS SOLD', data.totalUnits, '#,##0'],
    ['BEST MONTH', data.bestMonthLabel, null],
    ['TOP CATEGORY', data.topCategory, null],
  ];
  cards.forEach(function (card, i) {
    const col = 1 + i * 3; // A, D, G, J with a spacer column between cards
    sheet.getRange(3, col, 1, 2).merge()
      .setValue(card[0])
      .setFontSize(9).setFontColor(CONFIG.SECONDARY).setFontWeight('bold')
      .setBackground(CONFIG.ACCENT_LIGHT).setHorizontalAlignment('center');
    const value = sheet.getRange(4, col, 1, 2).merge()
      .setValue(card[1])
      .setFontSize(14).setFontWeight('bold').setFontColor(CONFIG.ACCENT)
      .setBackground(CONFIG.ACCENT_LIGHT).setHorizontalAlignment('center');
    if (card[2]) value.setNumberFormat(card[2]);
  });

  // --- Category x month table (starts row 6) -------------------------
  const tableTop = 6;
  const header = ['Category'].concat(data.monthLabels).concat(['Total']);
  const body = data.categories.map(function (cat) {
    const cells = data.months.map(function (m) { return data.byCategoryMonth[cat][m] || 0; });
    const total = cells.reduce(function (a, b) { return a + b; }, 0);
    return [cat].concat(cells).concat([total]);
  });
  const totalsRow = ['Monthly Total']
    .concat(data.months.map(function (m) { return data.monthlyRevenue[m]; }))
    .concat([data.totalRevenue]);

  sheet.getRange(tableTop, 1, 1, header.length).setValues([header])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground(CONFIG.INK);
  sheet.getRange(tableTop + 1, 1, body.length, header.length).setValues(body);
  sheet.getRange(tableTop + 1 + body.length, 1, 1, header.length).setValues([totalsRow])
    .setFontWeight('bold').setBackground(CONFIG.BG);
  sheet.getRange(tableTop + 1, 2, body.length + 1, header.length - 1).setNumberFormat('$#,##0');

  // Heatmap on the category cells (white -> accent), rebuilt each run.
  const heatRange = sheet.getRange(tableTop + 1, 2, body.length, data.months.length);
  const rule = SpreadsheetApp.newConditionalFormatRule()
    .setRanges([heatRange])
    .setGradientMinpoint('#FFFFFF')
    .setGradientMaxpoint(CONFIG.ACCENT)
    .build();
  sheet.setConditionalFormatRules([rule]);

  // --- Monthly revenue table + column chart --------------------------
  const chartTop = tableTop + body.length + 3;
  const monthTable = [['Month', 'Revenue']].concat(
    data.months.map(function (m, i) { return [data.monthLabels[i], data.monthlyRevenue[m]]; })
  );
  sheet.getRange(chartTop, 1, monthTable.length, 2).setValues(monthTable);
  sheet.getRange(chartTop, 1, 1, 2).setFontWeight('bold').setFontColor(CONFIG.SECONDARY);
  sheet.getRange(chartTop + 1, 2, data.months.length, 1).setNumberFormat('$#,##0');

  const chart = sheet.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sheet.getRange(chartTop, 1, monthTable.length, 2))
    .setPosition(chartTop, 4, 0, 0)
    .setOption('title', 'Monthly Revenue')
    .setOption('legend', { position: 'none' })
    .setOption('colors', [CONFIG.ACCENT])
    .setOption('width', 700)
    .setOption('height', 320)
    .build();
  sheet.insertChart(chart);

  sheet.autoResizeColumns(1, lastCol);
  ss.toast('Report refreshed: ' + data.rowCount + ' rows aggregated.', 'Reports', 5);
}

/**
 * "2025-07-14" or a Date -> "2025-07". Returns null for anything else.
 * @param {Date|string} value cell value from the date column
 * @return {?string}
 */
function toMonthKey_(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, CONFIG.TIMEZONE, 'yyyy-MM');
  }
  const match = String(value).match(/^(\d{4}-\d{2})-\d{2}/);
  return match ? match[1] : null;
}

/**
 * "2025-07" -> "Jul 2025".
 * @param {string} monthKey
 * @return {string}
 */
function monthLabel_(monthKey) {
  const parts = monthKey.split('-');
  const stamp = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
  return Utilities.formatDate(stamp, CONFIG.TIMEZONE, 'MMM yyyy');
}
