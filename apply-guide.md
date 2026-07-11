# Apply Guide: setting up the self-updating report

Use a personal Google account. Time estimate: 15 minutes.

## 1. Create the spreadsheet and import the data

1. Go to [sheets.new](https://sheets.new), name the spreadsheet **Automated Sales Report**.
2. Rename the first tab to **RawData** (exact name, no space).
3. **File > Import > Upload**, select `data/sales_data.csv`, import location "Replace current sheet", separator "Detect automatically".
4. Confirm: 2,001 rows (header + 2,000), columns date, product, category, region, units, revenue.

## 2. Install the script

5. **Extensions > Apps Script**. Delete the empty `myFunction` stub in `Code.gs`.
6. Paste the contents of `src/Code.gs` into the editor's `Code.gs`.
7. Click **+ > Script** three times and create `Report`, `Email`, and `Triggers`; paste the contents of `src/Report.gs`, `src/Email.gs`, and `src/Triggers.gs` into each.
8. **Save** (Ctrl+S).

## 3. First run and authorization

9. In the editor toolbar, select the function `refreshReport` and click **Run**.
10. Google shows the authorization screen: **Review permissions > choose your account > Advanced > Go to project (unsafe) > Allow**. The "unsafe" warning is standard for any personal, unverified script; the code only touches this spreadsheet and sends email to yourself.
11. When the run finishes, open the spreadsheet: the **Report** tab now has KPI cards, the category x month heatmap table, and the monthly revenue chart.
12. Back in the editor, run `sendWeeklySummary` once and check your inbox.
13. Run `setupTriggers` once. Check **Triggers** (clock icon, left sidebar): one weekly trigger for `sendWeeklySummary`, Monday 8-9am.

## 4. Test the menu

14. Reload the spreadsheet tab in the browser. A **Reports** menu appears next to Help.
15. Test **Reports > Refresh report**: the Report tab rebuilds and shows a toast with the row count.

## Troubleshooting

- **"Authorization is required" or the run dies silently:** run the function again from the editor and complete the permission screen; nothing works before the first Allow.
- **"Sheet RawData not found":** the tab must be named exactly `RawData`. Fix the name and rerun.
- **Weekly email never arrives:** open Apps Script > Triggers and confirm the trigger exists; check the execution log (Executions, left sidebar) for errors. Timezone: the trigger fires in the script timezone (File > Project Settings), set it to yours and rerun `setupTriggers`.
- **Menu missing:** the menu is added by `onOpen()`, which only runs on load. Reload the spreadsheet page.

## 5. Screenshots for the portfolio (save to assets/)

16. `assets/report-tab.png`: the Report tab, full view (KPI cards + heatmap + chart).
17. `assets/custom-menu.png`: the Reports menu open, showing the three items.
18. `assets/email-summary.png`: the received email.
19. Main Upwork image: ideally 1000x750 (crop of the Report tab).
20. Commit:

```bash
git add assets/report-tab.png assets/custom-menu.png assets/email-summary.png
git commit -m "Add report, menu, and email screenshots"
git push
```
