'use strict';

// State and reusable DOM components.
const $ = (selector) => document.querySelector(selector);
const money = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0
}).format(amount);
const state = { savedOnly: false, saved: new Set() };
try {
  const stored = JSON.parse(localStorage.getItem('simraworld-saved') || '[]');
  if (Array.isArray(stored)) state.saved = new Set(stored.filter(id => destinations.some(d => d.id === id)));
} catch { /* Storage is optional. */ }

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}
function icon(name) {
  const node = element('span', 'material-symbols-outlined', name);
  node.setAttribute('aria-hidden', 'true');
  return node;
}
function button(text, className, action, value) {
  const node = element('button', className, text);
  node.type = 'button';
  node.dataset[action] = value;
  return node;
}
function photo(url, alt) {
  const node = element('img');
  node.src = url;
  node.alt = alt;
  node.loading = 'lazy';
  node.decoding = 'async';
  return node;
}
function destinationCard(d) {
  const card = element('article', 'destination-card');
  const image = element('div', 'card-image');
  image.append(photo(d.image, d.name));
  if (d.badge) image.append(element('span', `card-badge ${d.badge === 'Hot Deal' ? 'hot' : ''}`, d.badge));
  const save = button('', 'icon-button save', 'save', d.id);
  save.append(icon('favorite'));
  save.setAttribute('aria-label', `Save ${d.name}`);
  save.setAttribute('aria-pressed', String(state.saved.has(d.id)));
  image.append(save);
  const content = element('div', 'card-content');
  const header = element('div', 'card-header');
  const rating = element('span', 'rating');
  rating.append(icon('star'), document.createTextNode(`5 ${d.rating}`));
  rating.setAttribute('aria-label', `Sample rating: 5 stars, ${d.rating} reviews`);
  header.append(element('h3', '', d.name), rating);
  const footer = element('div', 'card-footer');
  const price = element('div', 'price', 'From');
  price.append(element('strong', '', money(d.price)));
  const book = button('Book Now', 'primary', 'book', d.id);
  book.setAttribute('aria-label', `Book ${d.name}`);
  footer.append(price, book);
  content.append(header, element('p', 'card-description', d.description), footer);
  card.append(image, content);
  return card;
}
function dealCard(d) {
  const card = element('article', 'deal-card');
  const content = element('div', 'deal-content');
  content.append(element('span', 'deal-badge', d.badge), element('h3', '', d.name),
    element('p', '', d.description), button('Claim Deal', 'secondary', 'deal', d.id));
  card.append(photo(d.image, d.alt), content);
  return card;
}

// Catalogue search, filters and sorting.
function filteredDestinations() {
  const query = $('#query').value.trim().toLowerCase();
  const offer = $('#offer').value;
  const sort = $('#sort').value;
  const rows = destinations.filter(d =>
    `${d.name} ${d.description}`.toLowerCase().includes(query) &&
    (offer === 'all' || d.badge === offer) && (!state.savedOnly || state.saved.has(d.id)));
  if (sort === 'low') rows.sort((a,b) => a.price-b.price);
  if (sort === 'high') rows.sort((a,b) => b.price-a.price);
  if (sort === 'name') rows.sort((a,b) => a.name.localeCompare(b.name));
  return rows;
}
function render() {
  const rows = filteredDestinations();
  $('#destination-grid').replaceChildren(...rows.map(destinationCard));
  $('#results').textContent = `${rows.length} of ${destinations.length} destinations`;
  $('#empty').hidden = rows.length > 0;
  $('#saved-count').textContent = state.saved.size;
  $('#saved-toggle').setAttribute('aria-pressed', String(state.savedOnly));
}
function reset() {
  $('#query').value = '';
  $('#hero-query').value = '';
  $('#offer').value = 'all';
  $('#sort').value = 'original';
  state.savedOnly = false;
  render();
}
$('#query').addEventListener('input', render);
$('#offer').addEventListener('change', render);
$('#sort').addEventListener('change', render);
$('#reset').addEventListener('click', reset);
$('#empty-reset').addEventListener('click', reset);
$('#saved-toggle').addEventListener('click', () => { state.savedOnly = !state.savedOnly; render(); });
$('#hero-search').addEventListener('submit', event => {
  event.preventDefault();
  $('#query').value = $('#hero-query').value;
  $('#offer').value = 'all';
  state.savedOnly = false;
  render();
  $('#destinations').scrollIntoView();
  $('#query').focus({ preventScroll: true });
});

// Responsive navigation and keyboard handling.
function setMenu(open) {
  $('#nav').classList.toggle('open', open);
  $('#menu').setAttribute('aria-expanded', String(open));
  $('#menu').setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  $('#menu').querySelector('span').textContent = open ? 'close' : 'menu';
}
$('#menu').addEventListener('click', () => setMenu(!$('#nav').classList.contains('open')));
$('#nav').addEventListener('click', event => { if (event.target.closest('a,button')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#nav').classList.contains('open')) { setMenu(false); $('#menu').focus(); }
});
matchMedia('(min-width: 768px)').addEventListener('change', () => setMenu(false));

// Demo booking: no reservation, payment, or personal information transmission.
function localToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function updateEstimate() {
  const d = destinations.find(row => row.id === Number($('#booking-destination').value));
  const count = Number($('#travelers').value);
  $('#estimate').textContent = d && Number.isInteger(count) && count >= 1 && count <= 20
    ? `Illustrative starting estimate: ${money(d.price * count)} for ${count} traveler(s), assuming per-person pricing.` : 'Select a destination and valid traveler count.';
  $('#booking-status').textContent = '';
}
function openBooking(id, deal) {
  $('#booking-form').reset();
  $('#booking-destination').value = id === 'general' ? '' : id;
  $('#departure').min = localToday();
  $('#dialog-title').textContent = deal ? deal.name : 'Plan your trip';
  $('#booking-context').textContent = deal ? `${deal.badge} — ${deal.description} Offer eligibility is not verified.` : 'Prepare a sample travel enquiry.';
  updateEstimate();
  $('#booking').showModal();
}
$('#booking-destination').append(new Option('Choose a destination', ''), ...destinations.map(d => new Option(d.name, d.id)));
$('#booking-destination').addEventListener('change', updateEstimate);
$('#travelers').addEventListener('input', updateEstimate);
$('#departure').addEventListener('change', updateEstimate);
$('#close').addEventListener('click', () => $('#booking').close());
$('#booking-form').addEventListener('submit', event => {
  event.preventDefault();
  if ($('#departure').value < localToday()) { $('#booking-status').textContent = 'Choose today or a future departure date.'; return; }
  const d = destinations.find(row => row.id === Number($('#booking-destination').value));
  if (!d) return;
  $('#booking-status').textContent = `Demo enquiry prepared for ${d.name}, departing ${$('#departure').value}. Nothing has been booked or sent.`;
});
$('#newsletter').addEventListener('submit', event => {
  event.preventDefault();
  $('#newsletter-status').textContent = 'Demo form validated. No subscription was created or email sent.';
  event.target.reset();
});

document.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.save) {
    const id = Number(target.dataset.save);
    if (state.saved.has(id)) state.saved.delete(id); else state.saved.add(id);
    try { localStorage.setItem('simraworld-saved', JSON.stringify([...state.saved])); } catch { /* Session fallback. */ }
    render();
    const replacement = document.querySelector(`[data-save="${id}"]`);
    (replacement || $('#saved-toggle')).focus({ preventScroll: true });
    $('#notice').textContent = state.saved.has(id) ? 'Destination saved.' : 'Destination removed from saved list.';
  }
  if (target.dataset.book) openBooking(target.dataset.book);
  if (target.dataset.deal) openBooking('general', deals.find(d => d.id === Number(target.dataset.deal)));
  if (target.hasAttribute('data-info')) $('#information').showModal();
});
$('#deals-grid').replaceChildren(...deals.map(dealCard));
render();
