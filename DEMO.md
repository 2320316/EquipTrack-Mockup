# 5-minute demo script

Setup: `npm run dev`, open the site. Admin → Dashboard → "Reset demo data" before each run.
For the phone camera, open the site over HTTPS (deployed URL or a tunnel). On a laptop, type the item code instead.

| Min | Do | Say |
|---|---|---|
| 0:00 | Home page. Search "scope", filter Electronics. | Students find equipment from any lab or org in one place. |
| 0:45 | Sign in as **Daniel (student)**. Open the oscilloscope, pick dates, **Reserve**. Reserve the same dates again to show the overlap block. | Reservations can't double-book an item. |
| 1:30 | **My rentals**: Reserved tab (FPGA board), Borrowed tab (soldering station, due tomorrow). | Students always know what they hold and when it's due. |
| 2:00 | **Scan**: FPGA board code `EQT-0006` → **Confirm pickup**. | Scanning the item's QR label starts the rental. |
| 2:45 | **Scan** `EQT-0004` (soldering station) → shows **Return** and **Surrender**. Choose Surrender, give a reason. | Same scan to give it back, or to end the rental early. |
| 3:30 | Sign out, sign in as **Lab Admin**. Dashboard: counts changed, the soldering station is under Awaiting check-in; click **Mark available**. Point at Overdue (drawing board). | The lab sees inventory live, with no spreadsheet. |
| 4:15 | **Run reminder job**. Then **QR labels** → print preview. | Due-date emails go out automatically; labels print from the same screen. |
| 4:45 | Close on the deck's tagline: "Give your tools a second semester." | |

Item codes: scope `EQT-0001`, soldering station `EQT-0004`, FPGA `EQT-0006`, drawing board `EQT-0011`.
