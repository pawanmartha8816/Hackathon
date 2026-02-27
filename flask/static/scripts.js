
// ─── BACKEND API ──────────────────────────────────────────
const API = 'http://localhost:5001';
let backendOnline = false;

/**
 * Thin fetch wrapper – returns parsed JSON or null on error.
 * Sets backendOnline flag so the UI can reflect connectivity.
 */
async function apiFetch(path, options = {}) {
  try {
    const res = await fetch(API + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!res.ok) throw new Error(res.status);
    backendOnline = true;
    return await res.json();
  } catch {
    backendOnline = false;
    return null;
  }
}

let transactions = [];
let currentPersona = 'roast';
let nudgeIdx = 0;
let budgetLimit = 3000;
let foodThreshold = 35; // Food spending threshold as percentage

const APP_COLORS = { Zomato: '#e55c3b', Swiggy: '#d48806', Blinkit: '#2563c4', Dunzo: '#3d7a56', Zepto: '#be3a68' };
const CATEGORY_COLORS = { 'food-delivery': '#e55c3b', groceries: '#2563c4', transport: '#d48806', entertainment: '#3d7a56', other: '#9c8b80' };
const EMOJIS = { Zomato: '🍕', Swiggy: '🛵', Blinkit: '⚡', Dunzo: '🏃', Zepto: '🟡', Groceries: '🛒', Transport: '🚗', Entertainment: '🎬', Other: '💳' };

// ─── SPENDING CATEGORIES ──────────────────────────────────
const SPENDING_CATEGORIES = {
  food: {
    name: 'Food',
    emoji: '🍔',
    color: '#e55c3b',
    apps: ['Zomato', 'Swiggy', 'Blinkit', 'Dunzo', 'Zepto', 'EatFit']
  },
  shopping: {
    name: 'Shopping',
    emoji: '🛍️',
    color: '#8b5cf6',
    apps: ['Amazon', 'Myntra', 'Flipkart']
  },
  insurance: {
    name: 'Insurance',
    emoji: '🛡️',
    color: '#ef4444',
    apps: ['Tata AIG', 'ICICI Lombard']
  },
  emi: {
    name: 'EMI',
    emoji: '📱',
    color: '#f59e0b',
    apps: ['Apple', 'LG', 'Flipkart']
  },
  groceries: {
    name: 'Groceries',
    emoji: '🛒',
    color: '#10b981',
    apps: ['DMart', 'BigBasket', 'Zepto', 'JioMart', 'Ratnadeep', 'BigBazaar', 'Reliance']
  },
  entertainment: {
    name: 'Entertainment',
    emoji: '🎬',
    color: '#3b82f6',
    apps: ['Netflix', 'Spotify', 'BookMyShow', 'Hotstar', 'Steam', 'BMS', 'Prime']
  },
  transport: {
    name: 'Transport',
    emoji: '🚗',
    color: '#d48806',
    apps: ['Ola', 'Uber', 'Rapido', 'Metro', 'IndiGo']
  }
};

const NUDGES = {
  roast: [
    "Partner, you're burning through your budget faster than a delivery driver burns fuel. ₹{spend} this month — that's {pct}% over your ₹{limit} limit. The Broke Biryani has officially been named after you. 🌵",
    "{orders} orders this month from {top_app}. At this point they should give you a parking spot. Your bank account filed a missing persons report for your savings. 🤠",
    "Quick math: ₹{spend} ÷ {orders} orders = ₹{avg} per 'I'll just order something small' decision. The math is not mathing in your favour, partner. 🔥",
  ],
  gentle: [
    "Hey! 😊 You've spent ₹{spend} on delivery this month — ₹{over} over your ₹{limit} budget. You're doing great overall! Even one home-cooked meal could save you ₹300+ this week.",
    "Small check-in! 🌱 Your {top_app} spend is leading this month. Totally normal — life gets busy. Want a quick recipe suggestion to balance things out?",
  ],
  desi: [
    "Beta, ₹{spend} on {top_app} this month? Hamare zamane mein poori family ka mahine bhar ka kharcha itna nahi tha. Chai banao, aa jaao. 🧘",
    "Arre yaar, {orders} orders? Meri maa {orders} baar bhi kitchen mein nahi gayi thi ek mahine mein. Aur wo 6 logon ka khana banati thi. Sochna padega. 😤",
  ],
  finance: [
    "Bro, ₹{spend}/month × 12 = ₹{annual}/yr. SIP at 12% CAGR × 20 yrs = ₹{compounded}. You're not buying {top_app}, you're short-selling your retirement. 📈",
    "Your {top_app} spend has {pct}% budget deviation. If only your index fund had that growth rate. Time to diversify — from delivery apps, at least. 💹",
  ],
  midnight: [
    "It's late. You're hungry. SpendSheriff gets it. But ₹{spend} this month says you're hungry a LOT. Eat the bread in the fridge. Your bank account says please. 🌙",
  ],
};

const SAMPLES = {
  moderate: [
    { date: '2026-02-01', app: 'Swiggy', amount: 180, cat: 'food-delivery' },
    { date: '2026-02-01', app: 'Amazon', amount: 450, cat: 'food-delivery' },
    { date: '2026-02-02', app: 'DMart', amount: 680, cat: 'groceries' },
    { date: '2026-02-03', app: 'Zomato', amount: 340, cat: 'food-delivery' },
    { date: '2026-02-05', app: 'Uber', amount: 145, cat: 'transport' },
    { date: '2026-02-06', app: 'Zomato', amount: 420, cat: 'food-delivery' },
    { date: '2026-02-06', app: 'Netflix', amount: 149, cat: 'entertainment' },
    { date: '2026-02-08', app: 'Swiggy', amount: 220, cat: 'food-delivery' },
    { date: '2026-02-09', app: 'BigBazaar', amount: 820, cat: 'groceries' },
    { date: '2026-02-10', app: 'Zomato', amount: 560, cat: 'food-delivery' },
    { date: '2026-02-10', app: 'Flipkart', amount: 1200, cat: 'food-delivery' },
    { date: '2026-02-12', app: 'Blinkit', amount: 280, cat: 'food-delivery' },
    { date: '2026-02-13', app: 'Zomato', amount: 380, cat: 'food-delivery' },
    { date: '2026-02-13', app: 'Prime', amount: 129, cat: 'entertainment' },
    { date: '2026-02-14', app: 'Swiggy', amount: 760, cat: 'food-delivery' },
    { date: '2026-02-14', app: 'Myntra', amount: 2500, cat: 'food-delivery' },
    { date: '2026-02-15', app: 'Reliance', amount: 540, cat: 'groceries' },
    { date: '2026-02-15', app: 'Ola', amount: 280, cat: 'transport' },
    { date: '2026-02-17', app: 'Zomato', amount: 240, cat: 'food-delivery' },
    { date: '2026-02-18', app: 'Tata AIG', amount: 5000, cat: 'food-delivery' },
    { date: '2026-02-19', app: 'Dunzo', amount: 200, cat: 'food-delivery' },
    { date: '2026-02-20', app: 'BMS', amount: 800, cat: 'entertainment' },
    { date: '2026-02-21', app: 'Zomato', amount: 380, cat: 'food-delivery' },
    { date: '2026-02-21', app: 'Apple', amount: 15000, cat: 'food-delivery' },
    { date: '2026-02-22', app: 'Swiggy', amount: 420, cat: 'food-delivery' },
    { date: '2026-02-24', app: 'Blinkit', amount: 200, cat: 'food-delivery' },
    { date: '2026-02-25', app: 'Zomato', amount: 560, cat: 'food-delivery' },
    { date: '2026-02-25', app: 'Ratnadeep', amount: 650, cat: 'groceries' },
    { date: '2026-02-27', app: 'Zomato', amount: 340, cat: 'food-delivery' },
  ],
  heavy: [
    { date: '2026-01-01', app: 'Zomato', amount: 450, cat: 'food-delivery' },
    { date: '2026-01-02', app: 'Swiggy', amount: 380, cat: 'food-delivery' },
    { date: '2026-01-03', app: 'Zomato', amount: 620, cat: 'food-delivery' },
    { date: '2026-01-05', app: 'Blinkit', amount: 340, cat: 'food-delivery' },
    { date: '2026-01-06', app: 'Zomato', amount: 480, cat: 'food-delivery' },
    { date: '2026-01-07', app: 'Swiggy', amount: 560, cat: 'food-delivery' },
    { date: '2026-01-08', app: 'Zomato', amount: 390, cat: 'food-delivery' },
    { date: '2026-01-09', app: 'Dunzo', amount: 280, cat: 'food-delivery' },
    { date: '2026-01-10', app: 'Zomato', amount: 740, cat: 'food-delivery' },
    { date: '2026-01-12', app: 'Swiggy', amount: 320, cat: 'food-delivery' },
    { date: '2026-01-14', app: 'Zomato', amount: 510, cat: 'food-delivery' },
    { date: '2026-01-15', app: 'Blinkit', amount: 450, cat: 'food-delivery' },
    { date: '2026-01-17', app: 'Zomato', amount: 680, cat: 'food-delivery' },
    { date: '2026-01-19', app: 'Swiggy', amount: 430, cat: 'food-delivery' },
    { date: '2026-01-20', app: 'Zomato', amount: 390, cat: 'food-delivery' },
    { date: '2026-01-21', app: 'Zepto', amount: 310, cat: 'food-delivery' },
    { date: '2026-01-22', app: 'Zomato', amount: 560, cat: 'food-delivery' },
    { date: '2026-01-24', app: 'Swiggy', amount: 420, cat: 'food-delivery' },
    { date: '2026-01-25', app: 'Zomato', amount: 480, cat: 'food-delivery' },
    { date: '2026-01-26', app: 'Blinkit', amount: 360, cat: 'food-delivery' },
    { date: '2026-01-27', app: 'Zomato', amount: 740, cat: 'food-delivery' },
    { date: '2026-01-28', app: 'Swiggy', amount: 380, cat: 'food-delivery' },
    { date: '2026-01-29', app: 'Zomato', amount: 520, cat: 'food-delivery' },
    { date: '2026-01-30', app: 'Dunzo', amount: 290, cat: 'food-delivery' },
    { date: '2026-01-31', app: 'Zomato', amount: 650, cat: 'food-delivery' },
  ],
  disciplined: [
    { date: '2025-12-02', app: 'DMart', amount: 1240, cat: 'groceries' },
    { date: '2025-12-05', app: 'Swiggy', amount: 180, cat: 'food-delivery' },
    { date: '2025-12-09', app: 'BigBazaar', amount: 870, cat: 'groceries' },
    { date: '2025-12-12', app: 'Zomato', amount: 240, cat: 'food-delivery' },
    { date: '2025-12-15', app: 'Uber', amount: 320, cat: 'transport' },
    { date: '2025-12-16', app: 'Reliance', amount: 640, cat: 'groceries' },
    { date: '2025-12-19', app: 'Swiggy', amount: 160, cat: 'food-delivery' },
    { date: '2025-12-23', app: 'Zomato', amount: 380, cat: 'food-delivery' },
    { date: '2025-12-26', app: 'Blinkit', amount: 120, cat: 'food-delivery' },
    { date: '2025-12-28', app: 'DMart', amount: 980, cat: 'groceries' },
  ],
};

// ─── COMPUTED METRICS ─────────────────────────────────────
function getMetrics() {
  const foodTx = transactions.filter(t => t.cat === 'food-delivery');
  const totalSpend = foodTx.reduce((s, t) => s + t.amount, 0);
  const orders = foodTx.length;
  const avg = orders ? Math.round(totalSpend / orders) : 0;
  const appTotals = {};
  foodTx.forEach(t => { appTotals[t.app] = (appTotals[t.app] || 0) + t.amount });
  const topApp = Object.entries(appTotals).sort((a, b) => b[1] - a[1])[0];
  const over = Math.max(0, totalSpend - budgetLimit);
  const pct = budgetLimit ? Math.round(totalSpend / budgetLimit * 100) : 0;
  const annual = totalSpend * 12;
  const compounded = Math.round(annual * Math.pow(1.12, 20));
  return { totalSpend, orders, avg, topApp: topApp ? topApp[0] : 'Zomato', topAmt: topApp ? topApp[1] : 0, over, pct, annual, compounded, appTotals };
}

// ─── CATEGORY METRICS ─────────────────────────────────────
function getCategoryMetrics() {
  const catTotals = {};
  // Initialize all categories with 0
  Object.keys(SPENDING_CATEGORIES).forEach(key => {
    catTotals[SPENDING_CATEGORIES[key].name] = 0;
  });
  
  // Aggregate spending by category
  transactions.forEach(t => {
    let categorized = false;
    
    // First priority: use Type field from CSV if it exists
    if (t.type) {
      const expectedCatName = t.type;
      if (catTotals.hasOwnProperty(expectedCatName)) {
        catTotals[expectedCatName] = (catTotals[expectedCatName] || 0) + t.amount;
        categorized = true;
      }
    }
    
    // Fallback: match by merchant if Type wasn't available or mapped
    if (!categorized) {
      for (const [key, cat] of Object.entries(SPENDING_CATEGORIES)) {
        if (cat.apps.includes(t.app)) {
          catTotals[cat.name] = (catTotals[cat.name] || 0) + t.amount;
          categorized = true;
          break;
        }
      }
    }
    
    // If still not categorized, count as "Other"
    if (!categorized) {
      catTotals['Other'] = (catTotals['Other'] || 0) + t.amount;
    }
  });
  
  // Remove zero entries
  Object.keys(catTotals).forEach(key => {
    if (catTotals[key] === 0) delete catTotals[key];
  });
  
  const totalSpend = Object.values(catTotals).reduce((s, v) => s + v, 0);
  const foodSpend = catTotals['Food'] || 0;
  const foodPercentage = totalSpend ? Math.round((foodSpend / totalSpend) * 100) : 0;
  
  return { catTotals, totalSpend, foodSpend, foodPercentage };
}

// ─── RENDER FUNCTIONS ─────────────────────────────────────
function renderDashboard() {
  if (!transactions.length) { renderEmptyDashboard(); return; }
  const m = getMetrics();

  // Stat cards
  animCount('stat-spend', '₹', m.totalSpend);
  animCount('stat-orders', '', m.orders);
  animCount('stat-cook', '', transactions.filter(t => t.cat === 'groceries').length);

  document.getElementById('stat-spend-pill').textContent = m.pct > 100 ? `▲ ${m.pct - 100}% over` : `${m.pct}% used`;
  document.getElementById('stat-spend-pill').className = 'pill ' + (m.pct > 100 ? 'pill-r' : m.pct > 80 ? 'pill-a' : 'pill-g');
  document.getElementById('stat-orders-pill').textContent = m.orders + ' total';
  document.getElementById('stat-cook-pill').textContent = 'Saved ≈ ₹' + (transactions.filter(t => t.cat === 'groceries').length * 120);

  // Budget gauge
  document.getElementById('budget-spent').textContent = '₹' + m.totalSpend.toLocaleString();
  document.getElementById('budget-limit-display').textContent = '₹' + budgetLimit.toLocaleString();
  document.getElementById('budget-pill').textContent = m.over > 0 ? '₹' + m.over.toLocaleString() + ' over' : 'Within budget';
  document.getElementById('budget-pill').className = 'pill ' + (m.over > 0 ? 'pill-r' : 'pill-g');
  setTimeout(() => { document.getElementById('budget-gauge').style.width = Math.min(m.pct * 0.9, 95) + '%' }, 300);

  // Bar chart
  renderBarChart(m);
  
  // Category pie chart with threshold
  const catMetrics = getCategoryMetrics();
  renderCategoryPie('category-pie-svg', catMetrics.catTotals, catMetrics.foodPercentage, 65, 65);
  document.getElementById('category-center-val').textContent = '₹' + catMetrics.totalSpend.toLocaleString();
  renderCategoryLegend('category-legend', catMetrics.catTotals, catMetrics.foodPercentage);
  checkThresholdAlert(catMetrics.foodPercentage);
  document.getElementById('threshold-pill').textContent = `Food: ${catMetrics.foodPercentage}%`;
  
  // App progress
  renderAppProg(m.appTotals, m.totalSpend);
  // Heatmap
  renderHeatmap();
  // Spike label
  const weeks = getWeeklyData(m);
  const maxWk = weeks.reduce((a, b) => a.delivery > b.delivery ? a : b, { delivery: 0 });
  document.getElementById('spike-label').textContent = maxWk.week + ' spike detected';
  // Nudge
  updateNudge(m);
}

function renderEmptyDashboard() {
  ['stat-spend', 'stat-orders', 'stat-cook'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = id === 'stat-spend' ? '₹0' : '0';
  });
  ['stat-spend-pill', 'stat-orders-pill', 'stat-cook-pill'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.textContent = 'No data'; el.className = 'pill pill-n' }
  });
  document.getElementById('live-nudge').textContent = 'Add data to generate personalized wellness insights.';
  document.getElementById('nudge-trigger').textContent = 'Waiting for data…';
  renderHeatmap();
}

function getWeeklyData(m) {
  const weeks = [{ week: 'W1', delivery: 0, grocery: 0, other: 0 }, { week: 'W2', delivery: 0, grocery: 0, other: 0 }, { week: 'W3', delivery: 0, grocery: 0, other: 0 }, { week: 'W4', delivery: 0, grocery: 0, other: 0 }];
  transactions.forEach(t => {
    const d = new Date(t.date), day = d.getDate(), wi = Math.min(Math.floor((day - 1) / 7), 3);
    if (t.cat === 'food-delivery') weeks[wi].delivery += t.amount;
    else if (t.cat === 'groceries') weeks[wi].grocery += t.amount;
    else weeks[wi].other += t.amount;
  });
  return weeks;
}

function renderBarChart(m) {
  const chart = document.getElementById('bar-chart');
  const weeks = transactions.length ? getWeeklyData(m) : [
    { week: 'W1', delivery: 680, grocery: 950, other: 370 },
    { week: 'W2', delivery: 920, grocery: 840, other: 280 },
    { week: 'W3', delivery: 740, grocery: 1100, other: 560 },
    { week: 'W4', delivery: 1940, grocery: 680, other: 210 },
  ];
  const max = Math.max(...weeks.map(d => d.delivery + d.grocery + d.other), 1);
  const H = 130;
  const gridHtml = `<div class="bc-grid"><div class="bc-line"></div><div class="bc-line"></div><div class="bc-line"></div><div class="bc-line"></div></div>`;
  const barsHtml = weeks.map((d, i) => {
    const dh = (d.delivery / max) * H, gh = (d.grocery / max) * H, oh = (d.other / max) * H;
    return `<div class="bc-col">
      <div class="bc-bars">
        <div class="bc-bar" style="height:${oh}px;background:var(--border2);animation-delay:${i * .08}s" title="Other ₹${d.other}"></div>
        <div class="bc-bar" style="height:${gh}px;background:var(--blue);opacity:.7;animation-delay:${i * .08 + .05}s" title="Grocery ₹${d.grocery}"></div>
        <div class="bc-bar" style="height:${dh}px;background:var(--coral);animation-delay:${i * .08 + .1}s" title="Delivery ₹${d.delivery}"></div>
      </div>
      <span class="bc-label">${d.week}</span>
    </div>`;
  }).join('');
  chart.innerHTML = gridHtml + barsHtml;
}

function renderDonut(svgId, dataObj, cx = 65, cy = 65) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const entries = Object.entries(dataObj).filter(([, v]) => v > 0);
  if (!entries.length) { svg.innerHTML = ''; return; }
  const total = entries.reduce((s, [, v]) => s + v, 0);
  // Scale radii based on cx size
  const r = Math.round(cx * 0.845), ri = Math.round(cx * 0.553);
  let angle = -Math.PI / 2;
  const colors = ['#e55c3b', '#d48806', '#2563c4', '#3d7a56', '#be3a68', '#78716c'];
  const paths = entries.map(([name, val], i) => {
    const sweep = (val / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
    angle += sweep;
    const x2 = cx + r * Math.cos(angle), y2 = cy + r * Math.sin(angle);
    const xi1 = cx + ri * Math.cos(angle - sweep), yi1 = cy + ri * Math.sin(angle - sweep);
    const xi2 = cx + ri * Math.cos(angle), yi2 = cy + ri * Math.sin(angle);
    const lg = sweep > Math.PI ? 1 : 0;
    const c = APP_COLORS[name] || CATEGORY_COLORS[name] || colors[i % colors.length];
    return `<path d="M${x1},${y1} A${r},${r} 0 ${lg},1 ${x2},${y2} L${xi2},${yi2} A${ri},${ri} 0 ${lg},0 ${xi1},${yi1} Z" fill="${c}" class="bc-bar" style="animation-delay:${i * .1}s;cursor:pointer;transition:opacity .2s" onmouseenter="this.style.opacity='.8'" onmouseleave="this.style.opacity='1'" title="${name}: ₹${val}"/>`;
  }).join('');
  svg.innerHTML = paths;
}

function renderDonutLegend(elId, dataObj) {
  const el = document.getElementById(elId);
  if (!el) return;
  const entries = Object.entries(dataObj).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  const colors = ['#e55c3b', '#d48806', '#2563c4', '#3d7a56', '#be3a68', '#78716c'];
  el.innerHTML = entries.slice(0, 5).map(([name, val], i) => {
    const c = APP_COLORS[name] || CATEGORY_COLORS[name] || colors[i % colors.length];
    return `<div class="dleg">
      <div class="dleg-dot" style="background:${c}"></div>
      <div class="dleg-name">${EMOJIS[name] || '💳'} ${name}</div>
      <div class="dleg-amt">₹${val.toLocaleString()}</div>
      <div class="dleg-pct">${Math.round(val / total * 100)}%</div>
    </div>`;
  }).join('');
}

// ─── CATEGORY PIE CHART WITH THRESHOLD ────────────────────
function renderCategoryPie(svgId, catTotals, foodPercentage, cx = 65, cy = 65) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  
  const entries = Object.entries(catTotals).filter(([, v]) => v > 0);
  if (!entries.length) { svg.innerHTML = ''; return; }
  
  const total = entries.reduce((s, [, v]) => s + v, 0);
  const r = Math.round(cx * 0.85);
  let angle = -Math.PI / 2;
  
  // Get colors from category definitions
  const getCategoryColor = (catName) => {
    for (const [key, cat] of Object.entries(SPENDING_CATEGORIES)) {
      if (cat.name === catName) return cat.color;
    }
    return '#78716c'; // fallback color
  };
  
  // MARK1: Threshold limit position
  const mark1Angle = -Math.PI / 2 + (foodThreshold / 100) * 2 * Math.PI;
  const mark1X1 = cx + (r + 8) * Math.cos(mark1Angle);
  const mark1Y1 = cy + (r + 8) * Math.sin(mark1Angle);
  const mark1X2 = cx + (r + 25) * Math.cos(mark1Angle);
  const mark1Y2 = cy + (r + 25) * Math.sin(mark1Angle);
  
  // MARK2: Actual food spending position
  const mark2Angle = -Math.PI / 2 + (foodPercentage / 100) * 2 * Math.PI;
  const mark2X1 = cx + (r + 8) * Math.cos(mark2Angle);
  const mark2Y1 = cy + (r + 8) * Math.sin(mark2Angle);
  const mark2X2 = cx + (r + 25) * Math.cos(mark2Angle);
  const mark2Y2 = cy + (r + 25) * Math.sin(mark2Angle);
  
  // Create pie slices
  const paths = entries.map(([catName, val], i) => {
    const sweep = (val / total) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
    angle += sweep;
    const x2 = cx + r * Math.cos(angle), y2 = cy + r * Math.sin(angle);
    const lg = sweep > Math.PI ? 1 : 0;
    const c = getCategoryColor(catName);
    
    return `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${lg},1 ${x2},${y2} Z" fill="${c}" class="bc-bar" style="animation-delay:${i * .1}s;cursor:pointer;transition:opacity .2s" onmouseenter="this.style.opacity='.7'" onmouseleave="this.style.opacity='1'" title="${catName}: ₹${val.toLocaleString()} (${Math.round(val / total * 100)}%)"/>`;
  }).join('');
  
  // MARK1: Threshold limit line (solid, blue)
  const mark1Line = `<line x1="${cx}" y1="${cy}" x2="${mark1X2}" y2="${mark1Y2}" stroke="#3b82f6" stroke-width="2.5" opacity="0.8"/>
    <circle cx="${mark1X1}" cy="${mark1Y1}" r="5" fill="#3b82f6" opacity="0.9"/>
    <text x="${mark1X2 + 6}" y="${mark1Y2 - 3}" font-size="10" font-weight="bold" fill="#3b82f6">mark1<tspan x="${mark1X2 + 6}" dy="12" font-size="9" fill="#3b82f6">${foodThreshold}%</tspan></text>`;
  
  // MARK2: Actual food spending line (dashed, red)
  const mark2Line = `<line x1="${cx}" y1="${cy}" x2="${mark2X2}" y2="${mark2Y2}" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="4,4" opacity="0.8"/>
    <circle cx="${mark2X1}" cy="${mark2Y1}" r="5" fill="#ef4444" opacity="0.9"/>
    <text x="${mark2X2 + 6}" y="${mark2Y2 - 3}" font-size="10" font-weight="bold" fill="#ef4444">mark2<tspan x="${mark2X2 + 6}" dy="12" font-size="9" fill="#ef4444">${foodPercentage}%</tspan></text>`;
  
  svg.innerHTML = paths + mark1Line + mark2Line;
}

function renderCategoryLegend(elId, catTotals, foodPercentage) {
  const el = document.getElementById(elId);
  if (!el) return;
  
  const entries = Object.entries(catTotals).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  
  const getCategoryDetalils = (catName) => {
    for (const [key, cat] of Object.entries(SPENDING_CATEGORIES)) {
      if (cat.name === catName) return { emoji: cat.emoji, color: cat.color };
    }
    return { emoji: '💳', color: '#78716c' };
  };
  
  el.innerHTML = entries.map(([catName, val]) => {
    const details = getCategoryDetalils(catName);
    const pct = Math.round(val / total * 100);
    const isThreshold = catName === 'Food' ? `<span style="color:#ff6b6b;font-weight:bold;margin-left:4px">▼ ${pct}% (threshold: ${foodThreshold}%)</span>` : '';
    
    return `<div class="dleg">
      <div class="dleg-dot" style="background:${details.color}"></div>
      <div class="dleg-name">${details.emoji} ${catName}${isThreshold}</div>
      <div class="dleg-amt">₹${val.toLocaleString()}</div>
      <div class="dleg-pct">${pct}%</div>
    </div>`;
  }).join('') + `<div class="dleg" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);opacity:0.9">
    <div style="font-size:11px;color:var(--muted);display:flex;flex-direction:column;gap:6px">
      <div style="display:flex;align-items:center;gap:6px"><span style="width:6px;height:6px;background:#3b82f6;border-radius:50%"></span><strong style="color:#3b82f6">mark1</strong> = Threshold limit (${foodThreshold}%)</div>
      <div style="display:flex;align-items:center;gap:6px"><span style="width:6px;height:6px;background:#ef4444;border-radius:50%"></span><strong style="color:#ef4444">mark2</strong> = Actual food spend (${foodPercentage}%)</div>
    </div>
  </div>`;
}

function renderAppProg(appTotals, total) {
  const el = document.getElementById('app-prog');
  if (!el) return;
  const entries = Object.entries(appTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = entries[0] ? entries[0][1] : 1;
  const colors = ['#e55c3b', '#d48806', '#2563c4', '#3d7a56', '#be3a68'];
  el.innerHTML = entries.map(([name, val], i) => `
    <div class="ap-row">
      <div class="ap-icon" style="background:${(APP_COLORS[name] || colors[i % colors.length]) + '22'}">${EMOJIS[name] || '💳'}</div>
      <div class="ap-info">
        <div class="ap-header">
          <div class="ap-name">${name}</div>
          <div class="ap-amt">₹${val.toLocaleString()}</div>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:0%;background:${APP_COLORS[name] || colors[i % colors.length]}" data-w="${Math.round(val / max * 100)}"></div></div>
      </div>
    </div>`).join('');
  setTimeout(() => { document.querySelectorAll('[data-w]').forEach(el => { el.style.width = el.dataset.w + '%' }) }, 250);
}

function renderHeatmap() {
  const el = document.getElementById('heatmap');
  if (!el) return;
  const dailySpend = {};
  transactions.forEach(t => { if (t.cat === 'food-delivery') dailySpend[t.date] = (dailySpend[t.date] || 0) + t.amount });
  const maxDay = Math.max(...Object.values(dailySpend), 1);
  const colors = ['var(--bg)', '#fdddd4', '#f9aa8e', 'var(--coral2)', 'var(--coral)'];
  const cells = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(2026, 1, i + 1);
    const key = d.toISOString().split('T')[0];
    const val = dailySpend[key] || 0;
    const level = val === 0 ? 0 : val < 200 ? 1 : val < 400 ? 2 : val < 600 ? 3 : 4;
    return `<div class="heat-cell" style="background:${colors[level]};border:1px solid var(--border)" title="Feb ${i + 1}: ${val ? '₹' + val : 'No orders'}" onclick="showToast('📅 Feb ${i + 1}','${val ? 'Spent ₹' + val + ' on food delivery' : 'No delivery orders — great day! 🎉'}')"></div>`;
  });
  el.innerHTML = cells.join('');
}

function renderAnalyticsPage() {
  const m = getMetrics();
  // Category totals
  const catTotals = {};
  transactions.forEach(t => { catTotals[t.cat] = (catTotals[t.cat] || 0) + t.amount });
  const catTotal = Object.values(catTotals).reduce((s, v) => s + v, 0);
  const progEl = document.getElementById('analytics-prog');
  if (progEl) {
    const entries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    const maxVal = entries[0] ? entries[0][1] : 1;
    progEl.innerHTML = entries.map(([cat, val]) => `
      <div class="ap-row">
        <div class="ap-icon" style="background:${CATEGORY_COLORS[cat] || '#aaa'}22">💳</div>
        <div class="ap-info">
          <div class="ap-header"><div class="ap-name">${cat}</div><div class="ap-amt">₹${val.toLocaleString()}</div></div>
          <div class="prog-track"><div class="prog-fill" style="width:0%;background:${CATEGORY_COLORS[cat] || '#aaa'}" data-w="${Math.round(val / maxVal * 100)}"></div></div>
        </div>
      </div>`).join('');
    setTimeout(() => { document.querySelectorAll('[data-w]').forEach(e => { e.style.width = e.dataset.w + '%' }) }, 200);
  }
  renderDonut('analytics-donut', catTotals, 75, 75);
  document.getElementById('an-center').textContent = '₹' + catTotal.toLocaleString();
  renderDonutLegend('analytics-legend', catTotals);

  // Timeline
  const tc = document.getElementById('timeline-chart');
  if (tc) {
    const dailyMap = {};
    transactions.filter(t => t.cat === 'food-delivery').forEach(t => { dailyMap[t.date] = (dailyMap[t.date] || 0) + t.amount });
    const days = Object.entries(dailyMap).sort((a, b) => a[0].localeCompare(b[0])).slice(-20);
    document.getElementById('an-range').textContent = days.length + ' days';
    const maxV = Math.max(...days.map(d => d[1]), 1); const H = 110;
    tc.innerHTML = `<div class="bc-grid"><div class="bc-line"></div><div class="bc-line"></div><div class="bc-line"></div></div>` +
      days.map(([d, v], i) => {
        const h = (v / maxV) * H;
        const dd = d.split('-')[2];
        return `<div class="bc-col"><div class="bc-bars"><div class="bc-bar" style="height:${h}px;background:${v > 400 ? 'var(--coral)' : 'var(--blue)'};opacity:.8;animation-delay:${i * .03}s" title="${d}: ₹${v}"></div></div><span class="bc-label" style="font-size:8.5px">${dd}</span></div>`;
      }).join('');
  }
  // Insights
  renderInsights(m);
}

function renderInsights(m) {
  const el = document.getElementById('insights-grid');
  if (!el || !m) return;
  const insights = [
    { icon: '⚠️', bg: 'var(--rose-bg)', title: 'Top App: ' + m.topApp, text: `₹${m.topAmt.toLocaleString()} — ${Math.round(m.topAmt / (m.totalSpend || 1) * 100)}% of your total delivery spend this month.` },
    { icon: '💰', bg: 'var(--green-bg)', title: 'Potential Savings', text: `Cutting 2 orders/week saves ₹${Math.round(m.avg * 8).toLocaleString()}/month — ₹${Math.round(m.avg * 96).toLocaleString()}/year if invested.` },
    { icon: '📊', bg: 'var(--blue-bg)', title: 'Avg Order Value', text: `₹${m.avg} per order. ${m.avg > 200 ? 'Higher than average — consider smaller combo orders.' : 'Reasonable size — keep it up!'}` },
  ];
  el.innerHTML = insights.map(ins => `
    <div class="insight-card">
      <div class="ins-icon" style="background:${ins.bg}">${ins.icon}</div>
      <div><div class="ins-title">${ins.title}</div><div class="ins-text">${ins.text}</div></div>
    </div>`).join('');
}

function renderTransactions(filter = 'all') {
  const tbody = document.getElementById('tx-tbody');
  if (!tbody) return;
  const filtered = filter === 'all' ? transactions : transactions.filter(t => t.cat === filter);
  document.getElementById('tx-count-label').textContent = filtered.length + ' records';
  document.getElementById('sb-tx-count').textContent = transactions.length;
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="es-icon">📋</div><div class="es-title">No transactions yet</div><div class="es-sub">Upload a file or add transactions manually in the Upload Data section.</div></div></td></tr>`;
    return;
  }
  const nudged = new Set(transactions.filter(t => t.cat === 'food-delivery' && t.amount > 250).map(t => t.date + t.app));
  tbody.innerHTML = [...filtered].reverse().map(t => `
    <tr>
      <td style="color:var(--muted);font-size:12px">${t.date}</td>
      <td><div style="display:flex;align-items:center;gap:9px">
        <div style="width:32px;height:32px;border-radius:9px;background:${(APP_COLORS[t.app] || '#aaa') + '18'};display:flex;align-items:center;justify-content:center;font-size:16px">${EMOJIS[t.app] || '💳'}</div>
        <div><div style="font-size:13px;font-weight:600;color:var(--ink2)">${t.app}</div><div style="font-size:11px;color:var(--muted)">${t.note || ''}</div></div>
      </div></td>
      <td><span class="pill ${t.cat === 'food-delivery' ? 'pill-r' : t.cat === 'groceries' ? 'pill-g' : 'pill-n'}">${t.cat}</span></td>
      <td style="font-weight:700;font-size:13.5px;color:${t.cat === 'food-delivery' ? 'var(--coral)' : 'var(--ink2)'}">₹${t.amount}</td>
      <td>${nudged.has(t.date + t.app) ? '<span class="pill pill-a">🤠 Nudged</span>' : '<span style="color:var(--muted);font-size:12px">—</span>'}</td>
    </tr>`).join('');
}

function renderNudgeSamples() {
  const el = document.getElementById('nudge-samples');
  if (!el) return;
  const samples = [
    { emoji: '🔥', type: 'Roast Mode', text: '"34 orders this month. At this point Zomato should name a dish after you. The Broke Biryani."', action: 'Savage humor trigger' },
    { emoji: '🤗', type: 'Gentle Nudge', text: '"Hey! You\'ve spent ₹4,280 this month. One home-cooked meal this week = ₹300 saved! 🥘"', action: 'Warm & encouraging' },
    { emoji: '🧘', type: 'Desi Uncle', text: '"Beta, hamare zamane mein poori family ka dinner ₹100 mein. Aaj aap akele ₹340. Sochna padega."', action: 'Classic Hinglish guilt' },
    { emoji: '📈', type: 'Finance Bro', text: '"₹4K/month × 12 × 12% CAGR × 20 yrs = ₹41 LAKH. You\'re short-selling your retirement, bro."', action: 'Investment framing' },
    { emoji: '🌙', type: 'Midnight Coach', text: '"11:45 PM order. SpendSheriff doesn\'t judge — but your bank does. Eat the bread in the fridge."', action: 'Time-aware trigger' },
    { emoji: '🏆', type: 'Achievement', text: '"UNLOCKED 🏆 Delivery Royalty — You\'ve spent more on food apps than your gym deposit. Speedrun."', action: 'Gamified humor' },
  ];
  el.innerHTML = samples.map(s => `
    <div class="card" style="cursor:pointer;transition:all .2s" onmouseenter="this.style.boxShadow='var(--shadow)';this.style.transform='translateY(-2px)'" onmouseleave="this.style.boxShadow='';this.style.transform=''" onclick="showToast('${s.emoji} ${s.type}','${s.text.replace(/'/g, "\'")}')">
      <div style="font-size:28px;margin-bottom:8px">${s.emoji}</div>
      <div style="font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--coral);margin-bottom:8px">${s.type}</div>
      <div style="font-size:13px;line-height:1.55;color:var(--ink2);font-style:italic;margin-bottom:10px">${s.text}</div>
      <div style="font-size:11px;color:var(--muted)">⚡ Click to preview as toast · ${s.action}</div>
    </div>`).join('');
}

function renderGoals() {
  const goals = [
    { emoji: '🏠', name: 'Emergency Fund', target: 50000, current: 18000, color: 'var(--blue)' },
    { emoji: '✈️', name: 'Goa Trip', target: 15000, current: 9200, color: 'var(--green)' },
    { emoji: '💻', name: 'New Laptop', target: 80000, current: 24000, color: 'var(--amber)' },
    { emoji: '📉', name: 'Cut Delivery Budget 20%', target: 3000, current: budgetLimit, color: 'var(--coral)' },
  ];
  const el = document.getElementById('goals-list');
  if (el) el.innerHTML = goals.map(g => {
    const pct = Math.min(Math.round(g.current / g.target * 100), 100);
    return `<div class="goal-item">
      <div class="goal-em">${g.emoji}</div>
      <div class="goal-info">
        <div class="goal-name">${g.name}</div>
        <div class="goal-row">
          <div class="prog-track" style="flex:1"><div class="prog-fill" style="width:${pct}%;background:${g.color}"></div></div>
          <span class="goal-pct">₹${g.current.toLocaleString()} / ₹${g.target.toLocaleString()}</span>
        </div>
      </div>
      <span class="pill ${pct > 70 ? 'pill-g' : 'pill-b'}">${pct}%</span>
    </div>`;
  }).join('');
  const badges = [
    { emoji: '🥘', name: 'Home Chef', earned: false },
    { emoji: '💰', name: 'Saver Week', earned: true },
    { emoji: '🏆', name: 'Budget Pro', earned: false },
    { emoji: '🔥', name: '7-Day Streak', earned: false },
    { emoji: '🎯', name: 'Goal Crusher', earned: true },
    { emoji: '🌙', name: 'No Late Night', earned: false },
  ];
  const bel = document.getElementById('badges');
  if (bel) bel.innerHTML = badges.map(b => `
    <div style="display:flex;flex-direction:column;align-items:center;gap:5px;padding:12px 8px;border-radius:var(--r-sm);border:1.5px solid ${b.earned ? 'rgba(61,122,86,.25)' : 'var(--border)'};background:${b.earned ? 'var(--green-bg)' : 'var(--surface2)'};font-size:11.5px;font-weight:600;color:${b.earned ? 'var(--green)' : 'var(--muted)'}">
      <span style="font-size:22px;${b.earned ? '' : 'filter:grayscale(1) opacity(.5)'}">${b.emoji}</span>${b.name}
    </div>`).join('');
}

function renderConfig() {
  const apps = [{ name: 'Zomato', emoji: '🍕', on: true }, { name: 'Swiggy', emoji: '🛵', on: true }, { name: 'Blinkit', emoji: '⚡', on: true }, { name: 'Dunzo', emoji: '🏃', on: false }, { name: 'Zepto', emoji: '🟡', on: true }];
  const el = document.getElementById('app-toggles');
  if (el) el.innerHTML = apps.map((a, i) => `
    <div class="cfg-row" style="${i === apps.length - 1 ? 'border:none' : ''}">
      <div class="cfg-label">${a.emoji} ${a.name}</div>
      <label class="toggle"><input type="checkbox" ${a.on ? 'checked' : ''}><div class="ttrack"></div><div class="tthumb"></div></label>
    </div>`).join('');
}

async function renderNotifications() {
  const el = document.getElementById('notif-card');
  if (!el) return;
  // Try to get live alerts from backend
  const data = await apiFetch('/notifications');
  const items = data || [
    { icon: '🔥', bg: 'var(--rose-bg)', title: 'Roast Alert', msg: 'Your Zomato spend just crossed ₹2,000 this month. You\'re 66% to your ₹3,000 limit.', time: 'Today 11:42 PM' },
    { icon: '⚠️', bg: 'var(--amber-bg)', title: 'Weekly Limit Reached', msg: 'You\'ve placed 5 orders this week — your configured limit. Sheriff is watching closely.', time: 'Yesterday 3:12 PM' },
    { icon: '✅', bg: 'var(--green-bg)', title: 'Great Day!', msg: 'No food delivery today. Cook-at-home streak: 3 days! You saved approximately ₹240.', time: '24 Feb' },
    { icon: '📊', bg: 'var(--blue-bg)', title: 'Weekly Report', msg: 'Last week: ₹740 on delivery (within budget!), 6 orders, avg ₹123/order. Keep it up!', time: '23 Feb' },
  ];
  el.innerHTML = `<div class="card-hd"><div class="card-title">Notification History</div><span class="pill pill-n">${items.length} alerts</span></div>` +
    items.map(n => `<div class="notif-item">
      <div class="notif-icon" style="background:${n.bg}">${n.icon}</div>
      <div style="flex:1"><div style="font-size:13px;font-weight:700;color:var(--ink);margin-bottom:3px">${n.title}</div><div style="font-size:12.5px;color:var(--muted);line-height:1.4">${n.msg}</div></div>
      <div style="font-size:11px;color:var(--faint);white-space:nowrap;flex-shrink:0">${n.time}</div>
    </div>`).join('');
}

// ─── MANUAL ENTRY ─────────────────────────────────────────
async function addManualTx() {
  const date = document.getElementById('m-date').value;
  const app = document.getElementById('m-app').value;
  const amount = parseFloat(document.getElementById('m-amount').value);
  const cat = document.getElementById('m-cat').value;
  const note = document.getElementById('m-note').value;
  if (!date || !app || !amount || amount <= 0) { showToast('⚠️ Validation', 'Please fill in date, merchant, and a valid amount.'); return; }
  const tx = { date, app, amount, cat, note };
  transactions.push(tx);
  document.getElementById('m-amount').value = '';
  document.getElementById('m-note').value = '';
  renderManualTable();
  showToast('✅ Added', '₹' + amount + ' from ' + app + ' recorded.');
  // Persist to backend (no-op if offline)
  await apiFetch('/manual', { method: 'POST', body: JSON.stringify(tx) });
}

function renderManualTable() {
  const tbody = document.getElementById('manual-tbody');
  if (!tbody) return;
  if (!transactions.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--muted);font-size:13px">No transactions yet</td></tr>';
    return;
  }
  tbody.innerHTML = [...transactions].reverse().slice(0, 20).map((t, i) => `
    <tr>
      <td style="font-size:12px;color:var(--muted)">${t.date}</td>
      <td style="font-weight:600;font-size:13px">${EMOJIS[t.app] || '💳'} ${t.app}</td>
      <td><span class="pill ${t.cat === 'food-delivery' ? 'pill-r' : t.cat === 'groceries' ? 'pill-g' : 'pill-n'}" style="font-size:10px">${t.cat}</span></td>
      <td style="font-weight:700;color:${t.cat === 'food-delivery' ? 'var(--coral)' : 'var(--ink2)'}">₹${t.amount}</td>
      <td><button onclick="removeTx(${transactions.length - 1 - i})" style="background:none;border:none;cursor:pointer;color:var(--muted);font-size:14px;line-height:1" title="Remove">✕</button></td>
    </tr>`).join('');
}

async function removeTx(idx) {
  transactions.splice(idx, 1);
  renderManualTable();
  await apiFetch('/delete-transaction', { method: 'DELETE', body: JSON.stringify({ index: idx }) });
}

async function clearAllData() {
  if (!transactions.length) return;
  transactions = [];
  renderManualTable();
  renderDashboard();
  showToast('🗑 Cleared', 'All transaction data has been removed.');
  await apiFetch('/clear', { method: 'DELETE' });
}

function analyzeAndGoToDash() {
  if (!transactions.length) { showToast('⚠️', 'No data to analyse! Add some transactions first.'); return; }
  renderDashboard();
  renderAnalyticsPage();
  nav('dashboard', document.querySelector('.sb-item.active') || document.querySelectorAll('.sb-item')[0]);
  showToast('📊 Analysis Complete', 'Dashboard updated with your ' + transactions.length + ' transactions!');
}

// ─── FILE UPLOAD ──────────────────────────────────────────
function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const text = ev.target.result;
    const parsed = parseCSV(text);
    if (parsed.length) {
      transactions = [...transactions, ...parsed];
      document.getElementById('file-status').style.display = 'flex';
      document.getElementById('file-name-display').textContent = file.name;
      document.getElementById('file-rows').textContent = parsed.length;
      renderManualTable();
      showToast('📂 File Loaded', 'Found ' + parsed.length + ' transactions in ' + file.name);
      refreshCurrentPage();
    } else {
      showToast('⚠️ Parse Error', 'Could not parse transactions. Expected CSV format: Type, Merchant, Date, Amount (e.g., Food, Zomato, 2026-02-15, 450)');
    }
  };
  reader.readAsText(file);
  // Also push to backend for persistence
  const formData = new FormData();
  formData.append('file', file);
  fetch(API + '/upload', { method: 'POST', body: formData })
    .then(r => r.ok ? r.json() : null)
    .then(data => { if (data) console.log('Backend stored', data.total, 'transactions.'); })
    .catch(() => { });
}


function handleDrop(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.remove('drag');
  const file = e.dataTransfer.files[0];
  if (file) {
    const fakeEvent = { target: { files: [file] } };
    handleFileUpload(fakeEvent);
  }
}

function parseCSV(text) {
  const lines = text.trim().split('\n');
  const results = [];
  const header = lines[0].toLowerCase();
  const hasHeader = header.includes('type') || header.includes('merchant') || header.includes('date') || header.includes('amount');
  const startIdx = hasHeader ? 1 : 0;
  
  for (let i = startIdx; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim().replace(/"/g, ''));
    if (cols.length < 4) continue;
    
    // New CSV format: Type, Merchant, Date, Amount
    const type = cols[0]?.trim() || 'Other';
    const merchant = cols[1]?.trim() || 'Unknown';
    const date = cols[2]?.trim() || new Date().toISOString().split('T')[0];
    const amount = parseFloat(cols[3]);
    
    if (isNaN(amount) || amount <= 0) continue;
    
    // Map Type to category and SPENDING_CATEGORIES
    let catName = 'Other';
    let catKey = 'other';
    
    // Match type to spending categories
    for (const [key, cat] of Object.entries(SPENDING_CATEGORIES)) {
      if (type.toLowerCase().includes(key.toLowerCase()) || type.toLowerCase() === cat.name.toLowerCase()) {
        catName = cat.name;
        catKey = key;
        break;
      }
    }
    
    // For backward compatibility, also create cat field (old format)
    let cat = 'other';
    if (catKey === 'food') cat = 'food-delivery';
    else if (catKey === 'groceries') cat = 'groceries';
    else if (catKey === 'transport') cat = 'transport';
    else if (catKey === 'entertainment') cat = 'entertainment';
    
    results.push({ date, app: merchant, amount, cat, type: catName, note: '' });
  }
  return results;
}

function refreshCurrentPage() {
  const pages = ['dashboard', 'analytics', 'transactions', 'nudge', 'goals', 'config', 'notifications'];
  for (const p of pages) {
    const el = document.getElementById('page-' + p);
    if (el && el.classList.contains('active')) {
      if (p === 'dashboard') renderDashboard();
      else if (p === 'analytics') renderAnalyticsPage();
      else if (p === 'transactions') renderTransactions();
      break;
    }
  }
}

function loadSample(type) {
  transactions = [...SAMPLES[type]];
  renderManualTable();
  document.getElementById('file-status').style.display = 'flex';
  document.getElementById('file-name-display').textContent = type + ' sample data';
  document.getElementById('file-rows').textContent = transactions.length;
  showToast('📊 Sample Loaded', transactions.length + ' transactions loaded. Click "Analyse & View Dashboard" below!');
  refreshCurrentPage();
}

function exportCSV() {
  if (!transactions.length) { showToast('⚠️', 'No data to export!'); return; }
  const header = 'Date,Merchant,Amount,Type,Note\n';
  const rows = transactions.map(t => `${t.date},${t.app},${t.amount},${t.cat},"${t.note || ''}"`).join('\n');
  const blob = new Blob([header + rows], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'spendsheriff_export.csv';
  a.click();
}

// ─── NUDGE ────────────────────────────────────────────────
function updateNudge(m) {
  const template = NUDGES[currentPersona][nudgeIdx % NUDGES[currentPersona].length];
  const annual = (m.totalSpend * 12).toLocaleString();
  const compounded = Math.round(m.totalSpend * 12 * Math.pow(1.12, 20)).toLocaleString();
  const nudge = template
    .replace(/{spend}/g, '₹' + m.totalSpend.toLocaleString())
    .replace(/{orders}/g, m.orders)
    .replace(/{avg}/g, '₹' + m.avg)
    .replace(/{top_app}/g, m.topApp)
    .replace(/{pct}/g, m.pct)
    .replace(/{limit}/g, '₹' + budgetLimit.toLocaleString())
    .replace(/{over}/g, '₹' + m.over.toLocaleString())
    .replace(/{annual}/g, annual)
    .replace(/{compounded}/g, compounded);
  const el = document.getElementById('live-nudge');
  if (el) { el.style.opacity = '0'; setTimeout(() => { el.textContent = nudge; el.style.transition = 'opacity .3s'; el.style.opacity = '1' }, 200) }
  document.getElementById('nudge-trigger').textContent = 'Based on your ' + m.orders + ' orders · ₹' + m.totalSpend.toLocaleString() + ' spent';
  document.getElementById('nudge-status').textContent = m.pct > 100 ? '🔴 ALERT' : '🟡 WATCH';
}

function cycleNudge() { nudgeIdx++; if (transactions.length) { updateNudge(getMetrics()) } else { const el = document.getElementById('live-nudge'); if (el) el.textContent = 'Add transactions first for a personalized nudge! Go to Upload Data 📂' } }

function setPersona(chip, p) {
  document.querySelectorAll('.pchip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  currentPersona = p;
  if (transactions.length) updateNudge(getMetrics());
}

// ─── CLAUDE API ───────────────────────────────────────────
async function callClaude() {
  const app = document.getElementById('gen-app').value;
  const amt = document.getElementById('gen-amt').value;
  const orders = document.getElementById('gen-orders').value;
  const persona = document.getElementById('gen-persona').value;
  const out = document.getElementById('gen-out');
  const loader = document.getElementById('gen-loading');
  out.classList.remove('show');
  loader.classList.add('show');
  const pDesc = { roast: 'a savage, witty comedian who roasts with sharp brutal humor', gentle: 'a warm, supportive financial coach who nudges gently with encouragement', desi: 'a classic Indian uncle using Hinglish and family value guilt', finance: 'a finance bro who uses investment terminology and CAGR calculations', midnight: 'a sleepy-but-wise night owl exasperated at late-night orders' };
  const prompt = `You are SpendSheriff, a budget nudge agent. Personality: ${pDesc[persona]}.

User just ordered on ${app} for ₹${amt}. This is their ${orders}th order this week. Monthly food delivery budget: ₹${budgetLimit}. Spent ₹${getMetrics().totalSpend} this month.

Write ONE short, punchy, funny nudge (2-4 sentences max). Specific to the numbers. Include 1 emoji. No markdown.`;
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'claude-sonnet-4-20250514', max_tokens: 1000, messages: [{ role: 'user', content: prompt }] }) });
    const data = await res.json();
    loader.classList.remove('show');
    out.textContent = data.content?.[0]?.text || 'Sheriff is napping. Try again!';
    out.classList.add('show');
    showToast('✨ Nudge Ready', out.textContent.substring(0, 85) + '…');
  } catch (err) {
    // Claude unavailable — try our own backend nudge API
    loader.classList.remove('show');
    const backendNudge = await apiFetch('/generate-nudge', {
      method: 'POST',
      body: JSON.stringify({ app, amount: amt, orders, persona })
    });
    if (backendNudge?.nudge) {
      out.textContent = backendNudge.nudge;
    } else {
      out.textContent = '(Demo) ' + NUDGES[persona][0].replace(/{[^}]+}/g, '…');
    }
    out.classList.add('show');
  }
}

// ─── NAVIGATION ───────────────────────────────────────────
const PAGE_TITLES = { dashboard: 'Dashboard Overview', analytics: 'Analytics', transactions: 'Transactions', upload: 'Upload / Enter Data', nudge: 'Live Nudge Agent', goals: 'Goals & Achievements', config: 'Configuration', notifications: 'Notifications' };
const PAGE_CRUMBS = { dashboard: 'February 2026 · Monitoring active', analytics: 'Spend breakdown & trends', transactions: 'All recorded transactions', upload: 'Import or manually enter data', nudge: 'AI-powered nudge generation', goals: 'Track savings & streaks', config: 'Thresholds & app settings', notifications: 'Alert history' };

function nav(page, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sb-item').forEach(s => s.classList.remove('active'));
  const pg = document.getElementById('page-' + page);
  if (pg) pg.classList.add('active');
  if (btn) btn.classList.add('active');
  document.getElementById('page-title').textContent = PAGE_TITLES[page] || page;
  document.getElementById('page-crumb').textContent = PAGE_CRUMBS[page] || '';
  document.getElementById('scroll-area').scrollTop = 0;
  // Close mobile sidebar on nav
  if (isMobile()) {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-toggle').classList.remove('is-open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  }
  // Sync bottom nav
  const bnMap = { dashboard: 'bn-dashboard', analytics: 'bn-analytics', upload: 'bn-upload', nudge: 'bn-nudge', goals: 'bn-goals' };
  if (bnMap[page]) setBottomNav(bnMap[page]);
  // Lazy renders
  if (page === 'dashboard') renderDashboard();
  if (page === 'analytics') renderAnalyticsPage();
  if (page === 'transactions') renderTransactions();
  if (page === 'nudge') renderNudgeSamples();
  if (page === 'goals') renderGoals();
  if (page === 'config') renderConfig();
  if (page === 'notifications') renderNotifications();
}

function filterTx(val) { renderTransactions(val) }
function setPeriod(p) { showToast('📅 Period', p + ' view selected. Recalculating…'); renderDashboard() }
function updateBudget() { budgetLimit = parseInt(document.getElementById('cfg-budget').value) || 3000; if (transactions.length) renderDashboard() }

function checkCalorieAlert(totalCal) {
  const alertEl = document.getElementById('calorie-alert');
  const msgEl = document.getElementById('calorie-alert-msg');
  if (!alertEl) return;
  if (totalCal > calorieThreshold) {
    alertEl.style.display = 'flex';
    msgEl.textContent = 'Estimated ' + totalCal.toLocaleString() + ' kcal this month — ' + (totalCal - calorieThreshold).toLocaleString() + ' kcal over your ' + calorieThreshold.toLocaleString() + ' kcal limit.';
  } else {
    alertEl.style.display = 'none';
  }
}

function checkThresholdAlert(foodPercentage) {
  const alertEl = document.getElementById('threshold-alert');
  const msgEl = document.getElementById('threshold-alert-msg');
  if (!alertEl) return;
  if (foodPercentage > foodThreshold) {
    alertEl.style.display = 'flex';
    msgEl.textContent = `Food spending has reached ${foodPercentage}% of your total spend — ${foodPercentage - foodThreshold}% above the ${foodThreshold}% threshold.`;
  } else {
    alertEl.style.display = 'none';
  }
}

async function saveSettings() {
  budgetLimit = parseInt(document.getElementById('cfg-budget').value) || 3000;
  foodThreshold = parseInt(document.getElementById('cfg-food-threshold').value) || 35;
  if (transactions.length) renderDashboard();
  showToast('✅ Saved', 'Settings updated. Food threshold: ' + foodThreshold + '% · Budget: ₹' + budgetLimit.toLocaleString());
  // Persist config to backend
  await apiFetch('/config', {
    method: 'POST',
    body: JSON.stringify({ budget: budgetLimit, foodThreshold, singleOrderAlert: 250, weeklyOrderLimit: 5 })
  });
}

// ─── TOAST ────────────────────────────────────────────────
let tt;
function showToast(title, msg) {
  clearTimeout(tt);
  document.getElementById('toast-title').textContent = title;
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast').classList.add('show');
  const n = parseInt(document.getElementById('sb-nudge-count').textContent || '7');
  document.getElementById('sb-nudge-count').textContent = n + 1;
  tt = setTimeout(hideToast, 5500);
}
function hideToast() { document.getElementById('toast').classList.remove('show') }

// ─── COUNTER ANIMATION ────────────────────────────────────
function animCount(id, prefix, target) {
  const el = document.getElementById(id);
  if (!el) return;
  const dur = 800, fps = 60, steps = dur / 1000 * fps;
  let frame = 0;
  const timer = setInterval(() => {
    frame++; const v = Math.round(target * (frame / steps));
    el.textContent = prefix + (prefix === '₹' ? v.toLocaleString() : v);
    if (frame >= steps) { el.textContent = prefix + (prefix === '₹' ? target.toLocaleString() : target); clearInterval(timer) }
  }, 1000 / fps);
}

// ─── SIDEBAR TOGGLE ───────────────────────────────────────
function isMobile() { return window.innerWidth <= 640; }

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const btn = document.getElementById('sidebar-toggle');
  const overlay = document.getElementById('sidebar-overlay');

  if (isMobile()) {
    // Mobile: drawer overlay mode
    const isOpen = sidebar.classList.contains('mobile-open');
    if (isOpen) {
      sidebar.classList.remove('mobile-open');
      btn.classList.remove('is-open');
      overlay.classList.remove('show');
    } else {
      sidebar.classList.add('mobile-open');
      btn.classList.add('is-open');
      overlay.classList.add('show');
    }
  } else {
    // Desktop: collapse sidebar
    const isOpen = !sidebar.classList.contains('collapsed');
    if (isOpen) {
      sidebar.classList.add('collapsed');
      btn.classList.remove('is-open');
      overlay.classList.remove('show');
    } else {
      sidebar.classList.remove('collapsed');
      btn.classList.add('is-open');
      overlay.classList.remove('show');
    }
  }
}

// Close sidebar when overlay clicked (mobile)
document.getElementById('sidebar-overlay').addEventListener('click', function () {
  if (isMobile()) {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-toggle').classList.remove('is-open');
    this.classList.remove('show');
  }
});

function setBottomNav(activeId) {
  document.querySelectorAll('.bn-item').forEach(b => b.classList.remove('active'));
  const el = document.getElementById(activeId);
  if (el) el.classList.add('active');
  // Also close sidebar if open on mobile
  if (isMobile()) {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-toggle').classList.remove('is-open');
    document.getElementById('sidebar-overlay').classList.remove('show');
  }
}

// ─── INIT ─────────────────────────────────────────────────
window.onload = async () => {
  // Mobile sidebar state
  if (isMobile()) {
    document.getElementById('sidebar').classList.remove('mobile-open');
    document.getElementById('sidebar-toggle').classList.remove('is-open');
  }

  // ── Bootstrap from backend (if online) ──────────────────
  const [cfg, txData] = await Promise.all([
    apiFetch('/config'),
    apiFetch('/transactions')
  ]);

  if (cfg) {
    budgetLimit = cfg.budget || 3000;
    foodThreshold = cfg.foodThreshold || 35;
    // Sync Config page inputs with saved values
    const cfgBudget = document.getElementById('cfg-budget');
    const cfgFood = document.getElementById('cfg-food-threshold');
    if (cfgBudget) cfgBudget.value = budgetLimit;
    if (cfgFood) cfgFood.value = foodThreshold;
  }

  if (txData && txData.length) {
    transactions = txData;
    renderManualTable();
    renderDashboard();
    renderAnalyticsPage();
    showToast('📂 Data Restored', transactions.length + ' transactions loaded from server.');
  } else {
    renderDashboard();
    setTimeout(() => showToast('🤠 Welcome to SpendSheriff', backendOnline
      ? 'Backend connected! Upload data or add transactions to begin.'
      : 'No backend detected — running in offline mode. Try a sample dataset!'
    ), 1500);
  }
};

// Handle resize: fix sidebar state when crossing breakpoint
window.addEventListener('resize', () => {
  const sidebar = document.getElementById('sidebar');
  const btn = document.getElementById('sidebar-toggle');
  const overlay = document.getElementById('sidebar-overlay');
  if (!isMobile()) {
    // Switching to desktop: remove mobile-open, restore normal state
    sidebar.classList.remove('mobile-open');
    overlay.classList.remove('show');
    // If it was collapsed before, keep collapsed; otherwise open
    if (!sidebar.classList.contains('collapsed')) {
      btn.classList.add('is-open');
    } else {
      btn.classList.remove('is-open');
    }
  } else {
    // Switching to mobile: sidebar goes back to drawer mode (closed)
    sidebar.classList.remove('collapsed');
    sidebar.classList.remove('mobile-open');
    btn.classList.remove('is-open');
    overlay.classList.remove('show');
  }
});