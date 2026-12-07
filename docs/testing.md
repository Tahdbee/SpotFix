# SpotFix — QA Test Scenarios

Test on a **real phone**. Fill in "Actual", "Status" and "Notes" after each run.

Demo accounts (fake data layer, until Firebase is connected). Password for all: `12345678`
- Reporter: `reporter@spotfix.test`
- Second reporter: `other@spotfix.test`
- Technician: `technician@spotfix.test`

> The fake data resets every time the app is fully closed.

| ID | Scenario | Steps | Expected | Actual | Status | Notes |
|---|---|---|---|---|---|---|
| TC01 | Register with empty fields | Sign Up tab → tap Sign Up with all fields empty | "This field is required" on every field | | | |
| TC02 | Register with invalid email | Sign Up → email `abc@` → Sign Up | "Invalid email format" under Email | | | |
| TC03 | Register with mismatched passwords | Password `12345678`, Confirm `87654321` → Sign Up | "Passwords do not match" under Confirm | | | |
| TC04 | Register valid reporter | Fill all fields correctly → Sign Up | Goes to Reporter Home; Profile shows role "Reporter" | | | |
| TC05 | Login with wrong password | `reporter@spotfix.test` + `wrongpass` → Log In | "Wrong email or password", stays on Login | | | |
| TC06 | Submit report with empty required field | New Report → leave Category unselected → Submit | Error under Category, report not submitted | | | |
| TC07 | Submit valid report | Fill every field, add photo, tick checkbox → Submit | Toast "Report submitted"; appears at the top of History with "Submitted" | | | |
| TC08 | Reporter opens report detail | History → tap a report | Content, photo, status, stepper shown; **no** Start Repair / Mark as Completed buttons | | | |
| TC09 | Reporter A cannot see Reporter B's reports | Log in as `reporter@...` | The Restrooms/Toilets report (by Second Reporter) is NOT listed | | | |
| TC10 | Technician login | Log in as `technician@...` | All reports listed, most urgent first; Submitted ones highlighted | | | |
| TC11 | Technician changes status in order | Open a Submitted report → Start Repair → Mark as Completed | Submitted → In Progress → Completed; no way to go back | | | |
| TC12 | Technician completes with note + proof | Mark as Completed → add proof photo + note → Mark as Complete → log out → log in as reporter → open that report | Reporter sees "From the technician" card with note and proof photo | | | |
