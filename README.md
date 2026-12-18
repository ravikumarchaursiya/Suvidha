# Suvidha Portal demo

Suvidha is an Angular attendance and centre-management demo. Use a single browser profile for the presentation so newly created centres, employees and attendance records remain available between screens.

## Run locally

Run `npm ci` once, then `npm start`. Open http://localhost:4200. Use `npm run build` for a production bundle.

## Five-minute walkthrough

1. On Login, use the prefilled demo mobile number (9876543210) and password (password123). Select Super Admin, send the OTP and enter the six-digit demo code shown on screen.
2. Open **Manage Centres → Add Centre**. Create a centre with a manager, region and capacity. Open its name in the directory to see its staff.
3. Choose **Add User** inside that centre. Its name is already selected. Save a staff profile, then reopen the centre to show the new assignment.
4. Choose **Team register** inside the centre. Mark the employee Present, enter 09:00 and 17:00, give a correction reason and confirm.
5. Open **Attendance summary**. The centre now has one marked record and eight recorded hours if this is its first entry. Download the summary CSV. Change the date or filters to demonstrate that totals follow the register.
6. Switch the header role to **Viewer** and open Attendance to demonstrate personal check-in and check-out. The role switch keeps the signed-in identity. Adding a directory profile does not create login credentials for that person.
7. Switch back to **Super Admin**. Open **Manage Roles** to compare permissions or review staff assignments. On **Auditor Report**, filter the sample records and print a PDF.

The question-mark button beside page search opens a role-specific guide. English, Hindi and Marathi can be selected in the header. The mobile menu opens from the top-left button.

## Demo data

Authentication, OTP and persistence are simulated in the browser. The attendance summary uses the current register. The Reports library contains separate sample reports. Permission profiles are local configuration, while the portal's role guards control route access. For a fresh rehearsal, use a separate browser profile to preserve the current presentation data.
## Present the prebuilt demo

With Node.js 22 installed, extract the demo ZIP, open a terminal in the extracted folder and run `node preview.mjs`. Open http://127.0.0.1:4200. The ZIP includes the compiled portal and third-party notices. No npm installation is needed to present this build. In the source checkout the same command serves the latest production build. Online font resources may require an internet connection.
