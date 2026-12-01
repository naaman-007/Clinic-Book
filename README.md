# ClinicBook

![ClinicBook animated banner](assets/clinicbook-banner.svg)
<p><strong><a href="https://naaman-007.github.io/Clinic-Book/">Open the live website</a></strong></p>

**ClinicBook is a browser-based appointment booking project built with HTML, CSS, and vanilla JavaScript.** It replaces a paper appointment register with a date-based schedule that prevents duplicate bookings for the same doctor and time in the current browser.

![Doctor talking with a patient in a bright clinic](assets/clinic-consultation.jpg)

*Illustrative clinic photo used on the ClinicBook home page.*
<p><strong><a href="(https://naaman-007.github.io/Clinic-Book/)">Open the live website</a></strong></p>

## Features

| Feature | What you can do |
| --- | --- |
| Book an appointment | Choose a date, doctor, and time. Click an open slot to prefill the form. |
| Check availability | Switch between Today, Tomorrow, the following day, or a date from the calendar. Booked slots cannot be selected. |
| Manage appointments | Review bookings and doctor totals by date. Cancel an appointment to reopen its slot. |
| Find and print a visit | Search by date and phone number, then open and print the appointment slip. |
| Explore doctor profiles | View each doctor's specialty, experience, and consultation fee. |
| Choose a payment method | Try the payment interface and track payment status for each booking. |
| Customize the interface | Switch between light and dark themes and drag the chat assistant anywhere on screen. |
| Leave feedback | Open Feedback from the FAQ page to choose a rating and add a comment. |

## Run locally

1. Download or clone this repository.
2. Keep `index.html`, `style.css`, and `script.js` in the same folder.
3. Double-click `index.html` to open ClinicBook in your browser.

No installation, build step, or backend is needed.

## Try the booking flow

1. Open **Availability**, pick a date, and click an open time.
2. Enter the patient's name and a 10-digit phone number starting with **6**, **7**, **8**, or **9**.
3. Confirm the appointment and open the printable slip.
4. Return to **Availability** to check that the booked time is unavailable for that doctor on that date.
5. Open **Appointments**, cancel the booking, and check that its slot is available again.

The same time can be booked with a different doctor or for a different date.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Page content, navigation, forms, and embedded website images |
| `style.css` | Responsive layouts, theme colors, and chat styling |
| `script.js` | DOM interactions, booking rules, validation, and browser storage |
| `assets/` | Photo and animated banner used by this README |

## How data and payments work

Doctor and slot data live in JavaScript arrays. Appointments, payment statuses, feedback, and theme preferences are stored in the current browser using `localStorage`. Bookings are specific to that browser and are not shared across devices. The chat assistant uses predefined responses for common site questions.

The payment interface is a simulation. The QR code does not initiate a transaction, and the site does not collect money or card details.
