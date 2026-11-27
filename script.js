// ClinicBook keeps its working data in these JavaScript arrays.
const doctors = [
  { id: 'mehta', name: 'Dr. Mehta', speciality: 'General', room: 'Room 101', fee: 500 },
  { id: 'shah', name: 'Dr. Shah', speciality: 'Child specialist', room: 'Room 102', fee: 700 },
  { id: 'patel', name: 'Dr. Patel', speciality: 'Bone specialist', room: 'Room 103', fee: 800 }
];
const slots = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const todayKey = dateKey(new Date());
const dateCache = new Map();
let selectedDate = todayKey;
let storageKey = `clinicbook-appointments-${selectedDate}`;
let appointments = loadAppointments();
let toastTimer;
let paymentBooking = null;

const $ = (selector) => document.querySelector(selector);
const doctorSelect = $('#doctor-select');
const slotSelect = $('#slot-select');
const bookingForm = $('#booking-form');
const bookingButton = $('#book-button');

function loadAppointments() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(saved)) return [];
    const seen = new Set();
    return saved.filter((item) => {
      const valid = item && typeof item.id === 'string' && typeof item.name === 'string' &&
        /^[6-9]\d{9}$/.test(item.phone) && doctors.some((doctor) => doctor.id === item.doctorId) &&
        slots.includes(item.slot) && !seen.has(`${item.doctorId}|${item.slot}`);
      if (valid) seen.add(`${item.doctorId}|${item.slot}`);
      return valid;
    });
  } catch (error) {
    return [];
  }
}

function saveAppointments() {
  try { localStorage.setItem(storageKey, JSON.stringify(appointments)); }
  catch (error) { showToast('Booking saved for this session. Browser storage is unavailable.'); }
}

function isBooked(doctorId, slot) {
  return appointments.some((item) => item.doctorId === doctorId && item.slot === slot);
}

function getDoctor(doctorId) {
  return doctors.find((doctor) => doctor.id === doctorId);
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(key = selectedDate, short = false) {
  return new Date(`${key}T12:00:00`).toLocaleDateString('en-IN', short
    ? { weekday: 'short', day: 'numeric', month: 'short' }
    : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function selectDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayKey) return;
  dateCache.set(selectedDate, appointments);
  selectedDate = date;
  storageKey = `clinicbook-appointments-${date}`;
  appointments = dateCache.get(date) || loadAppointments();
  slotSelect.value = '';
  setError('slot', '');
  renderAll();
}

function make(tag, className, textValue) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (textValue !== undefined) element.textContent = textValue;
  return element;
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    toast.textContent = '';
  }, 3500);
}

function setError(field, message) {
  const input = $(`#${field === 'name' ? 'patient-name' : field === 'phone' ? 'patient-phone' : field === 'doctor' ? 'doctor-select' : 'slot-select'}`);
  $(`#${field}-error`).textContent = message;
  input.classList.toggle('input-error', Boolean(message));
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function clearErrors() {
  ['name', 'phone', 'doctor', 'slot'].forEach((field) => setError(field, ''));
}

function fillDoctors() {
  doctors.forEach((doctor) => {
    const option = new Option(`${doctor.name} · ${doctor.speciality}`, doctor.id);
    doctorSelect.add(option);
  });
}

function fillSlots() {
  const doctorId = doctorSelect.value;
  const previousSlot = slotSelect.value;
  slotSelect.replaceChildren();
  const doctor = getDoctor(doctorId);
  if (!doctor) {
    slotSelect.add(new Option('Choose a doctor first', ''));
    slotSelect.disabled = true;
    bookingButton.disabled = false;
  } else {
    const openSlots = slots.filter((slot) => !isBooked(doctorId, slot));
    if (openSlots.length === 0) {
      slotSelect.add(new Option('No slots available', ''));
      slotSelect.disabled = true;
      bookingButton.disabled = true;
    } else {
      slotSelect.add(new Option('Choose a time', ''));
      openSlots.forEach((slot) => slotSelect.add(new Option(slot, slot)));
      slotSelect.disabled = false;
      bookingButton.disabled = false;
      if (openSlots.includes(previousSlot)) slotSelect.value = previousSlot;
    }
  }
  renderSelectedAvailability();
}

function slotChip(doctorId, slot, mode = 'display') {
  const interactive = mode !== 'display';
  const booked = isBooked(doctorId, slot);
  const chip = make(interactive && !booked ? 'button' : 'span', `slot-chip${booked ? ' booked' : ''}${interactive && !booked ? ' interactive' : ''}`, booked ? `${slot} · Booked` : slot);
  if (booked) chip.title = 'This slot is already taken';
  if (interactive && !booked) {
    chip.type = 'button';
    chip.setAttribute('aria-label', mode === 'book' ? `Book ${getDoctor(doctorId).name} at ${slot}` : `Select ${slot}`);
    if (mode === 'select' && slotSelect.value === slot) chip.classList.add('selected');
    chip.addEventListener('click', () => {
      if (mode === 'book') {
        bookDoctor(doctorId, slot);
        return;
      }
      slotSelect.value = slot;
      setError('slot', '');
      renderSelectedAvailability();
    });
  }
  return chip;
}

function renderSelectedAvailability() {
  const doctor = getDoctor(doctorSelect.value);
  const grid = $('#slot-grid');
  grid.replaceChildren();
  $('#availability-title').textContent = doctor ? doctor.name : 'Choose a doctor';
  $('#availability-description').textContent = doctor
    ? `${slots.filter((slot) => !isBooked(doctor.id, slot)).length} of ${slots.length} times available`
    : 'Available times will appear here once you select a doctor.';
  if (doctor) slots.forEach((slot) => grid.append(slotChip(doctor.id, slot, 'select')));
}

function validateBooking() {
  clearErrors();
  const name = $('#patient-name').value.trim();
  const phone = $('#patient-phone').value.trim();
  const doctorId = doctorSelect.value;
  const slot = slotSelect.value;
  let firstInvalid = null;
  if (!name) { setError('name', 'Please enter the patient name.'); firstInvalid ||= $('#patient-name'); }
  if (!/^[6-9]\d{9}$/.test(phone)) { setError('phone', 'Enter 10 digits, starting with 6, 7, 8, or 9.'); firstInvalid ||= $('#patient-phone'); }
  if (!getDoctor(doctorId)) { setError('doctor', 'Please choose a doctor.'); firstInvalid ||= doctorSelect; }
  if (!slots.includes(slot) || (doctorId && isBooked(doctorId, slot))) {
    setError('slot', 'Please choose an available time.'); firstInvalid ||= slotSelect;
  }
  if (firstInvalid) firstInvalid.focus();
  return firstInvalid ? null : { name, phone, doctorId, slot };
}

function renderSummary() {
  const target = $('#summary-grid');
  target.replaceChildren();
  doctors.forEach((doctor) => {
    const card = make('div', 'summary-card');
    card.append(make('strong', '', String(appointments.filter((item) => item.doctorId === doctor.id).length)));
    card.append(make('span', '', doctor.name));
    card.append(make('small', '', doctor.speciality));
    target.append(card);
  });
}

function appointmentCard(item) {
  const doctor = getDoctor(item.doctorId);
  const card = make('article', 'appointment-card');
  const meta = make('div', 'appointment-meta');
  const avatar = make('span', 'appointment-avatar', item.name.trim().charAt(0).toUpperCase());
  const details = make('div');
  details.append(make('h3', '', item.name));
  details.append(make('p', '', `${doctor.name} · ${doctor.speciality} · ${item.phone}`));
  const paid = item.payment?.status === 'paid';
  const badge = make('span', `payment-badge ${paid ? 'is-paid' : 'is-pending'}`,
    paid ? 'Payment complete' : 'Payment pending');
  details.append(badge);
  meta.append(avatar, details);
  const actions = make('div', 'appointment-actions');
  actions.append(make('span', 'time-badge', item.slot));
  const slipButton = make('button', 'quiet-button', 'Slip');
  slipButton.type = 'button';
  slipButton.setAttribute('aria-label', `View appointment slip for ${item.name}`);
  slipButton.addEventListener('click', () => showSlip(item));
  const cancelButton = make('button', 'danger-button', 'Cancel');
  cancelButton.type = 'button';
  cancelButton.setAttribute('aria-label', `Cancel appointment for ${item.name} with ${doctor.name} at ${item.slot}`);
  cancelButton.addEventListener('click', () => cancelAppointment(item.id));
  actions.append(slipButton, cancelButton);
  card.append(meta, actions);
  return card;
}

function renderAppointments() {
  const target = $('#appointment-list');
  target.replaceChildren();
  if (appointments.length === 0) {
    const empty = make('div', 'empty-state');
    empty.append(make('strong', '', 'No appointments yet'));
    empty.append(make('p', '', 'Your confirmed visits will appear here.'));
    const link = make('a', 'button button-primary', 'Book an appointment');
    link.href = '#book';
    empty.append(link);
    target.append(empty);
    return;
  }
  [...appointments].sort((a, b) => a.slot.localeCompare(b.slot) || a.doctorId.localeCompare(b.doctorId))
    .forEach((item) => target.append(appointmentCard(item)));
}

function renderSearch() {
  const target = $('#search-results');
  const query = $('#search-phone').value.trim();
  target.replaceChildren();
  if (!query) return;
  const matches = appointments.filter((item) => item.phone.includes(query));
  if (matches.length === 0) {
    const empty = make('div', 'empty-state');
    empty.append(make('strong', '', 'No matching appointment'));
    empty.append(make('p', '', 'Check the number or select a different date.'));
    target.append(empty);
    return;
  }
  matches.forEach((item) => target.append(appointmentCard(item)));
}

function renderOverview() {
  const target = $('#availability-overview');
  target.replaceChildren();
  doctors.forEach((doctor) => {
    const card = make('article', 'overview-card');
    card.append(make('h2', '', doctor.name));
    card.append(make('p', '', `${doctor.speciality} · ${doctor.room}`));
    const openCount = slots.filter((slot) => !isBooked(doctor.id, slot)).length;
    card.append(make('p', 'open-count', openCount ? `${openCount} open slots` : 'No slots available'));
    const grid = make('div', 'slot-grid');
    slots.forEach((slot) => grid.append(slotChip(doctor.id, slot, 'book')));
    card.append(grid);
    const button = make('button', 'button button-outline', 'Book this doctor');
    button.type = 'button';
    button.disabled = openCount === 0;
    button.addEventListener('click', () => bookDoctor(doctor.id));
    card.append(button);
    target.append(card);
  });
}

function renderAll() {
  document.querySelectorAll('[data-date-picker]').forEach((picker) => { picker.value = selectedDate; });
  document.querySelectorAll('[data-quick-date]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.quickDate === selectedDate));
  });
  $('.today-pill').textContent = formatDate(selectedDate, true);
  fillSlots();
  renderSummary();
  renderAppointments();
  renderOverview();
  renderSearch();
}

function cancelAppointment(id) {
  const item = appointments.find((appointment) => appointment.id === id);
  if (!item) return;
  const doctor = getDoctor(item.doctorId);
  if (!window.confirm(`Cancel ${item.name}'s appointment with ${doctor.name} at ${item.slot}?`)) return;
  appointments = appointments.filter((appointment) => appointment.id !== id);
  saveAppointments();
  renderAll();
  showToast('Appointment cancelled. The time is available again.');
}

function showSlip(item) {
  const doctor = getDoctor(item.doctorId);
  $('#open-payment').onclick = () => {
    paymentBooking = { id: item.id, date: selectedDate };
    const form = $('#payment-form');
    form.reset();
    form.hidden = false;
    $('#qr-panel').hidden = false;
    $('#payment-status').textContent = '';
    $('#payment-summary').textContent = `${doctor.name} · ${formatDate()} at ${item.slot} · ₹${doctor.fee}`;
    $('#slip-dialog').close();
    location.hash = 'payment';
  };
  $('#slip-name').textContent = item.name;
  $('#slip-phone').textContent = item.phone;
  $('#slip-doctor').textContent = doctor.name;
  $('#slip-speciality').textContent = doctor.speciality;
  $('#slip-date').textContent = formatDate();
  $('#slip-time').textContent = item.slot;
  const dialog = $('#slip-dialog');
  if (!dialog.open) dialog.showModal();
}

function bookDoctor(doctorId, preferredSlot) {
  location.hash = 'book';
  showPage();
  doctorSelect.value = doctorId;
  setError('doctor', '');
  fillSlots();
  const openSlots = slots.filter((slot) => !isBooked(doctorId, slot));
  slotSelect.value = openSlots.includes(preferredSlot) ? preferredSlot : (openSlots[0] || '');
  setError('slot', '');
  renderSelectedAvailability();
  $('#patient-name').focus();
}

function showPage() {
  const requested = location.hash.slice(1) || 'home';
  const showingFeedback = requested === 'feedback';
  const page = document.getElementById(requested);
  const activeId = showingFeedback ? 'faq' : page && page.hasAttribute('data-page') ? requested : 'home';
  $('#faq-questions').hidden = showingFeedback;
  $('#feedback-panel').hidden = !showingFeedback;
  document.querySelectorAll('[data-page]').forEach((element) => element.classList.toggle('active', element.id === activeId));
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === activeId) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  $('#primary-nav').classList.remove('open');
  $('#menu-toggle').setAttribute('aria-expanded', 'false');
  document.title = `${activeId === 'home' ? 'Care, made simple' : activeId.charAt(0).toUpperCase() + activeId.slice(1)} | ClinicBook`;
  if (showingFeedback) document.title = 'Feedback | ClinicBook';
  window.scrollTo(0, 0);
}

$('#feedback-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const status = $('#feedback-status');
  try {
    const entry = {
      rating: Number($('#feedback-rating').value),
      comment: $('#feedback-comment').value.trim()
    };
    const saved = JSON.parse(localStorage.getItem('clinicbook-feedback') || '[]');
    saved.push(entry);
    localStorage.setItem('clinicbook-feedback', JSON.stringify(saved));
    event.currentTarget.reset();
    status.textContent = 'Thank you. Your feedback was saved.';
  } catch {
    status.textContent = 'Feedback could not be saved. Check your browser storage settings and try again.';
  }
});

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = validateBooking();
  if (!data) return;
  // Recheck immediately before adding so one doctor/time pair can appear only once.
  if (isBooked(data.doctorId, data.slot)) {
    fillSlots();
    setError('slot', 'That time has just been booked. Please choose another.');
    return;
  }
  const item = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, ...data };
  appointments.push(item);
  saveAppointments();
  bookingForm.reset();
  clearErrors();
  renderAll();
  showSlip(item);
  showToast('Appointment booked successfully.');
});

doctorSelect.addEventListener('change', () => { setError('doctor', ''); setError('slot', ''); fillSlots(); });
slotSelect.addEventListener('change', () => { setError('slot', ''); renderSelectedAvailability(); });
$('#patient-name').addEventListener('input', () => setError('name', ''));
$('#patient-phone').addEventListener('input', () => setError('phone', ''));
$('#search-phone').addEventListener('input', renderSearch);
$('#search-button').addEventListener('click', renderSearch);
$('#close-slip').addEventListener('click', () => $('#slip-dialog').close());
$('#done-slip').addEventListener('click', () => $('#slip-dialog').close());
$('#print-slip').addEventListener('click', () => window.print());
$('#payment-form').addEventListener('change', (event) => {
  $('#qr-panel').hidden = event.target.value !== 'UPI QR';
  $('#payment-status').textContent = '';
});
$('#payment-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const method = new FormData(event.currentTarget).get('method');
  const item = paymentBooking?.date === selectedDate
    ? appointments.find((appointment) => appointment.id === paymentBooking.id)
    : null;
  if (!method || !item) {
    $('#payment-status').textContent = 'Open an active appointment slip to continue.';
    return;
  }
  if (item.payment?.status === 'paid') {
    $('#payment-status').textContent = 'Payment is already complete for this appointment.';
    return;
  }
  if (method === 'Pay at clinic') {
    $('#payment-status').textContent = 'Pay at clinic selected. This appointment still has a pending payment.';
    return;
  }
  item.payment = { status: 'paid', method };
  saveAppointments();
  renderAll();
  event.currentTarget.hidden = true;
  $('#payment-summary').textContent = 'Open an appointment slip to select a booking for payment.';
  paymentBooking = null;
  $('#payment-success-details').textContent = `Payment confirmed via ${method}. No money was charged.`;
  $('#payment-success').showModal();
});
$('#payment-home').addEventListener('click', () => $('#payment-success').close());
$('#payment-success').addEventListener('close', () => { location.hash = 'home'; });
$('#menu-toggle').addEventListener('click', () => {
  const nav = $('#primary-nav');
  nav.classList.toggle('open');
  $('#menu-toggle').setAttribute('aria-expanded', String(nav.classList.contains('open')));
});
document.querySelectorAll('[data-book-doctor]').forEach((button) => button.addEventListener('click', () => bookDoctor(button.dataset.bookDoctor)));
window.addEventListener('hashchange', showPage);
window.addEventListener('storage', (event) => {
  if (event.key === storageKey) {
    appointments = loadAppointments();
    renderAll();
    dateCache.set(selectedDate, appointments);
  } else if (event.key?.startsWith('clinicbook-appointments-')) {
    dateCache.delete(event.key.slice('clinicbook-appointments-'.length));
  }
});

$('#today-label').textContent = formatDate(todayKey);
document.querySelectorAll('[data-date-picker]').forEach((picker) => {
  picker.min = todayKey;
  picker.addEventListener('change', () => {
    if (picker.value && picker.validity.valid) selectDate(picker.value);
    else picker.value = selectedDate;
  });
});
['Today', 'Tomorrow', ''].forEach((label, offset) => {
  const date = new Date(`${todayKey}T12:00:00`);
  date.setDate(date.getDate() + offset);
  const key = dateKey(date);
  const button = make('button', 'date-option', label || formatDate(key, true));
  button.type = 'button';
  button.dataset.quickDate = key;
  button.addEventListener('click', () => selectDate(key));
  $('#quick-dates').append(button);
});
$('#year-label').textContent = new Date().getFullYear();
fillDoctors();
renderAll();
showPage();

const themeSwitch = $('#theme-switch');
function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeSwitch.textContent = dark ? '☀' : '☾';
  const themeLabel = dark ? 'Switch to light mode' : 'Switch to dark mode';
  themeSwitch.setAttribute('aria-label', themeLabel);
  themeSwitch.title = themeLabel;
  themeSwitch.setAttribute('aria-pressed', String(dark));
}
try { applyTheme(localStorage.getItem('clinicbook-theme') === 'dark'); }
catch { applyTheme(false); }
themeSwitch.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  applyTheme(dark);
  try { localStorage.setItem('clinicbook-theme', dark ? 'dark' : 'light'); }
  catch { /* Theme still works for the current session. */ }
});

const chatPanel = $('#chat-panel');
const chatToggle = $('#chat-toggle');
function setChatOpen(open) {
  chatPanel.hidden = !open;
  chatToggle.setAttribute('aria-expanded', String(open));
  (open ? $('#chat-input') : chatToggle).focus();
}
const chatLauncher = chatToggle.closest('.site-tools');
let chatDrag = null;
let movedChat = false;

function moveChatLauncher(x, y) {
  const { offsetWidth, offsetHeight } = chatLauncher;
  chatLauncher.style.left = `${Math.max(0, Math.min(x, window.innerWidth - offsetWidth))}px`;
  chatLauncher.style.top = `${Math.max(0, Math.min(y, window.innerHeight - offsetHeight))}px`;
  chatLauncher.style.right = 'auto';
  chatLauncher.style.bottom = 'auto';
}

chatToggle.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  const rect = chatLauncher.getBoundingClientRect();
  chatDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
  movedChat = false;
  chatToggle.setPointerCapture(event.pointerId);
});
chatToggle.addEventListener('pointermove', (event) => {
  if (chatDrag?.id !== event.pointerId) return;
  const dx = event.clientX - chatDrag.x;
  const dy = event.clientY - chatDrag.y;
  if (!movedChat && Math.hypot(dx, dy) < 6) return;
  movedChat = true;
  moveChatLauncher(chatDrag.left + dx, chatDrag.top + dy);
});
chatToggle.addEventListener('lostpointercapture', () => { chatDrag = null; });
window.addEventListener('resize', () => {
  if (!chatLauncher.style.left) return;
  const rect = chatLauncher.getBoundingClientRect();
  moveChatLauncher(rect.left, rect.top);
});
chatToggle.addEventListener('click', (event) => {
  if (!movedChat || event.detail === 0) setChatOpen(chatPanel.hidden);
  movedChat = false;
});
$('#chat-close').addEventListener('click', () => setChatOpen(false));
chatPanel.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setChatOpen(false);
});

const helpTopics = [
  [/cancel|reschedule/, 'Find the booking in Appointments and choose Cancel. The slot becomes available again. To reschedule, book a new time.', 'appointments'],
  [/fee|fees|charge|charges|cost|price|rupee|how much/, doctors.map((doctor) => `${doctor.name}: ₹${doctor.fee}`).join(' · '), 'doctors'],
  [/pay|upi|qr|card/, 'Open the appointment slip and select Payment to choose a method. The site does not collect money.', 'appointments'],
  [/find|search|phone number/, 'Search using the appointment date and the phone number entered when booking.', 'find'],
  [/availab|slot|tomorrow|open time/, 'Choose a date in Availability, then select an open time to start booking.', 'availability'],
  [/doctor|specialist|experience/, 'Our Doctors lists each doctor’s specialty, experience, and consultation fee.', 'doctors'],
  [/book|appointment/, 'Open Book appointment, choose your date, doctor, and time, then enter the patient name and phone number.', 'book'],
  [/feedback|review/, 'You can leave a rating and an optional comment in Feedback.', 'feedback']
];
$('#chat-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = $('#chat-input');
  const question = input.value.trim();
  if (!question) return;
  const log = $('#chat-log');
  log.append(make('p', 'chat-question', question));
  const topic = helpTopics.find(([pattern]) => pattern.test(question.toLowerCase()));
  const reply = make('p', 'chat-reply', topic ? topic[1] : 'I can help with ClinicBook tasks. Try asking about booking, slots, fees, or payments.');
  if (topic) {
    const link = make('a', 'text-link', 'Open this section');
    link.href = `#${topic[2]}`;
    link.addEventListener('click', () => setChatOpen(false));
    reply.append(link);
  }
  log.append(reply);
  log.scrollTop = log.scrollHeight;
  input.value = '';
});
