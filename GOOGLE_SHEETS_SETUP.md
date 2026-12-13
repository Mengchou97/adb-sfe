# Google Sheets submissions

1. Create a Google Sheet and keep its sharing restricted.
2. Open [script.google.com](https://script.google.com), create a project, and paste `google-apps-script/Code.gs` into `Code.gs`.
3. In **Project Settings → Script Properties**, add `SPREADSHEET_ID` with the ID from the Sheet URL (`/spreadsheets/d/<ID>/edit`).
4. Select `authorizeSpreadsheetAccess` in the function dropdown and click **Run**. Approve access to the Sheet when prompted. Don't run `doPost` or the deleted default `myFunction` from the editor; `doPost` needs the website's form payload.
5. Choose **Deploy → New deployment → Web app**. Set **Execute as** to yourself and **Who has access** to **Anyone**, then deploy.
6. Copy the deployed URL ending in `/exec` into `SHEETS_WEB_APP_URL` near the top of the script in `registration.html`.
7. Publish the updated `registration.html` to GitHub Pages.

The first submission creates a `Submissions` tab and its header row. The uploaded photo is not sent. Anyone can submit to this public endpoint, so keep the Sheet private and expect that the endpoint can receive spam. Add the institution-approved privacy notice before collecting real applicants' information.
