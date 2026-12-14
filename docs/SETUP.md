# Setup: Google Sheet backend

Without a backend (`"backend": ""`), a study runs in **demo mode**: answers stay in the listener's browser. For a real test, connect a Google Sheet (about 10 minutes, free).

## 1. Create the Sheet and the script
1. Create a new Google Sheet (any name, e.g. `mos-lab results`).
2. **Extensions → Apps Script**. Delete the sample code and paste the whole of [`backend/Code.gs`](../backend/Code.gs). Save.
3. In the function menu at the top choose **`setup`** and press **Run**. Allow the permissions it asks for (the script only uses this Sheet).
4. Open **Execution log**: it shows the **admin key**. Keep it: the results page needs it. (It is also in Project settings → Script properties → `ADMIN_KEY`.)

## 2. Publish it as a web app
1. **Deploy → New deployment → Select type: Web app**.
2. *Execute as:* **Me**. *Who has access:* **Anyone**.
3. **Deploy** and copy the **Web app URL** (ends with `/exec`).
4. Put it in your study: `"backend": "https://script.google.com/macros/s/…/exec"` in `studies/<id>/study.json`.

After changing `Code.gs` later, use **Deploy → Manage deployments → Edit → Version: New version**, so the URL stays the same.

## 3. Invitation codes (optional)
1. In `Code.gs`, set `TOKEN_STUDY` to your study id and `TOKEN_COUNT` to the number of codes.
2. Run **`makeTokens`**. Codes appear in the **Tokens** sheet (and in the log).
3. In `study.json` set `"access": "token"`.
4. Send each listener their own link: `https://<you>.github.io/mos-lab/?study=<id>&token=CODE`.

If the Tokens sheet has any codes for a study, only those codes are accepted. A listener who comes back with the same code continues where they stopped, on any device.

## 4. Results
Open `https://<you>.github.io/mos-lab/admin.html?study=<id>`, enter the admin key and press **Load results**. The raw data is also in the **Ratings** and **Participants** sheets.

## Privacy
- Answers are stored only in your Google Sheet. The site itself (GitHub Pages) stores nothing.
- Ask only for a nickname if you do not need names, and remove names before sharing data.
- Audio files in the repository are public.

---

## راهنمای فارسی (خلاصه)
1. یک Google Sheet بسازید. از منوی **Extensions → Apps Script** کل فایل `backend/Code.gs` را جای کد نمونه بگذارید و ذخیره کنید.
2. تابع **`setup`** را انتخاب و **Run** کنید و اجازه‌ها را بدهید. در **Execution log** «کلید مدیر» نمایش داده می‌شود؛ آن را نگه دارید.
3. **Deploy → New deployment → Web app**؛ گزینه‌ی *Execute as* را **Me** و *Who has access* را **Anyone** بگذارید. آدرسی را که به `/exec` ختم می‌شود کپی کنید و در `study.json` جلوی `"backend"` بگذارید.
4. برای کد دعوت: در `Code.gs` مقدار `TOKEN_STUDY` و `TOKEN_COUNT` را تنظیم و تابع **`makeTokens`** را اجرا کنید؛ در `study.json` مقدار `"access": "token"` بگذارید.
5. نتایج: صفحه‌ی `admin.html?study=<id>` را باز کنید و کلید مدیر را وارد کنید.
