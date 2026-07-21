# Apply Guide: setting up the self-updating report

Use a personal Google account. Time estimate: 15 minutes.

## 1. Create the spreadsheet and import the data

1. Go to [sheets.new](https://sheets.new), name the spreadsheet **Automated Sales Report**.
2. Rename the first tab to **RawData** (exact name, no space).
3. Set the spreadsheet locale before importing: **File > Settings**, set **Locale** to **United States**, and Save. The dataset stores decimals with a dot, so a comma-decimal locale (for example Portuguese/Brazil) mis-parses the revenue column on import and inflates every total by orders of magnitude. United States also matches the dollar formatting the report applies.
4. **File > Import > Upload**, select `data/sales_data.csv`, import location "Replace current sheet", separator "Detect automatically".
5. Confirm: 2,001 rows (header + 2,000), columns date, product, category, region, units, revenue.

## 2. Install the script

6. **Extensions > Apps Script**. Delete the empty `myFunction` stub in `Code.gs`.
7. Paste the contents of `src/Code.gs` into the editor's `Code.gs`.
8. Click **+ > Script** three times and create `Report`, `Email`, and `Triggers`; paste the contents of `src/Report.gs`, `src/Email.gs`, and `src/Triggers.gs` into each.
9. **Save** (Ctrl+S).

## 3. First run and authorization

10. In the editor toolbar, select the function `refreshReport` and click **Run**.
11. Google shows the authorization screen: **Review permissions > choose your account > Advanced > Go to project (unsafe) > Allow**. The "unsafe" warning is standard for any personal, unverified script; the code only touches this spreadsheet and sends email to yourself.
12. When the run finishes, open the spreadsheet: the **Report** tab now has KPI cards, the category x month heatmap table, and the monthly revenue chart.
13. Back in the editor, run `sendWeeklySummary` once and check your inbox.
14. Run `setupTriggers` once. Check **Triggers** (clock icon, left sidebar): one weekly trigger for `sendWeeklySummary`, Monday 8-9am.

## 4. Test the menu

15. Reload the spreadsheet tab in the browser. A **Reports** menu appears next to Help.
16. Test **Reports > Refresh report**: the Report tab rebuilds and shows a toast with the row count.

## Troubleshooting

- **Revenue totals look absurdly large (billions or trillions):** the spreadsheet locale uses a comma decimal separator, so the dot-decimal CSV was mis-parsed on import. Set **File > Settings > Locale** to **United States**, then delete the RawData contents, re-import `data/sales_data.csv`, and rerun `refreshReport`.
- **"Authorization is required" or the run dies silently:** run the function again from the editor and complete the permission screen; nothing works before the first Allow.
- **"Sheet RawData not found":** the tab must be named exactly `RawData`. Fix the name and rerun.
- **Weekly email never arrives:** open Apps Script > Triggers and confirm the trigger exists; check the execution log (Executions, left sidebar) for errors. Timezone: the trigger fires in the script timezone (File > Project Settings), set it to yours and rerun `setupTriggers`.
- **Menu missing:** the menu is added by `onOpen()`, which only runs on load. Reload the spreadsheet page.
