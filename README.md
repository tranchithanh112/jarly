# Jarly

A personal budget and net worth app that runs entirely in your browser. There is no server, no account and no API key. Your data stays in your browser's storage, and you can sync it to your own Dropbox or Google Drive.

Jarly is a static web app (HTML, CSS and JavaScript modules, no build step). You can open it from any static host, install it to your home screen as a PWA, and use it offline.

## Features

- **Income and expenses.** Tap **+** to log an entry with quick amount buttons and a category grid. Tap an entry to edit it. Deleting an entry shows an **Undo** button.
- **Jars.** Income is split into four jars: Essentials, Savings, Investing and Fun. You set the percentages.
- **Recurring entries.** Salary, rent and bills are added automatically each month.
- **Left to spend.** A card shows how much you can still spend this month and per day.
- **Reports.** See where the money went, how much you saved, and the last six months.
- **Accounts and debts.** Each entry is tied to an account, so balances update as you log. When your bank balance differs, enter the real number and it becomes the new starting point.
- **Net worth.** Total assets minus debts, with a history chart.
- **Health score from 0 to 100.** It combines your savings rate, emergency fund, debt-to-income ratio and whether you stayed inside this month's spending jars, and it suggests what to fix first.
- **Sync.** One JSON file in your own Dropbox or Google Drive. Entries are merged per transaction, so logging on your phone and laptop at the same time loses nothing. You can also export and import the file by hand.
- **Display.** English or Vietnamese, a home currency for your budget (USD, EUR, GBP, CAD, AUD, SGD, JPY, INR or VND) with a USD view next to it, light and dark mode, several color themes, and a button that hides all amounts.

## Your data

- Data lives in IndexedDB in your browser. The app asks the browser to keep it persistent, but clearing site data in your browser still deletes it.
- Turn on Dropbox or Google Drive sync, or export a JSON backup regularly.
- On iPhone, add Jarly to the home screen. Safari can clear storage for websites you have not opened in a while.
- Sync tokens stay on your device and are never written to the synced file.

## Run it

```bash
npm run dev    # http://localhost:3000
npm test       # unit tests
```

Node 18 or later. There are no dependencies to install. Chart.js loads from jsDelivr with a subresource integrity hash.

To host it, copy the repository to any static host. For GitHub Pages: Settings, then Pages, then deploy from the `main` branch.

To try it with sample data, open **Settings**, choose **Import JSON** and pick `demo/demo-data.json`.

## Set up sync

Dropbox and Google only let registered apps read a user's files. Each registration gives a public app ID that is tied to the website address you host Jarly on. Enter the ID in **Settings**, or put it in `js/config.js` so every visitor of your copy gets it.

**Dropbox**

1. Go to https://www.dropbox.com/developers/apps, create an app with *Scoped access* and *App folder*.
2. On the Permissions tab, enable `files.content.write` and `files.content.read`.
3. On the Settings tab, add your site address (for example `https://you.github.io/jarly/`) under *OAuth 2 Redirect URIs*.
4. Copy the **App key**.

Jarly uses OAuth 2 with PKCE, so no client secret is needed.

**Google Drive**

1. In https://console.cloud.google.com, create a project and enable the **Google Drive API**.
2. Set up the OAuth consent screen. While the app is in testing mode, add yourself as a test user.
3. Create an OAuth client ID of type *Web application* and add your site address under *Authorized JavaScript origins*.
4. Copy the **Client ID**.

Jarly only requests the `drive.file` scope, so it can see only the file it created.

## License

MIT. See [LICENSE](LICENSE). The software comes with no warranty. It is a personal budgeting tool, not financial advice.
