/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   MEAL PLANNER â€” Centralised Update Architecture
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   DATA FLOW (single direction):
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   User action  â†’  mutate State  â†’  updateAll()
                                      â”œâ”€ calculateTotals()   [pure math]
                                      â”œâ”€ updateHeader()      [sticky stats bar]
                                      â”œâ”€ updateMealCards()   [per-meal sections]
                                      â””â”€ updateNutrition()   [dashboard]

   External API:
     MealPlanner.set(meal, macro, grams)
     MealPlanner.setMeal(meal, { protein, fat, carbs, veg })
     MealPlanner.getState()
     MealPlanner.reset()
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

"use strict";

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   1. CONSTANTS
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const MACRO_CONFIG = {
  protein: { kcalPerGram: 4,   label: "Protein",   labelAr: "ط¨ط±ظˆطھظٹظ†"      },
  fat:     { kcalPerGram: 9,   label: "Fat",        labelAr: "ط¯ظ‡ظˆظ†"        },
  carbs:   { kcalPerGram: 4,   label: "Carbs",      labelAr: "ظƒط±ط¨ظˆظ‡ظٹط¯ط±ط§طھ" },
  veg:     { kcalPerGram: 0.5, label: "Vegetables", labelAr: "ط®ط¶ط±ظˆط§طھ"      },
};

const MEALS       = ["breakfast", "lunch", "dinner", "snacks"];
const MACROS      = Object.keys(MACRO_CONFIG);
const TARGET_KCAL = 1460;

/* Gram targets derived from calorie goal */
const MACRO_TARGETS = {
  protein: Math.round(TARGET_KCAL * 0.30 / 4),  // 110 g
  fat:     Math.round(TARGET_KCAL * 0.30 / 9),  //  49 g
  carbs:   Math.round(TARGET_KCAL * 0.35 / 4),  // 128 g
  veg:     400,                                   // WHO recommendation
};

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   2. STATE  â€”  single source of truth
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const State = {
  meals: {
    breakfast: { protein: 0, fat: 0, carbs: 0, veg: 0 },
    lunch:     { protein: 0, fat: 0, carbs: 0, veg: 0 },
    dinner:    { protein: 0, fat: 0, carbs: 0, veg: 0 },
    snacks:    { protein: 0, fat: 0, carbs: 0, veg: 0 },
  },
  totals: { calories: 0, protein: 0, fat: 0, carbs: 0, veg: 0 },
};

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   3. DOM CACHE
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const DOM = {};

function cacheDOM() {
  DOM.statConsumed  = document.querySelector('[data-stat="consumed"]');
  DOM.statRemaining = document.querySelector('[data-stat="remaining"]');
  DOM.statTarget    = document.querySelector('[data-stat="target"]');

  DOM.meals = {};
  MEALS.forEach(meal => {
    DOM.meals[meal] = {
      calBadge: document.querySelector(`[data-meal="${meal}"][data-field="cal-badge"]`),
      totalCal: document.querySelector(`[data-meal="${meal}"][data-field="total-cal"]`),
    };
    MACROS.forEach(macro => {
      const item = document.querySelector(`.meal-item[data-meal="${meal}"][data-macro="${macro}"]`);
      DOM.meals[meal][macro] = {
        valueEl: document.querySelector(`[data-meal="${meal}"][data-macro="${macro}"][data-field="grams"]`),
        trackEl: item?.querySelector(".meal-item__progress-track") ?? null,
        fillEl:  item?.querySelector(".meal-item__progress-fill")  ?? null,
      };
    });
  });

  DOM.dash = {
    ringFill: document.getElementById("ringFill"),
    calPct:   document.getElementById("dashCalPct"),
    rows: {},
  };
  ["cal","protein","fat","carbs","veg"].forEach(k => {
    DOM.dash.rows[k] = {
      fill: document.getElementById(`dashFill${cap(k)}`),
      val:  document.getElementById(`dashVal${cap(k)}`),
      chip: document.getElementById(`dashChip${cap(k)}`),
      of:   document.getElementById(`dashOf${cap(k)}`),
      sum:  document.getElementById(`sum${cap(k)}`),
    };
  });
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   â–ˆâ–ˆâ–ˆâ–ˆ  CENTRAL UPDATE PIPELINE  â–ˆâ–ˆâ–ˆâ–ˆ
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/**
 * updateAll() â€” the single entry point after any state mutation.
 * Runs the full pipeline in order:
 *   calculateTotals â†’ updateHeader â†’ updateMealCards â†’ updateNutrition
 */
function updateAll() {
  calculateTotals();
  updateHeader();
  updateMealCards();
  updateNutrition();
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   STEP 1 â€” calculateTotals()
   Pure math: sum grams across all meals â†’ State.totals
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function calculateTotals() {
  MACROS.forEach(m => (State.totals[m] = 0));
  State.totals.calories = 0;

  MEALS.forEach(meal => {
    MACROS.forEach(macro => {
      const g = State.meals[meal][macro] || 0;
      State.totals[macro]   += g;
      State.totals.calories += g * MACRO_CONFIG[macro].kcalPerGram;
    });
  });

  State.totals.calories = Math.round(State.totals.calories);
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   STEP 2 â€” updateHeader()
   Pushes consumed / remaining into sticky stats bar.
   Turns remaining cell red when over target.
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function updateHeader() {
  const consumed  = State.totals.calories;
  const remaining = TARGET_KCAL - consumed;
  const overBy    = -remaining; // positive when over

  if (DOM.statTarget)    DOM.statTarget.textContent    = TARGET_KCAL;
  if (DOM.statConsumed)  DOM.statConsumed.textContent  = consumed;
  if (DOM.statRemaining) DOM.statRemaining.textContent =
    overBy > 0 ? `+${overBy}` : Math.max(0, remaining);

  const cell = DOM.statRemaining?.closest(".stat-cell");
  if (cell) {
    overBy > 0
      ? cell.style.setProperty("--green", "#B84040")
      : cell.style.removeProperty("--green");
  }
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   STEP 3 â€” updateMealCards()
   Refreshes cal badges, footer totals, gram value
   boxes, and per-macro progress bars for every meal.
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function updateMealCards() {
  MEALS.forEach(meal => {
    const kcal = getMealCalories(meal);
    const d    = DOM.meals[meal];

    if (d.calBadge) d.calBadge.textContent = kcal > 0 ? `${kcal} ط³ط¹ط±ط©` : "â€” ط³ط¹ط±ط©";
    if (d.totalCal) d.totalCal.textContent = kcal > 0 ? kcal : "â€”";

    MACROS.forEach(macro => {
      const grams = State.meals[meal][macro] || 0;
      const els   = d[macro];

      if (els.valueEl) els.valueEl.textContent = grams > 0 ? grams : "â€”";

      if (els.trackEl && els.fillEl) {
        const targetKcal = TARGET_KCAL * getMacroRatio(macro);
        const pct = targetKcal > 0
          ? Math.min(100, Math.round((grams * MACRO_CONFIG[macro].kcalPerGram / targetKcal) * 100))
          : 0;
        els.fillEl.style.width    = `${pct}%`;
        els.trackEl.style.opacity = grams > 0 ? "1" : "0";
      }
    });
  });
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   STEP 4 â€” updateNutrition()
   Refreshes the Nutrition Dashboard:
   SVG ring, calorie bar, four macro bars, summary footer.
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function updateNutrition() {
  const t = State.totals;

  /* â”€â”€ Calorie ring â”€â”€ */
  const calPct        = Math.min(100, Math.round((t.calories / TARGET_KCAL) * 100));
  const CIRCUMFERENCE = 2 * Math.PI * 22; // r=22 â†’ â‰ˆ138.2
  if (DOM.dash.ringFill) {
    DOM.dash.ringFill.style.strokeDashoffset = CIRCUMFERENCE * (1 - calPct / 100);
    DOM.dash.ringFill.style.stroke =
      calPct > 100 ? "#B84040" : calPct === 100 ? "#357252" : "var(--accent)";
  }
  if (DOM.dash.calPct) DOM.dash.calPct.textContent = calPct;

  /* â”€â”€ Calorie bar â”€â”€ */
  _updateDashRow("cal", t.calories, TARGET_KCAL, true);

  /* â”€â”€ Macro bars â”€â”€ */
  _updateDashRow("protein", t.protein, MACRO_TARGETS.protein);
  _updateDashRow("fat",     t.fat,     MACRO_TARGETS.fat);
  _updateDashRow("carbs",   t.carbs,   MACRO_TARGETS.carbs);
  _updateDashRow("veg",     t.veg,     MACRO_TARGETS.veg);
}

/* Updates a single dashboard bar row */
function _updateDashRow(key, value, target, isKcal = false) {
  const pct        = target > 0 ? Math.min(110, Math.round((value / target) * 100)) : 0;
  const displayPct = Math.min(100, pct);
  const r          = DOM.dash.rows[key];
  if (!r) return;

  if (r.fill)  r.fill.style.width = `${displayPct}%`;
  if (r.val)   r.val.textContent  = value;
  if (r.of)    r.of.textContent   = `/ ${target} ${isKcal ? "kcal" : "g"}`;
  if (r.sum)   r.sum.textContent  = `${value}${isKcal ? "" : "g"}`;
  if (r.chip) {
    const [cls, lbl]    = _chipStatus(pct);
    r.chip.className    = `dash-row__chip ${cls}`;
    r.chip.textContent  = lbl;
  }
}

/* Status chip thresholds */
function _chipStatus(pct) {
  if (pct === 0)  return ["chip--empty", "â€”"     ];
  if (pct <  40)  return ["chip--low",   "ظ…ظ†ط®ظپط¶" ];
  if (pct <= 90)  return ["chip--good",  "ط¬ظٹط¯"   ];
  if (pct <= 100) return ["chip--high",  "ظ…ظ…طھط§ط²" ];
                  return ["chip--over",  "طھط¬ط§ظˆط²" ];
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   HELPERS
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function getMealCalories(meal) {
  return Math.round(
    MACROS.reduce((s, m) => s + (State.meals[meal][m] || 0) * MACRO_CONFIG[m].kcalPerGram, 0)
  );
}

function getMacroRatio(macro) {
  return { protein: 0.30, fat: 0.30, carbs: 0.35, veg: 0.05 }[macro] ?? 0.25;
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   PUBLIC API  â€”  window.MealPlanner
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
window.MealPlanner = {

  /** Set grams for one macro in one meal. */
  set(meal, macro, grams) {
    if (!State.meals[meal])   { console.warn(`Unknown meal: ${meal}`);   return; }
    if (!MACRO_CONFIG[macro]) { console.warn(`Unknown macro: ${macro}`); return; }
    State.meals[meal][macro] = Math.max(0, Number(grams) || 0);
    updateAll();
  },

  /** Set all macros for one meal at once. */
  setMeal(meal, macros = {}) {
    if (!State.meals[meal]) { console.warn(`Unknown meal: ${meal}`); return; }
    MACROS.forEach(m => {
      if (macros[m] !== undefined)
        State.meals[meal][m] = Math.max(0, Number(macros[m]) || 0);
    });
    updateAll();
  },

  /** Deep-cloned snapshot of current state. */
  getState() { return JSON.parse(JSON.stringify(State)); },

  /** Reset everything to zero. */
  reset() {
    MEALS.forEach(meal => MACROS.forEach(m => (State.meals[meal][m] = 0)));
    updateAll();
  },
};

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   INIT
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
document.addEventListener("DOMContentLoaded", () => {
  /* â”€â”€ Date display â”€â”€ */
  const headerDate = document.getElementById("headerDate");
  if (headerDate) {
    headerDate.textContent = new Date().toLocaleDateString("ar-EG", {
      weekday: "long", day: "numeric", month: "long"
    });
  }

  cacheDOM();

  /* â”€â”€ Restore from localStorage (before first updateAll) â”€â”€ */
  const restored = Storage.load();
  if (restored.found) {
    /* Re-render all food logs */
    MEALS.forEach(meal => {
      renderFoodLog(meal);
      syncResetBtn(meal);
    });
    showRestoreBanner(restored.savedAt);
  }

  updateAll();

  /* Render saved custom meals */
  renderCustomMealsSection();

  /* â”€â”€ Save indicator initial state â”€â”€ */
  const ind = document.getElementById("saveIndicator");
  const lbl = document.getElementById("saveLabel");
  if (ind && lbl) {
    if (restored.found) {
      ind.className = "save-indicator saved";
      lbl.textContent = "ظ…ط­ظپظˆط¸";
    } else {
      ind.className = "save-indicator";
      lbl.textContent = "â€”";
    }
  }

  /* Modal: close on overlay click */
  document.getElementById("foodModal").addEventListener("click", e => {
    if (e.target === document.getElementById("foodModal")) closeFoodModal();
  });

  /* Builder modal: close on overlay click */
  document.getElementById("builderModal").addEventListener("click", e => {
    if (e.target === document.getElementById("builderModal")) closeBuilderModal();
  });

  /* Confirm dialog: close on overlay click */
  document.getElementById("newDayConfirm").addEventListener("click", e => {
    if (e.target === document.getElementById("newDayConfirm")) closeNewDayConfirm();
  });

  /* Saved-meals picker: close on overlay click */
  document.getElementById("savedMealsPicker").addEventListener("click", e => {
    if (e.target === document.getElementById("savedMealsPicker")) closeSavedMealsPicker();
  });

  /* Keyboard: Escape closes all modals */
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeFoodModal();
      closeBuilderModal();
      closeNewDayConfirm();
      closeSavedMealsPicker();
    }
  });
});

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   FOOD DATABASE
   Per 100g: calories, protein(g), fat(g), carbs(g), veg(bool)
   â€” ظپط§ط±ط؛ط©طŒ ط£ط¶ظپ ط£ط·ط¹ظ…طھظƒ ظ…ظ† ط²ط± Food DB â€”
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const foodDB = [];

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   10. FOOD LOG STATE
   Stores added food entries per meal.
   Each entry: { food, grams, id }
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const FoodLog = {
  entries: { breakfast: [], lunch: [], dinner: [], snacks: [] },

  add(meal, food, grams) {
    const entry = { id: Date.now(), food, grams };
    this.entries[meal].push(entry);
    this._syncMealMacros(meal);
    renderFoodLog(meal);
    syncResetBtn(meal);
    showToast(`طھظ…طھ ط¥ط¶ط§ظپط© ${food.nameAr} âœ“`);
  },

  remove(meal, entryId) {
    this.entries[meal] = this.entries[meal].filter(e => e.id !== entryId);
    this._syncMealMacros(meal);
    renderFoodLog(meal);
    syncResetBtn(meal);
  },

  /* Write macro totals directly into State, then fire the central pipeline */
  _syncMealMacros(meal) {
    const totals = { protein: 0, fat: 0, carbs: 0, veg: 0 };
    this.entries[meal].forEach(({ food, grams }) => {
      const ratio = grams / 100;
      totals.protein += food.protein * ratio;
      totals.fat     += food.fat     * ratio;
      totals.carbs   += food.carbs   * ratio;
      if (food.isVeg) totals.veg += grams;
    });
    State.meals[meal].protein = Math.round(totals.protein);
    State.meals[meal].fat     = Math.round(totals.fat);
    State.meals[meal].carbs   = Math.round(totals.carbs);
    State.meals[meal].veg     = Math.round(totals.veg);
    updateAll();
  },

  /* Quiet version â€” updates State WITHOUT calling updateAll (used during bulk restore) */
  _syncMealMacrosQuiet(meal) {
    const totals = { protein: 0, fat: 0, carbs: 0, veg: 0 };
    this.entries[meal].forEach(({ food, grams }) => {
      const ratio = grams / 100;
      totals.protein += food.protein * ratio;
      totals.fat     += food.fat     * ratio;
      totals.carbs   += food.carbs   * ratio;
      if (food.isVeg) totals.veg += grams;
    });
    State.meals[meal].protein = Math.round(totals.protein);
    State.meals[meal].fat     = Math.round(totals.fat);
    State.meals[meal].carbs   = Math.round(totals.carbs);
    State.meals[meal].veg     = Math.round(totals.veg);
  },
};

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   11. FOOD LOG RENDER
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderFoodLog(meal) {
  const container = document.querySelector(`[data-meal="${meal}"][data-field="food-log"]`);
  if (!container) return;

  const entries = FoodLog.entries[meal];
  if (!entries.length) { container.innerHTML = ""; return; }

  const header = `<div class="food-log-header">
    <span>ط§ظ„ط£ط·ط¹ظ…ط© ط§ظ„ظ…ط¶ط§ظپط© (${entries.length})</span>
  </div>`;

  container.innerHTML = header + entries.map(({ id, food, grams }) => {
    const ratio = grams / 100;
    const cal   = Math.round(food.cal     * ratio);
    const pro   = (food.protein * ratio).toFixed(1);
    const fat   = (food.fat     * ratio).toFixed(1);
    const carbs = (food.carbs   * ratio).toFixed(1);
    return `
      <div class="food-log-item">
        <div class="food-log-item__emoji">${food.emoji}</div>
        <div class="food-log-item__info">
          <div class="food-log-item__name">${food.nameEn} <span style="font-weight:400;color:var(--text-muted)">(${grams}g)</span></div>
          <div class="food-log-item__name-ar">${food.nameAr}</div>
          <div class="food-log-item__macros">ط¨ط±ظˆطھظٹظ† ${pro}g آ· ط¯ظ‡ظˆظ† ${fat}g آ· ظƒط§ط±ط¨ ${carbs}g</div>
        </div>
        <div class="food-log-item__cal">${cal} kcal</div>
        <button class="food-log-item__remove" onclick="FoodLog.remove('${meal}', ${id})" aria-label="ط­ط°ظپ" title="ط­ط°ظپ ظ‡ط°ط§ ط§ظ„ط¹ظ†طµط±">âœ•</button>
      </div>`;
  }).join("");
}

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   12. MODAL LOGIC
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
let _modalMeal    = null;
let _selectedFood = null;
let _activeCategory = "all";

const MEAL_LABELS = { breakfast:"ط§ظ„ط¥ظپط·ط§ط±", lunch:"ط§ظ„ط؛ط¯ط§ط،", dinner:"ط§ظ„ط¹ط´ط§ط،", snacks:"ط®ظپظٹظپط©" };

function openFoodModal(meal) {
  _modalMeal    = meal;
  _selectedFood = null;
  _activeCategory = "all";
  document.getElementById("foodSearchInput").value = "";
  document.getElementById("qtyInput").value = "100";
  document.getElementById("foodPreview").classList.remove("visible");
  document.getElementById("modalAddBtn").disabled = true;

  /* Update meal tag */
  const tag = document.getElementById("modalMealTag");
  tag.textContent = MEAL_LABELS[meal] || meal;
  tag.dataset.meal = meal;

  /* Reset category chips */
  document.querySelectorAll(".cat-chip").forEach(c => c.classList.remove("active"));
  document.querySelector('.cat-chip[data-cat="all"]').classList.add("active");

  /* Reset qty presets */
  updatePresetHighlight();

  renderFoodGrid(foodDB);
  document.getElementById("foodModal").classList.add("open");
  document.getElementById("foodSearchInput").focus();
}

function closeFoodModal() {
  document.getElementById("foodModal").classList.remove("open");
  _modalMeal = _selectedFood = null;
}

/* Category filter */
const FOOD_CATEGORIES = {
  protein: f => f.protein >= 10,
  carbs:   f => f.carbs >= 15,
  fat:     f => f.fat >= 8,
  veg:     f => f.isVeg,
  all:     () => true,
};

function filterByCategory(cat, btn) {
  _activeCategory = cat;
  document.querySelectorAll(".cat-chip").forEach(c => c.classList.remove("active"));
  btn.classList.add("active");
  const q = document.getElementById("foodSearchInput").value;
  filterFoods(q);
}

function filterFoods(query) {
  const allUserFoods = getAllFdbFoods();
  const q = query.trim().toLowerCase();
  let filtered = q
    ? allUserFoods.filter(f =>
        (f.nameEn || "").toLowerCase().includes(q) ||
        (f.nameAr || f.name || "").toLowerCase().includes(q)
      )
    : allUserFoods;
  if (_activeCategory && _activeCategory !== "all") {
    filtered = filtered.filter(FOOD_CATEGORIES[_activeCategory] || (() => true));
  }
  renderFoodGrid(filtered);
}

/* Qty presets */
function setQty(val) {
  document.getElementById("qtyInput").value = val;
  updatePreview();
  updatePresetHighlight();
}

function updatePresetHighlight() {
  const v = parseInt(document.getElementById("qtyInput").value);
  document.querySelectorAll(".qty-preset-btn").forEach(btn => {
    const bv = parseInt(btn.textContent);
    btn.classList.toggle("active", bv === v);
  });
}

/* Toast helper */
let _toastTimer = null;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

/* Reset a single meal */
function resetMeal(meal) {
  FoodLog.entries[meal] = [];
  FoodLog._syncMealMacros(meal);
  renderFoodLog(meal);
  syncResetBtn(meal);
  showToast(`طھظ… ظ…ط³ط­ ظˆط¬ط¨ط© ${MEAL_LABELS[meal] || meal} âœ“`);
}

/* Show/hide the reset button based on whether the meal has entries */
function syncResetBtn(meal) {
  const btn = document.getElementById(`resetBtn-${meal}`);
  if (!btn) return;
  const hasEntries = FoodLog.entries[meal] && FoodLog.entries[meal].length > 0;
  btn.classList.toggle("visible", hasEntries);
}


/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   RENDER FOOD GRID
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderFoodGrid(list) {
  const grid = document.getElementById("foodGrid");
  if (!list.length) {
    const hasAnyFoods = getAllFdbFoods().length > 0;
    if (!hasAnyFoods) {
      grid.innerHTML = `<div style="grid-column:span 2;text-align:center;padding:24px 16px">
        <div style="font-size:2rem;margin-bottom:8px">ًںچ½</div>
        <div style="font-size:.84rem;font-weight:600;color:var(--text-primary);margin-bottom:4px">ظ‚ط§ط¹ط¯ط© ط¨ظٹط§ظ†ط§طھظƒ ظپط§ط±ط؛ط©</div>
        <div style="font-size:.72rem;color:var(--text-muted)">ط£ط¶ظپ ط£ط·ط¹ظ…طھظƒ ط£ظˆظ„ط§ظ‹ ظ…ظ† ط²ط± Food DB</div>
      </div>`;
    } else {
      grid.innerHTML = `<div style="grid-column:span 2;text-align:center;color:var(--text-muted);font-size:.8rem;padding:20px 0">ظ„ط§ طھظˆط¬ط¯ ظ†طھط§ط¦ط¬ ظ„ظ‡ط°ط§ ط§ظ„ط¨ط­ط«</div>`;
    }
    return;
  }
  grid.innerHTML = list.map(f => `
    <div class="food-card ${_selectedFood && _selectedFood.id === f.id ? 'selected' : ''}"
         onclick="selectFood('${f.id}')">
      <div class="food-card__top">
        <span class="food-card__emoji">${f.emoji}</span>
        <div>
          <div class="food-card__name">${f.nameAr || f.name}</div>
          <div class="food-card__name-ar">${f.nameEn || ""}</div>
        </div>
      </div>
      <div class="food-card__cal">${f.cal} kcal / 100g</div>
      <div class="food-card__macros">P:${f.protein}g آ· F:${f.fat}g آ· C:${f.carbs}g</div>
    </div>`).join("");
}

function selectFood(id) {
  _selectedFood = getAllFdbFoods().find(f => f.id === id) || null;
  if (!_selectedFood) return;
  document.getElementById("modalAddBtn").disabled = false;
  /* Re-render grid using the shared filter function to stay in sync */
  filterFoods(document.getElementById("foodSearchInput").value);
  updatePreview();
}

function changeQty(delta) {
  const input = document.getElementById("qtyInput");
  input.value = Math.max(1, (parseInt(input.value) || 100) + delta);
  updatePreview();
  updatePresetHighlight();
}

function updatePreview() {
  if (!_selectedFood) return;
  const grams = Math.max(1, parseInt(document.getElementById("qtyInput").value) || 100);
  const ratio = grams / 100;
  const cal    = Math.round(_selectedFood.cal     * ratio);
  const pro    = (_selectedFood.protein * ratio).toFixed(1);
  const fat    = (_selectedFood.fat     * ratio).toFixed(1);
  const carbs  = (_selectedFood.carbs   * ratio).toFixed(1);

  const maxCal = 900;
  const proNum   = parseFloat(pro);
  const fatNum   = parseFloat(fat);
  const carbsNum = parseFloat(carbs);
  const bars = [
    { label:"ط³ط¹ط±ط§طھ",   val:`${cal} kcal`, pct: Math.min(100,(cal/maxCal)*100),         color:"var(--accent)"         },
    { label:"ط¨ط±ظˆطھظٹظ†",  val:`${pro}g`,     pct: Math.min(100,(proNum/60)*100),           color:"var(--protein-color)"  },
    { label:"ط¯ظ‡ظˆظ†",    val:`${fat}g`,     pct: Math.min(100,(fatNum/80)*100),           color:"var(--fat-color)"      },
    { label:"ظƒط§ط±ط¨",    val:`${carbs}g`,   pct: Math.min(100,(carbsNum/100)*100),        color:"var(--carbs-color)"    },
  ];

  document.getElementById("previewBars").innerHTML = bars.map(b => `
    <div class="food-preview__bar-row">
      <span class="food-preview__bar-label">${b.label}</span>
      <div class="food-preview__bar-track">
        <div class="food-preview__bar-fill" style="width:${b.pct}%;background:${b.color}"></div>
      </div>
      <span class="food-preview__bar-val">${b.val}</span>
    </div>`).join("");

  document.getElementById("foodPreview").classList.add("visible");
}

function confirmAddFood() {
  if (!_modalMeal || !_selectedFood) return;
  const grams = Math.max(1, parseInt(document.getElementById("qtyInput").value) || 100);
  FoodLog.add(_modalMeal, _selectedFood, grams);
  closeFoodModal();
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   CUSTOM MEAL BUILDER
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   FOOD REFERENCE DATABASE â€” per 100g values
   Each entry: { id, emoji, nameAr, nameEn, cal, protein, fat, carbs, isVeg }
   (uses the same foodDB already declared above â€” no duplication)

   DATA STRUCTURES
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   Custom Meal:
   {
     id:          string,               // timestamp-based unique id
     name:        string,               // user-chosen name
     ingredients: [
       { foodId: string, grams: number }
     ],
     nutrition:   { calories, protein, fat, carbs }  // computed totals
   }

   CALCULATION CORE â€” calculateMealNutrition(meal)
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   proportional: 100g baseline â†’ scale by (grams/100)
   Returns { calories, protein, fat, carbs }
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€â”€ 1. Calculation Core â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   Pure function â€” no side effects, easily unit-tested.
   meal = { ingredients: [{ foodId, grams }] }
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function calculateMealNutrition(meal) {
  const foodMap = {};
  getAllFdbFoods().forEach(f => (foodMap[f.id] = f));

  let calories = 0, protein = 0, fat = 0, carbs = 0;

  (meal.ingredients || []).forEach(({ foodId, grams }) => {
    const food = foodMap[foodId];
    if (!food || !grams) return;
    const ratio = grams / 100;
    calories += food.cal     * ratio;
    protein  += food.protein * ratio;
    fat      += food.fat     * ratio;
    carbs    += food.carbs   * ratio;
  });

  return {
    calories: Math.round(calories),
    protein:  Math.round(protein  * 10) / 10,
    fat:      Math.round(fat      * 10) / 10,
    carbs:    Math.round(carbs    * 10) / 10,
  };
}

/* â”€â”€â”€ 2. Custom Meals Storage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   Persists to localStorage under key "mealplanner_customeals_v1"
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const CustomMealDB = (() => {
  const KEY = "mealplanner_customeals_v1";

  let _meals = [];  // in-memory array of custom meal objects

  function _persist() {
    try { localStorage.setItem(KEY, JSON.stringify(_meals)); } catch(_) {}
  }

  function _load() {
    try {
      const raw = localStorage.getItem(KEY);
      _meals = raw ? JSON.parse(raw) : [];
    } catch(_) { _meals = []; }
  }

  _load();   // hydrate on module init

  return {
    getAll()     { return [..._meals]; },

    save(meal) {
      /* If editing existing: replace; otherwise append */
      const idx = _meals.findIndex(m => m.id === meal.id);
      if (idx >= 0) _meals[idx] = meal;
      else          _meals.push(meal);
      _persist();
    },

    remove(id) {
      _meals = _meals.filter(m => m.id !== id);
      _persist();
    },
  };
})();

/* â”€â”€â”€ 3. Builder Modal State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
let _builderIngredients = [];   // [{ rowId, foodId, grams }] â€” live during editing
let _builderRowCounter  = 0;    // unique row id per ingredient

/* â”€â”€â”€ Builder Tab Switching â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
let _builderMode = 'ingredients'; // 'ingredients' | 'manual'

function switchBuilderTab(mode) {
  _builderMode = mode;
  document.getElementById('tabIngr').classList.toggle('active', mode === 'ingredients');
  document.getElementById('tabManual').classList.toggle('active', mode === 'manual');
  document.getElementById('panelIngredients').classList.toggle('active', mode === 'ingredients');
  document.getElementById('panelManual').classList.toggle('active', mode === 'manual');
  builderUpdateSaveBtn();
}

/* â”€â”€â”€ Manual entry: update save button state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function manualUpdateSaveBtn() {
  // update cal hint
  const cal  = parseFloat(document.getElementById('manualCal').value)  || 0;
  const pro  = parseFloat(document.getElementById('manualPro').value)  || 0;
  const fat  = parseFloat(document.getElementById('manualFat').value)  || 0;
  const carb = parseFloat(document.getElementById('manualCarb').value) || 0;

  // Auto-calculate calories if all macros filled and cal field is 0
  const calcCal = Math.round(pro * 4 + fat * 9 + carb * 4);
  const hint = document.getElementById('manualCalHint');
  if ((pro || fat || carb) && !cal && calcCal > 0) {
    hint.textContent = `ًں’، ط¨ظ†ط§ط،ظ‹ ط¹ظ„ظ‰ ط§ظ„ظ…ط§ظƒط±ظˆط² = ${calcCal} ط³ط¹ط±ط©`;
  } else {
    hint.textContent = 'ط£ط¯ط®ظ„ ط§ظ„ظ‚ظٹظ… ظ…ظ† ط§ظ„ظ…ظ„طµظ‚ ط§ظ„ط؛ط°ط§ط¦ظٹ ط£ظˆ ط§ظ„طھط·ط¨ظٹظ‚';
  }

  builderUpdateSaveBtn();
}

/* â”€â”€â”€ 4. Open / Close â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function openBuilderModal() {
  _builderIngredients = [];
  _builderRowCounter = 0;
  _builderMode = 'ingredients';
  document.getElementById("builderMealName").value = "";
  document.getElementById("builderIngredientGrams").value = "100";
  // Reset tabs to default
  switchBuilderTab('ingredients');
  // Reset manual fields
  ['manualCal','manualPro','manualFat','manualCarb'].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById('manualCalHint').textContent = 'ط£ط¯ط®ظ„ ط§ظ„ظ‚ظٹظ… ظ…ظ† ط§ظ„ظ…ظ„طµظ‚ ط§ظ„ط؛ط°ط§ط¦ظٹ ط£ظˆ ط§ظ„طھط·ط¨ظٹظ‚';
  _builderRenderIngredients();
  _builderUpdateNutrition();
  builderUpdateSaveBtn();

  /* Populate ingredient select from foodDB */
  const sel = document.getElementById("builderIngredientSelect");
  sel.innerHTML = `<option value="">â€” ط§ط®طھط± ظ…ظƒظˆظ†ط§ظ‹ â€”</option>`;
  getAllFdbFoods().forEach(f => {
    const opt = document.createElement("option");
    opt.value       = f.id;
    const cal = f.calories_per_100g || f.cal || 0;
    opt.textContent = `${f.emoji || "ًںچ½"} ${f.nameAr || f.name} (${cal} kcal/100g)`;
    sel.appendChild(opt);
  });

  document.getElementById("builderModal").classList.add("open");
  document.getElementById("builderMealName").focus();
}

function closeBuilderModal() {
  document.getElementById("builderModal").classList.remove("open");
}

/* â”€â”€â”€ 5. Add Ingredient to Builder â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function builderAddIngredient() {
  const sel   = document.getElementById("builderIngredientSelect");
  const grams = parseFloat(document.getElementById("builderIngredientGrams").value) || 0;

  if (!sel.value) { showToast("âڑ ï¸ڈ ط§ط®طھط± ظ…ظƒظˆظ†ط§ظ‹ ط£ظˆظ„ط§ظ‹"); return; }
  if (grams < 1)  { showToast("âڑ ï¸ڈ ط£ط¯ط®ظ„ ظƒظ…ظٹط© طµط­ظٹط­ط©"); return; }

  /* Always add a new row â€” allow same food multiple times with different amounts */
  const rowId = ++_builderRowCounter;
  _builderIngredients.push({ rowId, foodId: sel.value, grams });

  /* Keep food selected, only reset grams for quick multi-add */
  document.getElementById("builderIngredientGrams").value = "100";

  _builderRenderIngredients();
  _builderUpdateNutrition();
  builderUpdateSaveBtn();
}

/* â”€â”€â”€ 6. Remove Ingredient â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function builderRemoveIngredient(rowId) {
  _builderIngredients = _builderIngredients.filter(i => i.rowId !== rowId);
  _builderRenderIngredients();
  _builderUpdateNutrition();
  builderUpdateSaveBtn();
}

/* â”€â”€â”€ 7. Render Builder Ingredient List â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function _builderRenderIngredients() {
  const container = document.getElementById("builderIngredientsList");
  const foodMap   = {};
  getAllFdbFoods().forEach(f => (foodMap[f.id] = f));

  if (!_builderIngredients.length) {
    container.innerHTML = `<div class="builder-empty-state" id="builderEmptyState">ط£ط¶ظپ ظ…ظƒظˆظ†ط§طھ ظ„ظ„ط¨ط¯ط،</div>`;
    return;
  }

  // Render full list from array â€” no DOM node juggling, no lost references
  container.innerHTML = _builderIngredients.map(({ rowId, foodId, grams }) => {
    const food  = foodMap[foodId];
    if (!food) return "";
    const ratio = grams / 100;
    const cal   = Math.round(food.cal * ratio);
    const pro   = (food.protein * ratio).toFixed(1);
    const fat   = (food.fat     * ratio).toFixed(1);
    const carb  = (food.carbs   * ratio).toFixed(1);
    return `
      <div class="builder-ingredient-row">
        <span class="builder-ingredient-row__emoji">${food.emoji}</span>
        <div class="builder-ingredient-row__info">
          <div class="builder-ingredient-row__name">${food.nameAr} <span style="font-weight:400;color:var(--text-muted)">(${grams}g)</span></div>
          <div class="builder-ingredient-row__macros">${cal} kcal آ· P${pro}g آ· F${fat}g آ· C${carb}g</div>
        </div>
        <span class="builder-ingredient-row__grams">${grams}g</span>
        <button class="builder-ingredient-row__remove"
                onclick="builderRemoveIngredient(${rowId})" aria-label="ط­ط°ظپ">âœ•</button>
      </div>`;
  }).join("");
}

/* â”€â”€â”€ 8. Update Nutrition Preview â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function _builderUpdateNutrition() {
  const panel = document.getElementById("builderNutritionPanel");
  if (!_builderIngredients.length) {
    panel.classList.remove("visible");
    return;
  }

  const nut = calculateMealNutrition({ ingredients: _builderIngredients });
  document.getElementById("bnCal").textContent   = nut.calories;
  document.getElementById("bnPro").textContent   = nut.protein + "g";
  document.getElementById("bnFat").textContent   = nut.fat     + "g";
  document.getElementById("bnCarbs").textContent = nut.carbs   + "g";
  panel.classList.add("visible");
}

/* â”€â”€â”€ 9. Enable/Disable Save button â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function builderUpdateSaveBtn() {
  const hasName = document.getElementById("builderMealName").value.trim().length > 0;
  let hasData = false;
  if (_builderMode === 'ingredients') {
    hasData = _builderIngredients.length > 0;
  } else {
    const cal  = parseFloat(document.getElementById('manualCal').value)  || 0;
    const pro  = parseFloat(document.getElementById('manualPro').value)  || 0;
    const fat  = parseFloat(document.getElementById('manualFat').value)  || 0;
    const carb = parseFloat(document.getElementById('manualCarb').value) || 0;
    hasData = (cal + pro + fat + carb) > 0;
  }
  document.getElementById("builderSaveBtn").disabled = !(hasName && hasData);
}

/* â”€â”€â”€ 10. Save Meal â†’ DB â†’ add to FoodLog as composite food â”€â”€â”€ */
function builderSaveMeal() {
  const name   = document.getElementById("builderMealName").value.trim();
  const target = document.getElementById("builderTargetMeal").value;
  if (!name) return;

  if (_builderMode === 'manual') {
    /* Manual entry path */
    const cal  = parseFloat(document.getElementById('manualCal').value)  || 0;
    const pro  = parseFloat(document.getElementById('manualPro').value)  || 0;
    const fat  = parseFloat(document.getElementById('manualFat').value)  || 0;
    const carb = parseFloat(document.getElementById('manualCarb').value) || 0;
    // Use calc if cal field is blank
    const calories = cal; // Uses entered value only â€” no auto-calculation
    if ((cal + pro + fat + carb) === 0) { showToast("âڑ ï¸ڈ ط£ط¯ط®ظ„ ظ‚ظٹظ…ط© ظˆط§ط­ط¯ط© ط¹ظ„ظ‰ ط§ظ„ط£ظ‚ظ„"); return; }

    const nut = { calories, protein: Math.round(pro*10)/10, fat: Math.round(fat*10)/10, carbs: Math.round(carb*10)/10 };

    /* Build a virtual food entry and add directly to FoodLog */
    const _ts = Date.now();
    const virtualFood = {
      id:      `manual_${_ts}`,
      emoji:   "ًںچ½",
      nameEn:  name,
      nameAr:  name,
      cal:     calories,     // per 100g treated as total (grams = 100)
      protein: pro,
      fat:     fat,
      carbs:   carb,
      isVeg:   false,
    };

    /* Save to custom meals library too */
    const customMeal = {
      id:          `custom_${_ts + 1}`,
      name,
      ingredients: [{ foodId: virtualFood.id, grams: 100 }],
      nutrition:   nut,
      _manualFood: virtualFood,   // stash the virtual food for re-use
    };
    CustomMealDB.save(customMeal);
    /* Virtual food is used directly â€” no DB registration needed */
    FoodLog.add(target, virtualFood, 100);

    renderCustomMealsSection();
    closeBuilderModal();
    showToast(`âœ“ "${name}" ط£ط¶ظٹظپطھ ط¥ظ„ظ‰ ${MEAL_LABELS[target] || target}`);
    return;
  }

  /* Ingredient-picker path (unchanged) */
  if (!_builderIngredients.length) return;

  const nut = calculateMealNutrition({ ingredients: _builderIngredients });

  const customMeal = {
    id:          `custom_${Date.now()}`,
    name,
    ingredients: [..._builderIngredients],
    nutrition:   nut,
  };

  CustomMealDB.save(customMeal);

  const foodMap = {};
  getAllFdbFoods().forEach(f => (foodMap[f.id] = f));

  _builderIngredients.forEach(({ foodId, grams }) => {
    const food = foodMap[foodId];
    if (food) FoodLog.add(target, food, grams);
  });

  renderCustomMealsSection();
  if (document.getElementById("savedMealsPicker").classList.contains("open")) {
    _renderSavedMealsPicker();
  }
  closeBuilderModal();
  showToast(`âœ“ "${name}" طھظ…طھ ط¥ط¶ط§ظپطھظ‡ط§ ط¥ظ„ظ‰ ${MEAL_LABELS[target] || target}`);
}

/* â”€â”€â”€ 11. Add saved custom meal to a meal slot â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function addCustomMealToLog(customId, target) {
  const meals   = CustomMealDB.getAll();
  const meal    = meals.find(m => m.id === customId);
  if (!meal) return;

  /* â”€â”€ If this is a manual-entry meal, ensure its virtual food is accessible â”€â”€ */
  if (meal._manualFood && !_fdbUserFoods.find(f => f.id === meal._manualFood.id)) {
    _fdbUserFoods.push(meal._manualFood);
  }

  const foodMap = {};
  getAllFdbFoods().forEach(f => (foodMap[f.id] = f));

  let added = 0;
  meal.ingredients.forEach(({ foodId, grams }) => {
    const food = foodMap[foodId];
    if (food) { FoodLog.add(target, food, grams); added++; }
  });

  if (!added) {
    showToast(`âڑ ï¸ڈ طھط¹ط°ظ‘ط± ط¥ط¶ط§ظپط© "${meal.name}" â€” ظ‚ط¯ طھظƒظˆظ† ط§ظ„ط¨ظٹط§ظ†ط§طھ طھط§ظ„ظپط©`);
    return;
  }

  showToast(`âœ“ "${meal.name}" ط£ط¶ظٹظپطھ ط¥ظ„ظ‰ ${MEAL_LABELS[target] || target}`);
}

/* â”€â”€â”€ 12. Delete saved custom meal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function deleteCustomMeal(customId) {
  CustomMealDB.remove(customId);
  renderCustomMealsSection();
  /* If picker is open, refresh it live */
  if (document.getElementById("savedMealsPicker").classList.contains("open")) {
    _renderSavedMealsPicker();
  }
  showToast("ًں—‘ طھظ… ط­ط°ظپ ط§ظ„ظˆط¬ط¨ط©");
}

/* â”€â”€â”€ 13. Render Custom Meals Section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderCustomMealsSection() {
  const meals   = CustomMealDB.getAll();
  const list    = document.getElementById("customMealsList");
  const empty   = document.getElementById("customMealsEmpty");
  const count   = document.getElementById("customMealsCount");

  if (count) count.textContent = `${meals.length} ظˆط¬ط¨ط©`;

  if (!meals.length) {
    list.innerHTML = "";
    list.appendChild(empty);
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  list.innerHTML = meals.map(m => {
    const ingrNames = m.ingredients.map(i => {
      const f = getAllFdbFoods().find(x => x.id === i.foodId);
      return f ? `${(f.nameAr || f.name)} (${i.grams}g)` : i.foodId ? `(${i.grams}g)` : "";
    }).filter(Boolean).join(" آ· ");

    return `
      <div class="custom-meal-card">
        <div class="custom-meal-card__info">
          <div class="custom-meal-card__name">ًںچ½ ${m.name}</div>
          <div class="custom-meal-card__ingredients">${ingrNames}</div>
          <div class="custom-meal-card__macros">
            P${m.nutrition.protein}g آ· F${m.nutrition.fat}g آ· C${m.nutrition.carbs}g
          </div>
        </div>
        <div class="custom-meal-card__cal">${m.nutrition.calories} kcal</div>
        <div class="custom-meal-card__actions">
          <select class="builder-ingredient-select" id="addSelect-${m.id}"
                  style="width:90px;font-size:.7rem;padding:4px 6px">
            <option value="breakfast">ط¥ظپط·ط§ط±</option>
            <option value="lunch" selected>ط؛ط¯ط§ط،</option>
            <option value="dinner">ط¹ط´ط§ط،</option>
            <option value="snacks">ط®ظپظٹظپط©</option>
          </select>
          <button class="custom-meal-card__btn custom-meal-card__btn--add"
                  onclick="addCustomMealToLog('${m.id}', document.getElementById('addSelect-${m.id}').value)">
            + ط£ط¶ظپ
          </button>
          <button class="custom-meal-card__btn custom-meal-card__btn--del"
                  onclick="deleteCustomMeal('${m.id}')">ًں—‘</button>
        </div>
      </div>`;
  }).join("");
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   13. PERSISTENCE â€” localStorage layer
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   Storage key  : "mealplanner_v1"
   Saved shape  : {
     date    : "YYYY-MM-DD",           // day this snapshot belongs to
     entries : { breakfast:[], ... },  // FoodLog.entries â€” food objects by id
     savedAt : ISO timestamp
   }

   Strategy
   â”€â”€â”€â”€â”€â”€â”€â”€â”€
   â€¢ Every mutation (add / remove / resetMeal) calls Storage.save() via hook.
   â€¢ On DOMContentLoaded, Storage.load() runs BEFORE updateAll().
   â€¢ FoodLog entries reference foodDB objects by id â€” serialisation
     stores the id and grams only; deserialisation re-resolves them
     from foodDB so the live reference is always fresh.
   â€¢ If the saved date differs from today, a stale-data warning is shown
     but data is still loaded (user may work across midnight).
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   ADD FOOD DROPDOWN â€” Part 2 toggle / close helpers
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */
const MEALS_ALL = ["breakfast", "lunch", "dinner", "snacks"];

/** Close every open add-dropdown across all meal sections. */
function closeAllDropdowns() {
  MEALS_ALL.forEach(m => {
    const wrap = document.getElementById(`addWrap-${m}`);
    if (wrap) wrap.classList.remove("open");
  });
}

/** Toggle the add-dropdown for one meal; close others first. */
function toggleAddDropdown(meal, e) {
  if (e) { e.stopPropagation(); }
  const wrap   = document.getElementById(`addWrap-${meal}`);
  if (!wrap) return;
  const isOpen = wrap.classList.contains("open");
  closeAllDropdowns();
  if (!isOpen) {
    wrap.classList.add("open");
    _dropdownJustOpened = true;
  }
}

/* Close dropdowns when clicking outside any add-btn-wrap */
let _dropdownJustOpened = false;
document.addEventListener("click", function(e) {
  if (_dropdownJustOpened) { _dropdownJustOpened = false; return; }
  if (!e.target.closest(".add-btn-wrap")) closeAllDropdowns();
});

/* Close on Escape (capture phase so it fires before modal handlers) */
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") closeAllDropdowns();
}, true);

/**
 * Open the Custom Meal Builder pre-selected to a specific meal slot.
 * Called from the per-meal "ط¥ظ†ط´ط§ط، ظˆط¬ط¨ط© ظ…ط±ظƒط¨ط©" dropdown item.
 */
function openBuilderModalForMeal(meal) {
  openBuilderModal();
  const sel = document.getElementById("builderTargetMeal");
  if (sel) sel.value = meal;
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   PART 3 â€” REUSE CUSTOM MEALS PICKER
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   Feature: "My Saved Meals" quick-add option inside every meal
   section's dropdown. When the user clicks "ط¥ط¶ط§ظپط© ظˆط¬ط¨ط© ظ…ط­ظپظˆط¸ط©"
   a compact picker sheet slides up, showing all saved custom meals
   with an instant-add button.

   Flow:
     Dropdown "ط¥ط¶ط§ظپط© ظˆط¬ط¨ط© ظ…ط­ظپظˆط¸ط©" â†’
       openSavedMealsPicker(meal) â†’
         Renders picker with saved meals â†’
           User taps "ط£ط¶ظپ" â†’
             addCustomMealToLog(id, meal) â†’
               FoodLog.add() for each ingredient â†’
                 Macros + dashboard update + Storage.save()
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/** Currently targeted meal for the saved-meals picker. */
let _pickerMeal = null;

/**
 * Open the saved-meals picker sheet for a specific meal slot.
 * @param {string} meal  â€” "breakfast" | "lunch" | "dinner" | "snacks"
 */
function openSavedMealsPicker(meal) {
  _pickerMeal = meal;
  _renderSavedMealsPicker();
  document.getElementById("savedMealsPicker").classList.add("open");
  /* Update the picker header to show which meal we're adding to */
  const tag = document.getElementById("pickerMealTag");
  if (tag) {
    tag.textContent = MEAL_LABELS[meal] || meal;
    tag.dataset.meal = meal;
  }
}

/** Close the saved-meals picker without adding anything. */
function closeSavedMealsPicker() {
  document.getElementById("savedMealsPicker").classList.remove("open");
  _pickerMeal = null;
}

/**
 * Render the list of saved custom meals inside the picker.
 * Called every time the picker opens (ensures fresh data).
 */
function _renderSavedMealsPicker() {
  const meals    = CustomMealDB.getAll();
  const list     = document.getElementById("pickerMealList");
  const empty    = document.getElementById("pickerEmptyState");

  if (!meals.length) {
    list.innerHTML  = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  list.innerHTML = meals.map(m => {
    /* Build a compact ingredient summary (max 3 items shown) */
    const ingrSummary = m.ingredients
      .slice(0, 3)
      .map(i => {
        const f = getAllFdbFoods().find(x => x.id === i.foodId);
        return f ? `${f.emoji} ${f.nameAr} ${i.grams}g` : "";
      })
      .filter(Boolean)
      .join(" آ· ");
    const moreCount = m.ingredients.length > 3 ? ` +${m.ingredients.length - 3}` : "";

    return `
      <div class="picker-meal-card" id="pickerCard-${m.id}">
        <div class="picker-meal-card__body">
          <div class="picker-meal-card__name">ًںچ½ ${m.name}</div>
          <div class="picker-meal-card__ingredients">${ingrSummary}${moreCount}</div>
          <div class="picker-meal-card__macros">
            <span class="picker-mac picker-mac--cal">${m.nutrition.calories} kcal</span>
            <span class="picker-mac picker-mac--pro">P ${m.nutrition.protein}g</span>
            <span class="picker-mac picker-mac--fat">F ${m.nutrition.fat}g</span>
            <span class="picker-mac picker-mac--carb">C ${m.nutrition.carbs}g</span>
          </div>
        </div>
        <button class="picker-add-btn" onclick="pickerAddMeal('${m.id}')" title="ط£ط¶ظپ ظ„ظ„ظˆط¬ط¨ط©">
          <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          ط£ط¶ظپ
        </button>
      </div>`;
  }).join("");
}

/**
 * Add a saved custom meal to the currently targeted meal slot.
 * Animates the card briefly to confirm, then closes the picker.
 * @param {string} customId â€” the custom meal's id
 */
function pickerAddMeal(customId) {
  if (!_pickerMeal) return;

  /* Visual feedback â€” flash the card green */
  const card = document.getElementById(`pickerCard-${customId}`);
  if (card) {
    card.classList.add("picker-meal-card--added");
    setTimeout(() => card.classList.remove("picker-meal-card--added"), 600);
  }

  addCustomMealToLog(customId, _pickerMeal);

  /* Small delay so the user sees the flash before close */
  setTimeout(closeSavedMealsPicker, 350);
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   13. PERSISTENCE â€” localStorage layer
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   Storage key  : "mealplanner_v1"
   Saved shape  : {
     date    : "YYYY-MM-DD",           // day this snapshot belongs to
     entries : { breakfast:[], ... },  // FoodLog.entries â€” food objects by id
     savedAt : ISO timestamp
   }

   Strategy
   â”€â”€â”€â”€â”€â”€â”€â”€â”€
   â€¢ Every mutation (add / remove / resetMeal) calls Storage.save() via hook.
   â€¢ On DOMContentLoaded, Storage.load() runs BEFORE updateAll().
   â€¢ FoodLog entries reference foodDB objects by id â€” serialisation
     stores the id and grams only; deserialisation re-resolves them
     from foodDB so the live reference is always fresh.
   â€¢ If the saved date differs from today, a stale-data warning is shown
     but data is still loaded (user may work across midnight).
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

const Storage = (() => {
  const KEY = "mealplanner_v1";

  /* â”€â”€ helpers â”€â”€ */
  function todayStr() {
    return new Date().toLocaleDateString("ar-EG", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
  }
  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }

  /* â”€â”€ save indicator UI â”€â”€ */
  let _saveTimer = null;
  function setSaveState(state, label) {
    const ind = document.getElementById("saveIndicator");
    const lbl = document.getElementById("saveLabel");
    if (!ind || !lbl) return;
    ind.className = `save-indicator ${state}`;
    lbl.textContent = label;
  }

  /* â”€â”€ serialise FoodLog.entries â†’ storable array â”€â”€ */
  function serialiseEntries() {
    const out = {};
    MEALS.forEach(meal => {
      out[meal] = FoodLog.entries[meal].map(({ id, food, grams }) => ({
        eid: id,          // entry timestamp id
        fid: food.id,     // food database id
        grams,
      }));
    });
    return out;
  }

  /* â”€â”€ deserialise back to FoodLog.entries â”€â”€ */
  function deserialiseEntries(raw) {
    const foodMap = {};
    getAllFdbFoods().forEach(f => (foodMap[f.id] = f));

    MEALS.forEach(meal => {
      const rows = raw[meal] || [];
      FoodLog.entries[meal] = rows
        .map(({ eid, fid, grams }) => {
          const food = foodMap[fid];
          if (!food) return null;                   // guard: food removed from DB
          return { id: eid, food, grams };
        })
        .filter(Boolean);
    });
  }

  /* â”€â”€ public API â”€â”€ */
  return {

    save() {
      setSaveState("saving", "ط¬ط§ط±ظٹ ط§ظ„ط­ظپط¸â€¦");
      clearTimeout(_saveTimer);
      _saveTimer = setTimeout(() => {
        try {
          const payload = {
            date:    todayISO(),
            entries: serialiseEntries(),
            savedAt: new Date().toISOString(),
          };
          localStorage.setItem(KEY, JSON.stringify(payload));
          setSaveState("saved", "طھظ… ط§ظ„ط­ظپط¸");
          /* Fade label after 3 s */
          setTimeout(() => setSaveState("saved", "ظ…ط­ظپظˆط¸"), 3000);
        } catch (e) {
          /* Quota exceeded or private browsing â€” fail silently */
          setSaveState("", "â€”");
          console.warn("MealPlanner: localStorage save failed", e);
        }
      }, 400); /* debounce â€” batch rapid changes */
    },

    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return { found: false };
        const payload = JSON.parse(raw);
        if (!payload || !payload.entries) return { found: false };
        deserialiseEntries(payload.entries);
        /* Re-sync macros for every meal (don't call updateAll yet â€” caller does it) */
        MEALS.forEach(meal => FoodLog._syncMealMacrosQuiet(meal));
        return { found: true, date: payload.date, savedAt: payload.savedAt };
      } catch (e) {
        console.warn("MealPlanner: localStorage load failed", e);
        return { found: false };
      }
    },

    clear() {
      localStorage.removeItem(KEY);
      setSaveState("", "â€”");
    },

    todayStr,
    todayISO,
  };
})();

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   Hook Storage.save() into every mutation
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const _origAdd    = FoodLog.add.bind(FoodLog);
const _origRemove = FoodLog.remove.bind(FoodLog);

FoodLog.add = function(meal, food, grams) {
  _origAdd(meal, food, grams);
  Storage.save();
};
FoodLog.remove = function(meal, entryId) {
  _origRemove(meal, entryId);
  Storage.save();
};

/* Also hook resetMeal so it saves after clearing */
const _origResetMeal = window.resetMeal;
window.resetMeal = function(meal) {
  _origResetMeal(meal);
  Storage.save();
};

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   New Day â€” confirm dialog
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function openNewDayConfirm() {
  document.getElementById("confirmNewDate").textContent = Storage.todayStr();
  document.getElementById("newDayConfirm").classList.add("open");
}

function closeNewDayConfirm() {
  document.getElementById("newDayConfirm").classList.remove("open");
}

function executeNewDay() {
  /* â”€â”€ 1. Save today to history BEFORE clearing â”€â”€ */
  HistoryDB.saveDay();

  /* â”€â”€ 2. Clear all FoodLog entries â”€â”€ */
  MEALS.forEach(meal => {
    FoodLog.entries[meal] = [];
    FoodLog._syncMealMacrosQuiet(meal);
    renderFoodLog(meal);
    syncResetBtn(meal);
  });
  /* Clear State */
  MEALS.forEach(meal => MACROS.forEach(m => (State.meals[meal][m] = 0)));
  /* Clear storage & update UI */
  Storage.clear();
  WaterState.reset();
  waterRenderBottles();
  updateAll();
  closeNewDayConfirm();
  _historyUpdateFab();
  showToast("طھظ… ط­ظپط¸ ظٹظˆظ… ط£ظ…ط³ ظˆط¨ط¯ط، ظٹظˆظ… ط¬ط¯ظٹط¯ ًںŒ…");
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   HISTORY DATABASE
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   Saves daily snapshots to localStorage under "mealplanner_history_v1"
   Structure: array of day objects sorted newest-first:
   {
     date:    "YYYY-MM-DD",
     dateStr: "ط§ظ„ط«ظ„ط§ط«ط§ط،طŒ 7 ظ…ط§ظٹظˆ 2026",
     savedAt: ISO timestamp,
     totals:  { calories, protein, fat, carbs, veg },
     water:   { ml, bottles },
     meals: {
       breakfast: { cal, items: [{nameAr, nameEn, grams, cal}] },
       lunch: ..., dinner: ..., snacks: ...
     }
   }
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

const HistoryDB = (() => {
  const KEY      = "mealplanner_history_v1";
  const MAX_DAYS = 60; // keep up to 60 days

  let _days = [];

  function _load() {
    try {
      const raw = localStorage.getItem(KEY);
      _days = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(_days)) _days = [];
    } catch(e) { _days = []; }
  }

  function _persist() {
    try { localStorage.setItem(KEY, JSON.stringify(_days)); } catch(e) {}
  }

  _load(); // hydrate immediately

  return {

    getAll() { return [..._days]; },

    saveDay() {
      /* Build snapshot from current State + FoodLog */
      const t = State.totals;

      /* Skip if nothing was logged today */
      const hasData = MEALS.some(m => FoodLog.entries[m].length > 0);
      if (!hasData) return;

      const dateISO = Storage.todayISO();

      /* Replace if same date already saved (e.g. user pressed "new day" twice) */
      _days = _days.filter(d => d.date !== dateISO);

      const mealSnapshots = {};
      const MEAL_LABELS_AR = { breakfast:"ط§ظ„ط¥ظپط·ط§ط±", lunch:"ط§ظ„ط؛ط¯ط§ط،", dinner:"ط§ظ„ط¹ط´ط§ط،", snacks:"ط®ظپظٹظپط©" };
      MEALS.forEach(meal => {
        const entries = FoodLog.entries[meal];
        const mealCal = Math.round(
          entries.reduce((s, { food, grams }) =>
            s + (food.cal || 0) * grams / 100, 0)
        );
        mealSnapshots[meal] = {
          cal:   mealCal,
          label: MEAL_LABELS_AR[meal],
          items: entries.map(({ food, grams }) => ({
            nameAr: food.nameAr || food.name,
            nameEn: food.nameEn || "",
            grams,
            cal:    Math.round((food.cal || 0) * grams / 100),
          })),
        };
      });

      const dayObj = {
        date:    dateISO,
        dateStr: new Date().toLocaleDateString("ar-EG", {
          weekday: "long", year: "numeric", month: "long", day: "numeric"
        }),
        savedAt: new Date().toISOString(),
        totals:  {
          calories: t.calories,
          protein:  Math.round(t.protein * 10) / 10,
          fat:      Math.round(t.fat     * 10) / 10,
          carbs:    Math.round(t.carbs   * 10) / 10,
          veg:      Math.round(t.veg     * 10) / 10,
        },
        water: {
          ml:      WaterState.totalML(),
          bottles: WaterState.get(),
        },
        meals: mealSnapshots,
      };

      /* Prepend (newest first) and trim to MAX_DAYS */
      _days.unshift(dayObj);
      if (_days.length > MAX_DAYS) _days = _days.slice(0, MAX_DAYS);
      _persist();
    },

    remove(dateISO) {
      _days = _days.filter(d => d.date !== dateISO);
      _persist();
    },

    count() { return _days.length; },
  };
})();

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   HISTORY MODAL UI
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function openHistoryModal() {
  _renderHistoryModal();
  document.getElementById("historyModal").classList.add("open");
}

function closeHistoryModal() {
  document.getElementById("historyModal").classList.remove("open");
}

function _historyUpdateFab() {
  const count = HistoryDB.count();
  const badge = document.getElementById("historyFabBadge");
  if (!badge) return;
  if (count > 0) {
    badge.textContent = count;
    badge.style.display = "inline-flex";
  } else {
    badge.style.display = "none";
  }
}

function _daysAgo(dateISO) {
  const today = new Date(); today.setHours(0,0,0,0);
  const d     = new Date(dateISO); d.setHours(0,0,0,0);
  const diff  = Math.round((today - d) / 86400000);
  if (diff === 1) return "ط£ظ…ط³";
  if (diff === 0) return "ط§ظ„ظٹظˆظ…";
  return `ظ…ظ†ط° ${diff} ط£ظٹط§ظ…`;
}

function _renderHistoryModal() {
  const days   = HistoryDB.getAll();
  const body   = document.getElementById("historyBody");
  const count  = document.getElementById("historyCount");
  if (count) count.textContent = `${days.length} ظٹظˆظ…`;

  if (!days.length) {
    body.innerHTML = `
      <div class="history-empty">
        <div class="history-empty__icon">ًں“‹</div>
        <div>ظ„ط§ ظٹظˆط¬ط¯ ط³ط¬ظ„ ط£ظٹط§ظ… ط³ط§ط¨ظ‚ط© ط¨ط¹ط¯</div>
        <div style="font-size:.72rem;margin-top:6px;color:var(--text-muted)">ط¹ظ†ط¯ ط¨ط¯ط، ظٹظˆظ… ط¬ط¯ظٹط¯ ط³ظٹظڈط­ظپط¸ ط§ظ„ظٹظˆظ… ط§ظ„ط­ط§ظ„ظٹ ظ‡ظ†ط§ طھظ„ظ‚ط§ط¦ظٹط§ظ‹</div>
      </div>`;
    return;
  }

  const MEAL_EMOJI = { breakfast:"ًںŒ…", lunch:"âک€ï¸ڈ", dinner:"ًںŒ™", snacks:"ًںچژ" };

  body.innerHTML = days.map((day, idx) => {
    const pct = Math.min(100, Math.round((day.totals.calories / TARGET_KCAL) * 100));
    const over = day.totals.calories > TARGET_KCAL;

    /* Macro bars */
    const macroBars = [
      { label:"ط¨ط±ظˆطھظٹظ†", val: day.totals.protein, target: MACRO_TARGETS.protein, color: "var(--protein)" },
      { label:"ط¯ظ‡ظˆظ†",   val: day.totals.fat,     target: MACRO_TARGETS.fat,     color: "var(--fat)" },
      { label:"ظƒط§ط±ط¨",   val: day.totals.carbs,   target: MACRO_TARGETS.carbs,   color: "var(--carbs)" },
    ].map(m => {
      const p = Math.min(100, Math.round((m.val / m.target) * 100));
      return `<div class="history-mbar">
        <span class="history-mbar__label">${m.label}</span>
        <div class="history-mbar__track"><div class="history-mbar__fill" style="width:${p}%;background:${m.color}"></div></div>
        <span class="history-mbar__val">${m.val}g</span>
      </div>`;
    }).join("");

    /* Meal cells */
    const mealCells = MEALS.map(meal => {
      const ms = day.meals[meal];
      if (!ms || !ms.items.length) return "";
      const preview = ms.items.slice(0,3).map(i => i.nameAr).join(" آ· ");
      const more    = ms.items.length > 3 ? ` +${ms.items.length - 3}` : "";
      return `<div class="history-meal-cell">
        <span class="history-meal-cell__emoji">${MEAL_EMOJI[meal]}</span>
        <div class="history-meal-cell__info">
          <div class="history-meal-cell__name">${ms.label}</div>
          <div class="history-meal-cell__items">${preview}${more}</div>
        </div>
        <span class="history-meal-cell__cal">${ms.cal}</span>
      </div>`;
    }).filter(Boolean).join("");

    const waterRow = day.water && day.water.ml > 0
      ? `<div class="history-water-row">
          <span>ًں’§ ط§ظ„ظ…ط§ط،:</span>
          <span class="history-water-row__val">${day.water.ml} ظ…ظ„</span>
          <span>(${day.water.bottles} ${day.water.bottles === 1 ? "ط²ط¬ط§ط¬ط©" : "ط²ط¬ط§ط¬ط§طھ"})</span>
         </div>`
      : "";

    return `
      <div class="history-day" id="hday-${idx}">
        <div class="history-day__header" onclick="_toggleHistoryDay(${idx})">
          <div class="history-day__date-group">
            <span class="history-day__dot" style="${over ? 'background:#D07070;box-shadow:0 0 6px rgba(208,112,112,.4)' : ''}"></span>
            <div>
              <div class="history-day__date">${day.dateStr}</div>
            </div>
            <span class="history-day__ago">${_daysAgo(day.date)}</span>
          </div>
          <div class="history-day__summary">
            <div class="history-day__macros">
              <span class="history-macro-pill history-macro-pill--pro">${day.totals.protein}g</span>
              <span class="history-macro-pill history-macro-pill--carb">${day.totals.carbs}g</span>
              <span class="history-macro-pill history-macro-pill--wat">${day.water?.ml || 0}ml</span>
            </div>
            <span class="history-day__cal">${day.totals.calories}</span>
            <svg class="history-day__chevron" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>

        <div class="history-day__body">

          <!-- Cal bar -->
          <div class="history-cal-bar-wrap">
            <div class="history-cal-bar-label">
              <span>ط§ظ„ط³ط¹ط±ط§طھ ط§ظ„ط­ط±ط§ط±ظٹط©</span>
              <span>${day.totals.calories} / ${TARGET_KCAL} kcal (${pct}%)</span>
            </div>
            <div class="history-cal-bar-track">
              <div class="history-cal-bar-fill ${over ? 'over' : ''}" style="width:${pct}%"></div>
            </div>
          </div>

          <!-- Macro bars -->
          <div class="history-macro-bars">${macroBars}</div>

          <!-- Meal cells -->
          ${mealCells ? `<div class="history-meals-grid">${mealCells}</div>` : ""}

          <!-- Water -->
          ${waterRow}

          <!-- Delete -->
          <div style="display:flex;justify-content:flex-end">
            <button class="history-day__del" onclick="_deleteHistoryDay('${day.date}')">ًں—‘ ط­ط°ظپ ظ‡ط°ط§ ط§ظ„ظٹظˆظ…</button>
          </div>

        </div>
      </div>`;
  }).join("");
}

function _toggleHistoryDay(idx) {
  const el = document.getElementById(`hday-${idx}`);
  if (el) el.classList.toggle("expanded");
}

function _deleteHistoryDay(dateISO) {
  if (!confirm("ظ‡ظ„ طھط±ظٹط¯ ط­ط°ظپ ط³ط¬ظ„ ظ‡ط°ط§ ط§ظ„ظٹظˆظ… ظ†ظ‡ط§ط¦ظٹط§ظ‹طں")) return;
  HistoryDB.remove(dateISO);
  _renderHistoryModal();
  _historyUpdateFab();
  showToast("ًں—‘ طھظ… ط­ط°ظپ ط³ط¬ظ„ ط§ظ„ظٹظˆظ…");
}

/* Init history fab badge on load */
document.addEventListener("DOMContentLoaded", () => {
  _historyUpdateFab();

  /* Close history modal on overlay click */
  const histModal = document.getElementById("historyModal");
  if (histModal) {
    histModal.addEventListener("click", e => {
      if (e.target === histModal) closeHistoryModal();
    });
  }
});

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   Restore banner
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function showRestoreBanner(savedAt) {
  const slot = document.getElementById("restoreBannerSlot");
  if (!slot) return;
  let timeLabel = "";
  try {
    const d = new Date(savedAt);
    timeLabel = d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } catch(_) {}
  slot.innerHTML = `
    <div class="restore-banner" onclick="dismissRestoreBanner()" title="ط§ط¶ط؛ط· ظ„ظ„ط¥ط®ظپط§ط،">
      <span class="restore-banner__icon">âœ…</span>
      <span class="restore-banner__text">طھظ… ط§ط³طھط¹ط§ط¯ط© ط¨ظٹط§ظ†ط§طھظƒ ط§ظ„ظ…ط­ظپظˆط¸ط©${timeLabel ? ` (${timeLabel})` : ""}</span>
      <button class="restore-banner__close" onclick="dismissRestoreBanner()" aria-label="ط¥ط؛ظ„ط§ظ‚">âœ•</button>
    </div>`;
  /* Auto-dismiss after 5 s */
  setTimeout(dismissRestoreBanner, 5000);
}

function dismissRestoreBanner() {
  const slot = document.getElementById("restoreBannerSlot");
  if (slot) slot.innerHTML = "";
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   FOOD REFERENCE DATABASE SYSTEM
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   FUNCTIONS:
     calculateFoodByGrams(food, grams)  â†’ { calories, protein, fat, carbs }
     calculateMealTotals(mealItems)     â†’ { calories, protein, fat, carbs }
     saveFoodDatabase()                 â†’ saves to localStorage "foodDatabase"
     loadFoodDatabase()                 â†’ loads from localStorage "foodDatabase"
     addFoodToDatabase()                â†’ reads form + validates + saves
     addItemToMeal(foodId, grams)       â†’ adds calculated item to _fdbMealItems[]

   DATA STRUCTURE â€” food entry (user-defined):
     { id, name, nameEn, nameAr, emoji,
       cal, calories_per_100g,
       protein, protein_per_100g,
       fat, fat_per_100g,
       carbs, carbs_per_100g,
       isVeg, isUserDefined }

   DATA STRUCTURE â€” meal item:
     { foodId, grams, calculated: { calories, protein, fat, carbs } }
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€â”€ 1. CORE CALCULATION FUNCTIONS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

/**
 * calculateFoodByGrams(food, grams)
 * Pure function â€” scales per-100g values to actual grams consumed.
 * formula: value = (grams / 100) * value_per_100g
 */
function calculateFoodByGrams(food, grams) {
  if (!food || !grams || grams <= 0) {
    return { calories: 0, protein: 0, fat: 0, carbs: 0 };
  }
  const ratio = grams / 100;
  return {
    calories: Math.round((food.calories_per_100g || food.cal     || 0) * ratio * 10) / 10,
    protein:  Math.round((food.protein_per_100g  || food.protein || 0) * ratio * 10) / 10,
    fat:      Math.round((food.fat_per_100g      || food.fat     || 0) * ratio * 10) / 10,
    carbs:    Math.round((food.carbs_per_100g    || food.carbs   || 0) * ratio * 10) / 10,
  };
}

/**
 * calculateMealTotals(mealItems)
 * Sums calculated nutrition across all meal items.
 */
function calculateMealTotals(mealItems) {
  if (!Array.isArray(mealItems) || !mealItems.length) {
    return { calories: 0, protein: 0, fat: 0, carbs: 0 };
  }
  return mealItems.reduce((totals, item) => {
    const c = item.calculated || {};
    return {
      calories: Math.round((totals.calories + (c.calories || 0)) * 10) / 10,
      protein:  Math.round((totals.protein  + (c.protein  || 0)) * 10) / 10,
      fat:      Math.round((totals.fat      + (c.fat      || 0)) * 10) / 10,
      carbs:    Math.round((totals.carbs    + (c.carbs    || 0)) * 10) / 10,
    };
  }, { calories: 0, protein: 0, fat: 0, carbs: 0 });
}

/* â”€â”€â”€ 2. PERSISTENCE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

const FDB_STORAGE_KEY = "foodDatabase";

/**
 * saveFoodDatabase()
 * Saves user-defined foods to localStorage under "foodDatabase".
 */
function saveFoodDatabase() {
  try {
    localStorage.setItem(FDB_STORAGE_KEY, JSON.stringify(_fdbUserFoods));
    return true;
  } catch (e) {
    console.warn("FoodDatabase: save failed", e);
    return false;
  }
}

/**
 * loadFoodDatabase()
 * Restores user-defined foods from localStorage.
 */
function loadFoodDatabase() {
  try {
    const raw = localStorage.getItem(FDB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn("FoodDatabase: load failed", e);
    return [];
  }
}

/* In-memory user foods â€” hydrated immediately */
let _fdbUserFoods = loadFoodDatabase();

/** Look up food by id in both built-in DB and user-defined foods */
function getFdbFoodById(id) {
  return _fdbUserFoods.find(f => f.id === id) || null;
}

/** User-defined foods only â€” no built-in defaults */
function getAllFdbFoods() {
  return [..._fdbUserFoods];
}

/* â”€â”€â”€ 3. addFoodToDatabase() â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

/**
 * addFoodToDatabase()
 * Reads FDB form â†’ validates â†’ creates/updates entry â†’ saves to localStorage.
 */
function addFoodToDatabase() {
  const nameAr = document.getElementById("fdbName").value.trim();
  const nameEn = document.getElementById("fdbNameEn").value.trim() || nameAr;
  const emoji  = document.getElementById("fdbEmoji").value.trim()  || "ًںچ½";
  const cal    = parseFloat(document.getElementById("fdbCal").value)  || 0;
  const pro    = parseFloat(document.getElementById("fdbPro").value)  || 0;
  const fat    = parseFloat(document.getElementById("fdbFat").value)  || 0;
  const carb   = parseFloat(document.getElementById("fdbCarb").value) || 0;
  const isVeg  = document.getElementById("fdbIsVeg").checked;
  const editId = document.getElementById("fdbEditId").value;

  if (!nameAr) { showToast("âڑ ï¸ڈ ط£ط¯ط®ظ„ ط§ط³ظ… ط§ظ„ط·ط¹ط§ظ…"); return; }
  if (cal <= 0) {
    showToast("âڑ ï¸ڈ ظٹط¬ط¨ ط¥ط¯ط®ط§ظ„ ظ‚ظٹظ…ط© ط§ظ„ط³ط¹ط±ط§طھ ط§ظ„ط­ط±ط§ط±ظٹط©"); return;
  }

  /* Use the calories value as entered â€” no auto-calculation */
  const finalCal = cal;

  const foodEntry = {
    id:                editId || `user_${Date.now()}`,
    name:              nameAr,
    nameEn,
    nameAr,
    emoji,
    /* Keep both naming conventions for full compat */
    cal:               finalCal,
    calories_per_100g: finalCal,
    protein:           Math.round(pro  * 10) / 10,
    protein_per_100g:  Math.round(pro  * 10) / 10,
    fat:               Math.round(fat  * 10) / 10,
    fat_per_100g:      Math.round(fat  * 10) / 10,
    carbs:             Math.round(carb * 10) / 10,
    carbs_per_100g:    Math.round(carb * 10) / 10,
    isVeg,
    isUserDefined: true,
  };

  if (editId) {
    /* Edit existing */
    const uIdx = _fdbUserFoods.findIndex(f => f.id === editId);
    if (uIdx >= 0) _fdbUserFoods[uIdx] = foodEntry;
    showToast(`âœ“ طھظ… طھط¹ط¯ظٹظ„ "${nameAr}"`);
  } else {
    /* New food â€” add to user-defined list */
    _fdbUserFoods.push(foodEntry);
    showToast(`âœ“ طھظ…طھ ط¥ط¶ط§ظپط© "${nameAr}" ط¥ظ„ظ‰ ظ‚ط§ط¹ط¯ط© ط¨ظٹط§ظ†ط§طھظƒ`);
  }

  saveFoodDatabase();
  fdbClearForm();
  fdbRefreshList();
  fdbRefreshBuilderSelect();
  _fdbRefreshFoodModal();
}

/* â”€â”€â”€ 4. DELETE / EDIT â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function deleteFoodFromDatabase(id) {
  const food = _fdbUserFoods.find(f => f.id === id);
  if (!food) return;
  _fdbUserFoods = _fdbUserFoods.filter(f => f.id !== id);
  saveFoodDatabase();
  fdbRefreshList();
  fdbRefreshBuilderSelect();
  _fdbRefreshFoodModal();
  showToast(`ًں—‘ طھظ… ط­ط°ظپ "${food.nameAr || food.name}"`);
}

function editFoodInDatabase(id) {
  const food = getFdbFoodById(id);
  if (!food || !food.isUserDefined) return;
  document.getElementById("fdbName").value   = food.nameAr || food.name || "";
  document.getElementById("fdbNameEn").value = food.nameEn || "";
  document.getElementById("fdbEmoji").value  = food.emoji  || "ًںچ½";
  document.getElementById("fdbCal").value    = food.calories_per_100g || food.cal     || "";
  document.getElementById("fdbPro").value    = food.protein_per_100g  || food.protein || "";
  document.getElementById("fdbFat").value    = food.fat_per_100g      || food.fat     || "";
  document.getElementById("fdbCarb").value   = food.carbs_per_100g    || food.carbs   || "";
  document.getElementById("fdbIsVeg").checked = !!food.isVeg;
  document.getElementById("fdbEditId").value  = id;
  document.getElementById("fdbSaveBtnLabel").textContent = "ط­ظپط¸ ط§ظ„طھط¹ط¯ظٹظ„ط§طھ";
  document.getElementById("fdbCancelEdit").style.display = "";
  fdbLivePreview();
  switchFdbTab("add");
}

function fdbCancelEdit() {
  fdbClearForm();
}

/* â”€â”€â”€ 5. FORM HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function fdbClearForm() {
  ["fdbName","fdbNameEn","fdbEmoji","fdbCal","fdbPro","fdbFat","fdbCarb"].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById("fdbIsVeg").checked = false;
  document.getElementById("fdbEditId").value  = "";
  document.getElementById("fdbCancelEdit").style.display = "none";
  document.getElementById("fdbSaveBtnLabel").textContent = "ط­ظپط¸ ط§ظ„ط·ط¹ط§ظ… ظپظٹ ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ";
  document.getElementById("fdbPreview").classList.remove("visible");
}

function fdbAutoCal() {
  // Auto-calculation disabled â€” user must enter calories manually
}

function fdbLivePreview() {
  const name = document.getElementById("fdbName").value.trim();
  const cal  = parseFloat(document.getElementById("fdbCal").value)  || 0;
  const pro  = parseFloat(document.getElementById("fdbPro").value)  || 0;
  const fat  = parseFloat(document.getElementById("fdbFat").value)  || 0;
  const carb = parseFloat(document.getElementById("fdbCarb").value) || 0;
  const preview = document.getElementById("fdbPreview");
  if (!name && !cal && !pro && !fat && !carb) {
    preview.classList.remove("visible"); return;
  }
  preview.classList.add("visible");
  document.getElementById("prevCal").textContent  = cal || 0;
  document.getElementById("prevPro").textContent  = pro  + "g";
  document.getElementById("prevFat").textContent  = fat  + "g";
  document.getElementById("prevCarb").textContent = carb + "g";
}

/* â”€â”€â”€ 6. DB LIST RENDERING â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

let _fdbSearchQuery = "";

function fdbFilterList(q) {
  _fdbSearchQuery = (q || "").trim().toLowerCase();
  fdbRefreshList();
}

function fdbRefreshList() {
  const list  = document.getElementById("fdbList");
  const count = document.getElementById("fdbCount");
  if (!list) return;
  const all = getAllFdbFoods();
  if (count) count.textContent = all.length > 0 ? `${all.length} ط·ط¹ط§ظ…` : "ظپط§ط±ط؛ط©";
  const q = _fdbSearchQuery;
  const filtered = q
    ? all.filter(f =>
        (f.nameAr || f.name || "").toLowerCase().includes(q) ||
        (f.nameEn || "").toLowerCase().includes(q)
      )
    : all;

  if (!filtered.length) {
    if (!q) {
      list.innerHTML = `<div class="fdb-empty" style="text-align:center;padding:30px 16px">
        <div style="font-size:2rem;margin-bottom:10px">ًںچ½</div>
        <div style="font-weight:600;margin-bottom:6px">ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ ظپط§ط±ط؛ط©</div>
        <div style="font-size:.74rem;color:var(--text-muted)">ط§ط¶ط؛ط· ط¹ظ„ظ‰ طھط¨ظˆظٹط¨ "ط¥ط¶ط§ظپط© / طھط¹ط¯ظٹظ„ ط·ط¹ط§ظ…" ظ„ط¥ط¶ط§ظپط© ط·ط¹ط§ظ…ظƒ ط§ظ„ط£ظˆظ„</div>
      </div>`;
    } else {
      list.innerHTML = `<div class="fdb-empty">ظ„ط§ طھظˆط¬ط¯ ظ†طھط§ط¦ط¬ ظ„ظ€ "${q}"</div>`;
    }
    return;
  }

  list.innerHTML = filtered.map(f => {
    const cal  = f.calories_per_100g || f.cal     || 0;
    const pro  = f.protein_per_100g  || f.protein || 0;
    const fat  = f.fat_per_100g      || f.fat     || 0;
    const carb = f.carbs_per_100g    || f.carbs   || 0;
    const isUser = !!f.isUserDefined;
    return `
      <div class="fdb-item ${isUser ? "fdb-item--user" : ""}">
        <div class="fdb-item__emoji">${f.emoji || "ًںچ½"}</div>
        <div class="fdb-item__info">
          <div class="fdb-item__name">${f.nameAr || f.name}${f.nameEn && f.nameEn !== (f.nameAr || f.name) ? ` آ· <span style="font-weight:400;color:var(--text-muted)">${f.nameEn}</span>` : ""}</div>
          <div class="fdb-item__macros">ًں”¥ ${cal} kcal آ· ًں¥© ${pro}g آ· ًں«’ ${fat}g آ· ًںŒ¾ ${carb}g â€” ظ„ظƒظ„ 100g</div>
        </div>
        ${isUser ? `<span class="fdb-item__badge">ظ…ط®طµطµ</span>` : ""}
        <div class="fdb-item__actions">
          ${isUser ? `
            <button class="fdb-btn fdb-btn--edit" onclick="editFoodInDatabase('${f.id}')" title="طھط¹ط¯ظٹظ„">âœڈï¸ڈ</button>
            <button class="fdb-btn fdb-btn--del"  onclick="deleteFoodFromDatabase('${f.id}')" title="ط­ط°ظپ">ًں—‘</button>
          ` : ""}
        </div>
      </div>`;
  }).join("");
}

/* â”€â”€â”€ 7. MODAL OPEN / CLOSE / TABS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function openFdbModal() {
  fdbClearForm();
  _fdbSearchQuery = "";
  const si = document.getElementById("fdbSearchInput");
  if (si) si.value = "";
  fdbRefreshList();
  document.getElementById("fdbModal").classList.add("open");
}

function closeFdbModal() {
  document.getElementById("fdbModal").classList.remove("open");
}

function switchFdbTab(tab) {
  document.getElementById("fdbTabAdd").classList.toggle("active",    tab === "add");
  document.getElementById("fdbTabBrowse").classList.toggle("active", tab === "browse");
  document.getElementById("fdbPanelAdd").classList.toggle("active",    tab === "add");
  document.getElementById("fdbPanelBrowse").classList.toggle("active", tab === "browse");
  if (tab === "browse") fdbRefreshList();
}

/* â”€â”€â”€ 8. MEAL CALCULATOR â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

let _fdbMealItems = [];  // [{ rowId, foodId, grams, calculated }]
let _fdbRowCounter = 0;  // unique row id counter

/**
 * addItemToMeal(foodId, grams)
 * Core function: looks up food, runs calculateFoodByGrams, pushes to list.
 * Each call always adds a NEW row (no merging) so multiple items & duplicates work.
 */
function addItemToMeal(foodId, grams) {
  const food = getFdbFoodById(foodId);
  if (!food) { showToast("âڑ ï¸ڈ ط§ظ„ط·ط¹ط§ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯"); return; }
  if (!grams || grams <= 0) { showToast("âڑ ï¸ڈ ط£ط¯ط®ظ„ ظƒظ…ظٹط© طµط­ظٹط­ط©"); return; }

  const calculated = calculateFoodByGrams(food, grams);
  const rowId = ++_fdbRowCounter;

  _fdbMealItems.push({ rowId, foodId, grams, calculated });

  _fdbRenderMealItems();
  _fdbUpdateTotals();
}

/** UI wrapper â€” reads the inline form */
function fdbMealAddItem() {
  const sel   = document.getElementById("fdbMealFoodSelect");
  const grams = parseFloat(document.getElementById("fdbMealGrams").value) || 0;
  if (!sel.value) { showToast("âڑ ï¸ڈ ط§ط®طھط± ط·ط¹ط§ظ…ط§ظ‹ ط£ظˆظ„ط§ظ‹"); return; }
  if (grams < 1)  { showToast("âڑ ï¸ڈ ط£ط¯ط®ظ„ ظƒظ…ظٹط© ط£ظƒط¨ط± ظ…ظ† طµظپط±"); return; }
  addItemToMeal(sel.value, grams);
  /* keep selected food so user can quickly add another amount of same food */
  document.getElementById("fdbMealGrams").value = "100";
}

function fdbMealRemoveItem(rowId) {
  _fdbMealItems = _fdbMealItems.filter(i => i.rowId !== rowId);
  _fdbRenderMealItems();
  _fdbUpdateTotals();
}

function fdbMealReset() {
  _fdbMealItems = [];
  _fdbRowCounter = 0;
  _fdbRenderMealItems();
  _fdbUpdateTotals();
}

function _fdbRenderMealItems() {
  const container = document.getElementById("fdbMealItemsList");
  const btn       = document.getElementById("fdbAddMealBtn");
  if (!container) return;

  if (!_fdbMealItems.length) {
    container.innerHTML = `<div class="fdb-empty">ط£ط¶ظپ ط£ط·ط¹ظ…ط© ظ…ظ† ط§ظ„ظ‚ط§ط¦ظ…ط© ط£ط¹ظ„ط§ظ‡ ظ„ط¨ظ†ط§ط، ط§ظ„ظˆط¬ط¨ط© ظˆط­ط³ط§ط¨ ط¥ط¬ظ…ط§ظ„ظٹط§طھظ‡ط§</div>`;
    if (btn) btn.disabled = true;
    return;
  }
  if (btn) btn.disabled = false;

  container.innerHTML = _fdbMealItems.map(({ rowId, foodId, grams, calculated: c }) => {
    const food = getFdbFoodById(foodId);
    if (!food) return "";
    return `
      <div class="fdb-meal-item">
        <div class="fdb-meal-item__emoji">${food.emoji || "ًںچ½"}</div>
        <div class="fdb-meal-item__info">
          <div class="fdb-meal-item__name">${food.nameAr || food.name}
            <span style="font-weight:400;color:var(--text-muted)">(${grams}g)</span>
          </div>
          <div class="fdb-meal-item__calc">
            ًں”¥ ${c.calories} kcal &nbsp;آ·&nbsp; ًں¥© ${c.protein}g &nbsp;آ·&nbsp; ًں«’ ${c.fat}g &nbsp;آ·&nbsp; ًںŒ¾ ${c.carbs}g
          </div>
        </div>
        <button class="fdb-meal-item__remove" onclick="fdbMealRemoveItem(${rowId})" title="ط­ط°ظپ">âœ•</button>
      </div>`;
  }).join("");
}

function _fdbUpdateTotals() {
  const totals   = calculateMealTotals(_fdbMealItems);
  const row      = document.getElementById("fdbTotalsRow");
  const hasItems = _fdbMealItems.length > 0;
  if (row) row.style.display = hasItems ? "grid" : "none";
  if (!hasItems) return;
  document.getElementById("fdbTotalCal").textContent  = totals.calories;
  document.getElementById("fdbTotalPro").textContent  = totals.protein + "g";
  document.getElementById("fdbTotalFat").textContent  = totals.fat     + "g";
  document.getElementById("fdbTotalCarb").textContent = totals.carbs   + "g";
}

/** Commit all meal calculator items to the main FoodLog tracker */
function fdbMealCommit() {
  if (!_fdbMealItems.length) return;
  const target = document.getElementById("fdbBuilderTargetMeal").value;
  _fdbMealItems.forEach(({ foodId, grams }) => {
    const food = getFdbFoodById(foodId);
    if (food) FoodLog.add(target, food, grams);
  });
  const totals = calculateMealTotals(_fdbMealItems);
  showToast(`âœ“ ط£ط¶ظٹظپطھ ط§ظ„ظˆط¬ط¨ط© (${totals.calories} kcal) ط¥ظ„ظ‰ ${MEAL_LABELS[target] || target}`);
  fdbMealReset();
}

/* â”€â”€â”€ 9. SYNC HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function fdbRefreshBuilderSelect() {
  const sel = document.getElementById("fdbMealFoodSelect");
  if (!sel) return;
  const cur = sel.value;
  sel.innerHTML = `<option value="">â€” ط§ط®طھط± ط·ط¹ط§ظ…ط§ظ‹ ظ…ظ† ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ â€”</option>`;
  getAllFdbFoods().forEach(f => {
    const opt = document.createElement("option");
    opt.value = f.id;
    const cal = f.calories_per_100g || f.cal || 0;
    opt.textContent = `${f.emoji || ""} ${f.nameAr || f.name} (${cal} kcal/100g)`;
    sel.appendChild(opt);
  });
  if (cur) sel.value = cur;
}

function _fdbRefreshFoodModal() {
  if (document.getElementById("foodModal").classList.contains("open")) {
    filterFoods(document.getElementById("foodSearchInput").value || "");
  }
}

/* â”€â”€â”€ 10. INIT HOOK â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
document.addEventListener("DOMContentLoaded", () => {
  /* User foods are the only source â€” no built-in DB to merge with */

  /* Close FDB modal on overlay click */
  const fdbModal = document.getElementById("fdbModal");
  if (fdbModal) {
    fdbModal.addEventListener("click", e => {
      if (e.target === fdbModal) closeFdbModal();
    });
  }

  /* Populate meal calculator select */
  fdbRefreshBuilderSelect();
  _fdbRenderMealItems();

  /* Init water tracker */
  waterRenderBottles();
});

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   WATER TRACKER
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   State: number of filled 600ml bottles
   Target: 4 bottles = 2400ml (WHO daily recommendation)
   Persisted in localStorage under "waterTracker_v1"
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

const WATER_BOTTLE_ML = 600;
const WATER_TARGET_ML = 2400; // 4 bottles

const WaterState = (() => {
  const KEY = "waterTracker_v1";

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }

  let _bottles = 0;

  function _load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      /* Reset if it's a new day */
      if (p.date !== todayISO()) { _bottles = 0; _save(); return; }
      _bottles = p.bottles || 0;
    } catch(e) { _bottles = 0; }
  }

  function _save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ date: todayISO(), bottles: _bottles }));
    } catch(e) {}
  }

  _load();

  return {
    get()       { return _bottles; },
    add()       { _bottles++; _save(); },
    remove()    { if (_bottles > 0) { _bottles--; _save(); } },
    reset()     { _bottles = 0; _save(); },
    totalML()   { return _bottles * WATER_BOTTLE_ML; },
  };
})();

function waterAddBottle() {
  WaterState.add();
  waterRenderBottles();
  showToast(`ًں’§ ${WaterState.totalML()} ظ…ظ„ â€” ط£ط­ط³ظ†طھ!`);
}

function waterRemoveBottle() {
  WaterState.remove();
  waterRenderBottles();
}

function waterReset() {
  WaterState.reset();
  waterRenderBottles();
  showToast("طھظ… ظ…ط³ط­ ط³ط¬ظ„ ط§ظ„ظ…ط§ط،");
}

function waterRenderBottles() {
  const container = document.getElementById("waterBottles");
  if (!container) return;

  const filled    = WaterState.get();
  const totalML   = WaterState.totalML();
  const pct       = Math.min(100, Math.round((totalML / WATER_TARGET_ML) * 100));

  /* Update badge */
  const badge = document.getElementById("waterBadge");
  if (badge) badge.textContent = `${totalML} ظ…ظ„`;

  /* Update progress */
  const fill  = document.getElementById("waterProgressFill");
  const label = document.getElementById("waterProgressLabel");
  if (fill)  fill.style.width = `${pct}%`;
  if (label) label.textContent = `${totalML} / ${WATER_TARGET_ML} ظ…ظ„`;

  /* Render bottles */
  let html = "";
  for (let i = 0; i < Math.max(filled, 4); i++) {
    const isFilled = i < filled;
    html += `
      <div class="water-bottle-wrap" onclick="waterToggleBottle(${i})" title="${isFilled ? 'ط¥ط²ط§ظ„ط© ظ‡ط°ظ‡ ط§ظ„ط²ط¬ط§ط¬ط©' : 'طھط¹ظ„ظٹظ… ظƒظ…ظƒطھظ…ظ„ط©'}">
        <div class="water-bottle ${isFilled ? 'filled' : ''}">
          <div class="water-bottle__cap"></div>
          <div class="water-bottle__fill"></div>
        </div>
        <span class="water-bottle__label">${i + 1}</span>
      </div>`;
  }

  /* Add bottle button */
  html += `
    <div class="water-add-wrap">
      <button class="water-add-btn" onclick="event.stopPropagation(); waterAddBottle()" title="ط¥ط¶ط§ظپط© ط²ط¬ط§ط¬ط©">ï¼‹</button>
      <span style="font-size:.58rem;color:var(--text-muted);font-weight:600;">600ml</span>
    </div>`;

  container.innerHTML = html;
}

function waterToggleBottle(index) {
  const filled = WaterState.get();
  /* If clicking the last filled bottle â†’ remove, else add up to that index */
  if (index === filled - 1) {
    waterRemoveBottle();
  } else if (index >= filled) {
    /* Fill up to this bottle */
    const toAdd = index - filled + 1;
    for (let i = 0; i < toAdd; i++) WaterState.add();
    waterRenderBottles();
    showToast(`ًں’§ ${WaterState.totalML()} ظ…ظ„ â€” ط£ط­ط³ظ†طھ!`);
  }
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   EXCEL EXPORT
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   Exports:
     Sheet 1 â€” "ط³ط¬ظ„ ط§ظ„ظٹظˆظ…": each food entry with timestamp + meal
     Sheet 2 â€” "ط§ظ„ظ‚ظٹظ… ط§ظ„ط؛ط°ط§ط¦ظٹط©":  daily nutrition summary
   Uses pure JS to generate a proper .xlsx via the SheetJS-compatible
   CSV approach (no library needed â€” outputs .xls HTML table format
   that Excel opens natively).
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

function exportToExcel() {
  const today = new Date();
  const dateStr = today.toLocaleDateString("ar-EG", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
  const dateISO = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;

  const MEAL_NAME = { breakfast:"ط§ظ„ط¥ظپط·ط§ط±", lunch:"ط§ظ„ط؛ط¯ط§ط،", dinner:"ط§ظ„ط¹ط´ط§ط،", snacks:"ط®ظپظٹظپط©" };

  /* â”€â”€ Collect all log entries with timestamps â”€â”€ */
  const logRows = [];
  MEALS.forEach(meal => {
    FoodLog.entries[meal].forEach(({ food, grams, id }) => {
      /* id is a timestamp (Date.now()) â€” use it as time reference */
      const t = new Date(id);
      const timeStr = t.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      const ratio   = grams / 100;
      logRows.push({
        time:    timeStr,
        meal:    MEAL_NAME[meal] || meal,
        nameAr:  food.nameAr || food.nameEn,
        nameEn:  food.nameEn || "",
        grams,
        cal:     Math.round(food.cal * ratio),
        protein: +(food.protein * ratio).toFixed(1),
        fat:     +(food.fat     * ratio).toFixed(1),
        carbs:   +(food.carbs   * ratio).toFixed(1),
      });
    });
  });

  /* Sort by time */
  logRows.sort((a, b) => a.time.localeCompare(b.time));

  /* â”€â”€ Build HTML workbook (Excel-compatible multi-sheet) â”€â”€ */
  const t = State.totals;
  const waterML  = WaterState.totalML();
  const calPct   = Math.min(100, Math.round((t.calories / TARGET_KCAL) * 100));

  const sheetLog = `
    <table>
      <tr>
        <th colspan="9" style="background:#1A6B3A;color:#fff;font-size:14pt;text-align:center;padding:8px">
          ط³ط¬ظ„ ظˆط¬ط¨ط§طھ ظٹظˆظ… ${dateStr}
        </th>
      </tr>
      <tr style="background:#E8F5E9">
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ظˆظ‚طھ</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ظˆط¬ط¨ط©</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ط·ط¹ط§ظ… (ط¹ط±ط¨ظٹ)</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ط·ط¹ط§ظ… (ط¥ظ†ط¬ظ„ظٹط²ظٹ)</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ظƒظ…ظٹط© (g)</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط³ط¹ط±ط§طھ (kcal)</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط¨ط±ظˆطھظٹظ† (g)</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط¯ظ‡ظˆظ† (g)</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ظƒط§ط±ط¨ (g)</th>
      </tr>
      ${logRows.length ? logRows.map(r => `
        <tr>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${r.time}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${r.meal}</td>
          <td style="padding:5px 10px;border:1px solid #ddd">${r.nameAr}</td>
          <td style="padding:5px 10px;border:1px solid #ddd">${r.nameEn}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${r.grams}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;color:#C8773A;font-weight:600">${r.cal}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;color:#C8773A">${r.protein}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;color:#D4944A">${r.fat}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;color:#357252">${r.carbs}</td>
        </tr>`).join("") : `
        <tr>
          <td colspan="9" style="padding:12px;text-align:center;color:#999;border:1px solid #ddd">
            ظ„ط§ طھظˆط¬ط¯ ظˆط¬ط¨ط§طھ ظ…ط³ط¬ظ„ط© ظ„ظ‡ط°ط§ ط§ظ„ظٹظˆظ…
          </td>
        </tr>`}
      <!-- Totals row -->
      ${logRows.length ? `
      <tr style="background:#FFF3E4;font-weight:700">
        <td colspan="5" style="padding:6px 10px;border:1px solid #ccc;text-align:left">ط§ظ„ط¥ط¬ظ…ط§ظ„ظٹ ط§ظ„ظٹظˆظ…ظٹ</td>
        <td style="padding:6px 10px;border:1px solid #ccc;text-align:center;color:#C8773A">${t.calories}</td>
        <td style="padding:6px 10px;border:1px solid #ccc;text-align:center;color:#C8773A">${t.protein}</td>
        <td style="padding:6px 10px;border:1px solid #ccc;text-align:center;color:#D4944A">${t.fat}</td>
        <td style="padding:6px 10px;border:1px solid #ccc;text-align:center;color:#357252">${t.carbs}</td>
      </tr>` : ""}
    </table>`;

  const sheetNutrition = `
    <table>
      <tr>
        <th colspan="4" style="background:#1A3A6B;color:#fff;font-size:14pt;text-align:center;padding:8px">
          ط§ظ„ظ‚ظٹظ… ط§ظ„ط؛ط°ط§ط¦ظٹط© ط§ظ„ظٹظˆظ…ظٹط© â€” ${dateStr}
        </th>
      </tr>

      <tr style="background:#E8EAF6">
        <th style="padding:6px 10px;border:1px solid #ccc" colspan="4">ًں”¥ ط§ظ„ط³ط¹ط±ط§طھ ط§ظ„ط­ط±ط§ط±ظٹط©</th>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd;background:#FFF3E4">ط§ظ„ظ‡ط¯ظپ ط§ظ„ظٹظˆظ…ظٹ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700">${TARGET_KCAL} kcal</td>
        <td style="padding:5px 10px;border:1px solid #ddd;background:#FFF3E4">ط§ظ„ظ…ظڈط³طھظ‡ظ„ظƒ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700;color:#C8773A">${t.calories} kcal</td>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd;background:#FFF3E4">ط§ظ„ظ…طھط¨ظ‚ظٹ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700;color:${TARGET_KCAL - t.calories < 0 ? '#B84040' : '#357252'}">${TARGET_KCAL - t.calories} kcal</td>
        <td style="padding:5px 10px;border:1px solid #ddd;background:#FFF3E4">ظ†ط³ط¨ط© ط§ظ„ط§ط³طھظ‡ظ„ط§ظƒ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700">${calPct}%</td>
      </tr>

      <tr><td colspan="4" style="padding:4px"></td></tr>

      <tr style="background:#E8EAF6">
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ط¹ظ†طµط± ط§ظ„ط؛ط°ط§ط¦ظٹ</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ظ…ظڈط³طھظ‡ظ„ظƒ</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ظ‡ط¯ظپ</th>
        <th style="padding:6px 10px;border:1px solid #ccc">ط§ظ„ظ†ط³ط¨ط©</th>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd">ًں¥© ط¨ط±ظˆطھظٹظ†</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:600;color:#C8773A">${t.protein}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${MACRO_TARGETS.protein}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${Math.round((t.protein/MACRO_TARGETS.protein)*100)}%</td>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd">ًں«’ ط¯ظ‡ظˆظ†</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:600;color:#D4944A">${t.fat}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${MACRO_TARGETS.fat}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${Math.round((t.fat/MACRO_TARGETS.fat)*100)}%</td>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd">ًںŒ¾ ظƒط±ط¨ظˆظ‡ظٹط¯ط±ط§طھ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:600;color:#357252">${t.carbs}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${MACRO_TARGETS.carbs}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${Math.round((t.carbs/MACRO_TARGETS.carbs)*100)}%</td>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd">ًں¥¦ ط®ط¶ط±ظˆط§طھ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:600;color:#4E8A35">${t.veg}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${MACRO_TARGETS.veg}g</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${Math.round((t.veg/MACRO_TARGETS.veg)*100)}%</td>
      </tr>

      <tr><td colspan="4" style="padding:4px"></td></tr>

      <tr style="background:#E3F2FD">
        <th style="padding:6px 10px;border:1px solid #ccc" colspan="4">ًں’§ ط§ظ„ظ…ط§ط،</th>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd">ط¹ط¯ط¯ ط§ظ„ط²ط¬ط§ط¬ط§طھ (600ml)</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700;color:#3B82F6">${WaterState.get()}</td>
        <td style="padding:5px 10px;border:1px solid #ddd">ط¥ط¬ظ…ط§ظ„ظٹ ط§ظ„ظ…ط§ط،</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700;color:#3B82F6">${waterML} ظ…ظ„</td>
      </tr>
      <tr>
        <td style="padding:5px 10px;border:1px solid #ddd">ط§ظ„ظ‡ط¯ظپ ط§ظ„ظٹظˆظ…ظٹ</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${WATER_TARGET_ML} ظ…ظ„</td>
        <td style="padding:5px 10px;border:1px solid #ddd">ظ†ط³ط¨ط© ط§ظ„ط¥ظ†ط¬ط§ط²</td>
        <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:700">${Math.min(100,Math.round((waterML/WATER_TARGET_ML)*100))}%</td>
      </tr>

      <tr><td colspan="4" style="padding:4px"></td></tr>

      <tr style="background:#F3E5F5">
        <th style="padding:6px 10px;border:1px solid #ccc" colspan="4">ًںچ½ طھظˆط²ظٹط¹ ط§ظ„ظˆط¬ط¨ط§طھ</th>
      </tr>
      ${MEALS.map(meal => {
        const kcal = getMealCalories(meal);
        const entries = FoodLog.entries[meal].length;
        return `<tr>
          <td style="padding:5px 10px;border:1px solid #ddd">${MEAL_NAME[meal]}</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center;font-weight:600;color:#C8773A">${kcal} kcal</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">ط¹ط¯ط¯ ط§ظ„ط£طµظ†ط§ظپ</td>
          <td style="padding:5px 10px;border:1px solid #ddd;text-align:center">${entries}</td>
        </tr>`;
      }).join("")}

      <tr><td colspan="4" style="padding:4px"></td></tr>
      <tr style="background:#F5F5F5">
        <td colspan="4" style="padding:6px 10px;border:1px solid #ccc;font-size:9pt;color:#999;text-align:center">
          طھظ… ط§ظ„طھطµط¯ظٹط± ط¨ظˆط§ط³ط·ط© Meal Planner آ· ${dateStr}
        </td>
      </tr>
    </table>`;

  /* â”€â”€ Wrap in Excel-compatible HTML workbook â”€â”€ */
  const workbook = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>ط³ط¬ظ„ ط§ظ„ظٹظˆظ…</x:Name>
              <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet>
            <x:ExcelWorksheet>
              <x:Name>ط§ظ„ظ‚ظٹظ… ط§ظ„ط؛ط°ط§ط¦ظٹط©</x:Name>
              <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: Arial, sans-serif; direction: rtl; }
        th   { font-weight: bold; }
      </style>
    </head>
    <body>
      <div id="sheet1">${sheetLog}</div>
      <div id="sheet2" style="page-break-before:always">${sheetNutrition}</div>
    </body>
    </html>`;

  /* â”€â”€ Trigger download â”€â”€ */
  const blob = new Blob([workbook], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `meal-log-${dateISO}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`âœ“ طھظ… طھطµط¯ظٹط± ط§ظ„ط³ط¬ظ„ (${dateISO}.xls)`);
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   THEME TOGGLE â€” Dark / Light Mode
â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */
function applyTheme(mode, save = true) {
  const isLight = mode === 'light';

  /* Smooth transition flash */
  document.body.style.transition = 'background .3s ease, color .3s ease';
  setTimeout(() => { document.body.style.transition = ''; }, 400);

  document.body.classList.toggle('light-mode', isLight);

  const icon  = document.getElementById('themeIcon');
  const label = document.getElementById('themeLabel');

  if (icon && label) {
    if (isLight) {
      /* Show moon icon â†’ click to go dark */
      icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
      label.textContent = 'ط¯ط§ظƒظ†';
    } else {
      /* Show sun icon â†’ click to go light */
      icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
      label.textContent = 'ظپط§طھط­';
    }
  }

  if (save) localStorage.setItem('mealplanner_theme', mode);
}

function toggleTheme() {
  const isLight = document.body.classList.contains('light-mode');
  applyTheme(isLight ? 'dark' : 'light');
}

/* Init theme after applyTheme is defined */
(function initTheme() {
  const saved = localStorage.getItem('mealplanner_theme') || 'dark';
  applyTheme(saved, false);
})();

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   UX ENHANCEMENTS â€” JavaScript
â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€ Meal section collapse â”€â”€ */
function toggleMealCollapse(headerEl, e) {
  // Don't collapse when clicking buttons inside the header
  const ev = e || window.event;
  if (ev && ev.target && ev.target.closest('button')) return;
  const section = headerEl.closest('.meal-section');
  if (!section) return;
  section.classList.toggle('collapsed');
  // Save state
  const meal = section.dataset.meal;
  if (meal) {
    const collapsed = section.classList.contains('collapsed');
    try { localStorage.setItem('meal_collapsed_' + meal, collapsed ? '1' : '0'); } catch(e) {}
  }
}

// Restore collapse state on load
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.meal-section[data-meal]').forEach(section => {
    const meal = section.dataset.meal;
    try {
      if (localStorage.getItem('meal_collapsed_' + meal) === '1') {
        section.classList.add('collapsed');
      }
    } catch(e) {}
  });
});

/* â”€â”€ Header calorie progress bar â”€â”€ */
function updateHeaderCalBar() {
  const fill = document.getElementById('headerCalBarFill');
  if (!fill) return;
  const consumed  = parseInt(document.querySelector('[data-stat="consumed"]')?.textContent) || 0;
  const target    = parseInt(document.querySelector('[data-stat="target"]')?.textContent)   || 1;
  const pct = Math.min((consumed / target) * 100, 100);
  fill.style.width = pct + '%';
  fill.classList.toggle('over', consumed > target);
}

/* â”€â”€ Stat value pop animation â”€â”€ */
function popStatValue(statName) {
  const el = document.querySelector(`[data-stat="${statName}"]`);
  if (!el) return;
  el.classList.remove('pop');
  void el.offsetWidth; // reflow
  el.classList.add('pop');
  setTimeout(() => el.classList.remove('pop'), 400);
}

/* â”€â”€ Override updateUI to add UX touches â”€â”€ */
const _origRenderAll = null; // renderAll not defined in this version

/* â”€â”€ Smooth-scroll to section when clicking stat cells â”€â”€ */
document.addEventListener('DOMContentLoaded', () => {
  // Hook into stat updates via MutationObserver
  document.querySelectorAll('[data-stat]').forEach(el => {
    const obs = new MutationObserver(() => {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
      setTimeout(() => el.classList.remove('pop'), 400);
      updateHeaderCalBar();
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
  });

  // Flash meal cal badge on update
  document.querySelectorAll('[data-field="cal-badge"]').forEach(el => {
    new MutationObserver(() => {
      el.classList.remove('flash');
      void el.offsetWidth;
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 600);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  // Bump meal item value boxes on update
  document.querySelectorAll('.meal-item__value[data-field="grams"]').forEach(el => {
    new MutationObserver(() => {
      const box = el.closest('.meal-item__value-box');
      if (!box) return;
      box.classList.remove('bump');
      void box.offsetWidth;
      box.classList.add('bump');
      setTimeout(() => box.classList.remove('bump'), 400);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  // Smooth-scroll to dashboard on stat cell click
  document.querySelectorAll('.stat-cell--consumed').forEach(cell => {
    cell.style.cursor = 'pointer';
    cell.addEventListener('click', () => {
      document.querySelector('.dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
});
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.key === 'n' || e.key === 'N') openNewDayConfirm?.();
  if (e.key === 't' || e.key === 'T') toggleTheme?.();
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open, .confirm-overlay.open, .picker-overlay.open')
      .forEach(el => el.classList.remove('open'));
    closeAllDropdowns?.();
    closeJsonModal?.();
  }
});

/* â”€â”€ Water bottle click sound-like haptic via vibration â”€â”€ */
function waterHaptic() {
  if (navigator.vibrate) navigator.vibrate(15);
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.water-bottle-wrap').forEach(el => {
    el.addEventListener('click', waterHaptic);
  });
  const waterAddBtn = document.querySelector('.water-ctrl-btn');
  if (waterAddBtn) waterAddBtn.addEventListener('click', waterHaptic);
});

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   JSON BACKUP & RESTORE SYSTEM
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   Exports a structured JSON with a type discriminator so the
   importer can validate and merge selectively.

   Schema:
   {
     type:      "mealplanner-backup",
     version:   1,
     exportedAt: ISO timestamp,
     scope:     "full" | "today" | "history" | "customMeals" | "userFoods",
     today?:    { date, entries: { meal: [{eid, fid, grams}] } },
     history?:  [ ...day objects ],
     customMeals?: [ ...custom meal objects ],
     userFoods?: [ ...user-defined food objects ],
   }
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€â”€ Modal open / close / tabs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function openJsonModal() {
  switchJsonTab('export');
  document.getElementById('jsonImportText').value = '';
  document.getElementById('jsonImportWarning').classList.remove('show');
  document.getElementById('jsonModal').classList.add('open');
}

function closeJsonModal() {
  document.getElementById('jsonModal').classList.remove('open');
}

function switchJsonTab(tab) {
  const isExport = tab === 'export';
  document.getElementById('jsonTabExport').classList.toggle('active', isExport);
  document.getElementById('jsonTabImport').classList.toggle('active', !isExport);
  document.getElementById('jsonPanelExport').style.display = isExport ? '' : 'none';
  document.getElementById('jsonPanelImport').style.display = isExport ? 'none' : '';
  if (!isExport) {
    document.getElementById('jsonImportWarning').classList.add('show');
  }
}

/* â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function _jsonDownload(obj, filename) {
  const json = JSON.stringify(obj, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function _jsonSerialiseToday() {
  const entries = {};
  MEALS.forEach(meal => {
    entries[meal] = FoodLog.entries[meal].map(({ id, food, grams }) => ({
      eid: id, fid: food.id, grams,
      /* embed food snapshot for portability */
      foodSnapshot: {
        nameAr: food.nameAr, nameEn: food.nameEn, emoji: food.emoji,
        cal: food.cal, protein: food.protein, fat: food.fat,
        carbs: food.carbs, isVeg: food.isVeg,
      },
    }));
  });
  return { date: Storage.todayISO(), entries };
}

/* â”€â”€â”€ EXPORT functions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function jsonExportToday() {
  const payload = {
    type: 'mealplanner-backup', version: 1,
    exportedAt: new Date().toISOString(),
    scope: 'today',
    today: _jsonSerialiseToday(),
  };
  _jsonDownload(payload, `mealplanner-today-${Storage.todayISO()}.json`);
  showToast('âœ“ طھظ… طھطµط¯ظٹط± ط³ط¬ظ„ ط§ظ„ظٹظˆظ… ظƒظ€ JSON');
  closeJsonModal();
}

function jsonExportHistory() {
  const days = HistoryDB.getAll();
  const payload = {
    type: 'mealplanner-backup', version: 1,
    exportedAt: new Date().toISOString(),
    scope: 'history',
    history: days,
  };
  _jsonDownload(payload, `mealplanner-history-${Storage.todayISO()}.json`);
  showToast(`âœ“ طھظ… طھطµط¯ظٹط± ${days.length} ظٹظˆظ… ظ…ظ† ط§ظ„ط³ط¬ظ„`);
  closeJsonModal();
}

function jsonExportCustomMeals() {
  const meals = CustomMealDB.getAll();
  const payload = {
    type: 'mealplanner-backup', version: 1,
    exportedAt: new Date().toISOString(),
    scope: 'customMeals',
    customMeals: meals,
  };
  _jsonDownload(payload, `mealplanner-customeals-${Storage.todayISO()}.json`);
  showToast(`âœ“ طھظ… طھطµط¯ظٹط± ${meals.length} ظˆط¬ط¨ط© ظ…ط±ظƒط¨ط©`);
  closeJsonModal();
}

function jsonExportUserFoods() {
  const foods = getAllFdbFoods();
  const payload = {
    type: 'mealplanner-backup', version: 1,
    exportedAt: new Date().toISOString(),
    scope: 'userFoods',
    userFoods: foods,
  };
  _jsonDownload(payload, `mealplanner-userfoods-${Storage.todayISO()}.json`);
  showToast(`âœ“ طھظ… طھطµط¯ظٹط± ${foods.length} ط·ط¹ط§ظ… ظ…ط®طµطµ`);
  closeJsonModal();
}

function jsonExportAll() {
  const payload = {
    type: 'mealplanner-backup', version: 1,
    exportedAt: new Date().toISOString(),
    scope: 'full',
    today: _jsonSerialiseToday(),
    history: HistoryDB.getAll(),
    customMeals: CustomMealDB.getAll(),
    userFoods: _fdbUserFoods || [],
  };
  _jsonDownload(payload, `mealplanner-full-backup-${Storage.todayISO()}.json`);
  showToast('âœ“ طھظ… طھطµط¯ظٹط± ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط© ظƒط§ظ…ظ„ط©');
  closeJsonModal();
}

/* â”€â”€â”€ IMPORT functions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function jsonHandleFileImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    document.getElementById('jsonImportText').value = e.target.result;
    showToast(`ًں“پ طھظ… طھط­ظ…ظٹظ„: ${file.name}`);
  };
  reader.onerror = () => showToast('âڑ ï¸ڈ طھط¹ط°ظ‘ط± ظ‚ط±ط§ط،ط© ط§ظ„ظ…ظ„ظپ');
  reader.readAsText(file);
  /* Reset so same file can be re-selected */
  event.target.value = '';
}

function jsonImportFromText() {
  const raw = document.getElementById('jsonImportText').value.trim();
  if (!raw) { showToast('âڑ ï¸ڈ ط£ط¯ط®ظ„ JSON ط£ظˆظ„ط§ظ‹'); return; }

  let data;
  try {
    data = JSON.parse(raw);
  } catch(e) {
    showToast('âڑ ï¸ڈ JSON ط؛ظٹط± طµط§ظ„ط­ â€” طھط­ظ‚ظ‚ ظ…ظ† ط§ظ„طھظ†ط³ظٹظ‚');
    return;
  }

  /* Validate */
  if (data.type !== 'mealplanner-backup') {
    showToast('âڑ ï¸ڈ ظ‡ط°ط§ ط§ظ„ظ…ظ„ظپ ظ„ظٹط³ ظ†ط³ط®ط© ط§ط­طھظٹط§ط·ظٹط© ظ…ظ† Meal Planner');
    return;
  }

  const scope = data.scope || 'full';
  let imported = [];

  try {
    /* â”€â”€ Import today's food log â”€â”€ */
    if (data.today && (scope === 'full' || scope === 'today')) {
      const todayData = data.today;
      /* Build a lookup from user-defined foods only */
      const allFoods = {};
      (_fdbUserFoods || []).forEach(f => (allFoods[f.id] = f));

      MEALS.forEach(meal => {
        const rows = (todayData.entries || {})[meal] || [];
        FoodLog.entries[meal] = rows.map(({ eid, fid, grams, foodSnapshot }) => {
          /* Try to resolve from DB; fall back to embedded snapshot */
          let food = allFoods[fid];
          if (!food && foodSnapshot) {
            food = { id: fid, ...foodSnapshot };
          }
          if (!food) return null;
          return { id: eid || Date.now(), food, grams };
        }).filter(Boolean);
        FoodLog._syncMealMacrosQuiet(meal);
        renderFoodLog(meal);
        syncResetBtn(meal);
      });
      updateAll();
      Storage.save();
      imported.push('ط³ط¬ظ„ ط§ظ„ظٹظˆظ…');
    }

    /* â”€â”€ Import history â”€â”€ */
    if (data.history && Array.isArray(data.history) &&
        (scope === 'full' || scope === 'history')) {
      /* Merge: keep existing days not in import */
      const existingDays = HistoryDB.getAll();
      const importedDates = new Set(data.history.map(d => d.date));
      const merged = [
        ...data.history,
        ...existingDays.filter(d => !importedDates.has(d.date)),
      ].sort((a, b) => b.date.localeCompare(a.date));
      /* Persist via HistoryDB internals â€” use private key directly */
      try {
        localStorage.setItem('mealplanner_history_v1', JSON.stringify(merged));
      } catch(e) {}
      _historyUpdateFab();
      imported.push(`ط§ظ„ط³ط¬ظ„ ط§ظ„طھط§ط±ظٹط®ظٹ (${data.history.length} ظٹظˆظ…)`);
    }

    /* â”€â”€ Import custom meals â”€â”€ */
    if (data.customMeals && Array.isArray(data.customMeals) &&
        (scope === 'full' || scope === 'customMeals')) {
      data.customMeals.forEach(m => CustomMealDB.save(m));
      renderCustomMealsSection();
      imported.push(`ط§ظ„ظˆط¬ط¨ط§طھ ط§ظ„ظ…ط±ظƒط¨ط© (${data.customMeals.length})`);
    }

    /* â”€â”€ Import user foods â”€â”€ */
    if (data.userFoods && Array.isArray(data.userFoods) &&
        (scope === 'full' || scope === 'userFoods')) {
      data.userFoods.forEach(f => {
        if (!_fdbUserFoods.find(x => x.id === f.id)) {
          _fdbUserFoods.push(f);
        }
      });
      saveFoodDatabase();
      fdbRefreshBuilderSelect();
      imported.push(`ط§ظ„ط£ط·ط¹ظ…ط© ط§ظ„ظ…ط®طµطµط© (${data.userFoods.length})`);
    }

    if (imported.length) {
      showToast(`âœ“ طھظ… ط§ط³طھظٹط±ط§ط¯: ${imported.join(' آ· ')}`);
      document.getElementById('jsonImportText').value = '';
      closeJsonModal();
    } else {
      showToast('âڑ ï¸ڈ ظ„ظ… ظٹطھظ… ط§ط³طھظٹط±ط§ط¯ ط£ظٹ ط¨ظٹط§ظ†ط§طھ â€” طھط­ظ‚ظ‚ ظ…ظ† ظ†ظˆط¹ ط§ظ„ظ…ظ„ظپ');
    }
  } catch(err) {
    console.error('JSON import error:', err);
    showToast('âڑ ï¸ڈ ط­ط¯ط« ط®ط·ط£ ط£ط«ظ†ط§ط، ط§ظ„ط§ط³طھظٹط±ط§ط¯: ' + err.message);
  }
}

/* Close JSON modal on overlay click */
document.addEventListener('DOMContentLoaded', () => {
  const m = document.getElementById('jsonModal');
  if (m) m.addEventListener('click', e => { if (e.target === m) closeJsonModal(); });
});

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€ Init header bar on load â”€â”€ */
window.addEventListener('load', () => {
  setTimeout(updateHeaderCalBar, 100);
});

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   âœ¨ CREATIVE ENHANCEMENTS JS
â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€ Floating Particles â”€â”€ */
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let raf;

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const COLORS = [
    'rgba(212,166,86,', 'rgba(61,170,114,',
    'rgba(91,141,212,', 'rgba(154,106,184,'
  ];

  function spawn() {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)];
    particles.push({
      x: Math.random() * canvas.width,
      y: canvas.height + 10,
      r: Math.random() * 2 + .5,
      speed: Math.random() * .4 + .15,
      drift: (Math.random() - .5) * .3,
      alpha: Math.random() * .35 + .05,
      color: c,
      life: 1,
    });
  }

  let spawnTimer = 0;
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    spawnTimer++;
    if (spawnTimer % 28 === 0 && particles.length < 40) spawn();

    particles = particles.filter(p => {
      p.y -= p.speed;
      p.x += p.drift;
      p.alpha -= .0003;
      if (p.y < -10 || p.alpha <= 0) return false;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color + p.alpha + ')';
      ctx.fill();
      return true;
    });
    raf = requestAnimationFrame(tick);
  }
  tick();
})();

/* â”€â”€ Motivational Quotes â”€â”€ */
const QUOTES = [
  'ط¬ط³ط¯ظƒ ظٹط³ظ…ط¹ظƒطŒ ط£ط·ط¹ظ…ظ‡ ط¨ط­ظƒظ…ط©.',
  'ظƒظ„ ظˆط¬ط¨ط© ظ…طھظˆط§ط²ظ†ط© ظ‡ظٹ ط®ط·ظˆط© ظ†ط­ظˆ ط£ظ‡ط¯ط§ظپظƒ.',
  'ط§ظ„طµط­ط© ظ„ظٹط³طھ ظˆط¬ظ‡ط©طŒ ط¨ظ„ ط±ط­ظ„ط© ظٹظˆظ…ظٹط©.',
  'ظ…ط§ طھط£ظƒظ„ظ‡ ط§ظ„ظٹظˆظ… ظٹطھط­ط¯ط« ط؛ط¯ط§ظ‹.',
  'ط§ظ„ط§ظ†ط¶ط¨ط§ط· ط§ظ„ط؛ط°ط§ط¦ظٹ ظ‡ظˆ ط£ط¬ظ…ظ„ ط£ط´ظƒط§ظ„ ط§ظ„ط§ط¹طھظ†ط§ط، ط¨ط§ظ„ظ†ظپط³.',
  'ط§ظ„ط¬ط³ظ… ط§ظ„ظ‚ظˆظٹ ظٹط¨ط¯ط£ ط¨ظ‚ط±ط§ط±ط§طھ طµط؛ظٹط±ط© ظ…طھط±ط§ظƒظ…ط©.',
  'ط§ط³طھط«ظ…ط§ط±ظƒ ظپظٹ طھط؛ط°ظٹطھظƒ ظ‡ظˆ ط£ظپط¶ظ„ ط§ط³طھط«ظ…ط§ط±.',
  'ظƒظ„ ظˆط¬ط¨ط© ظپط±طµط© ظ„ط¥ط¹ط§ط¯ط© ط§ظ„ط¨ط¯ط، ط¨ط´ظƒظ„ طµط­ظٹط­.',
  'ظ„ط§ طھظˆط¬ط¯ ظˆط¬ط¨ط© ظ…ط«ط§ظ„ظٹط©طŒ ظپظ‚ط· ط®ظٹط§ط±ط§طھ ط£ظپط¶ظ„.',
  'طھطھط¨ظ‘ط¹ ط·ط¹ط§ظ…ظƒ = ظپظ‡ظ… ظ†ظپط³ظƒ ط£ط¹ظ…ظ‚.',
];
let quoteIdx = 0;
function rotateQuote() {
  quoteIdx = (quoteIdx + 1) % QUOTES.length;
  const el = document.getElementById('quoteText');
  if (!el) return;
  el.style.opacity = '0';
  el.style.transform = 'translateY(-4px)';
  setTimeout(() => {
    el.textContent = QUOTES[quoteIdx];
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    el.style.transition = 'opacity .3s, transform .3s';
  }, 200);
}
// Random start
quoteIdx = Math.floor(Math.random() * QUOTES.length);
document.addEventListener('DOMContentLoaded', () => {
  const el = document.getElementById('quoteText');
  if (el) el.textContent = QUOTES[quoteIdx];
});

/* â”€â”€ Streak Banner â”€â”€ */
function updateStreakBanner() {
  const days = HistoryDB ? HistoryDB.getAll() : [];
  let streak = 0;
  if (days.length > 0) {
    const today = Storage.todayISO();
    // Check if today's data exists
    const hasToday = days.some(d => d.date === today) || true; // always count today
    streak = 1;
    const sorted = days.map(d => d.date).sort().reverse();
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = new Date(sorted[i]);
      const b = new Date(sorted[i + 1]);
      const diff = (a - b) / 86400000;
      if (diff === 1) streak++;
      else break;
    }
  }

  const countEl = document.getElementById('streakCount');
  const titleEl = document.getElementById('streakTitle');
  const subEl   = document.getElementById('streakSub');
  const fireEl  = document.getElementById('streakFire');

  if (!countEl) return;
  countEl.textContent = streak;

  if (streak === 0) {
    titleEl.textContent = 'ط§ط¨ط¯ط£ ط±ط­ظ„طھظƒ ط§ظ„ظٹظˆظ…!';
    subEl.textContent   = 'ط³ط¬ظ‘ظ„ ظˆط¬ط¨ط§طھظƒ ظٹظˆظ…ظٹط§ظ‹ ظ„ظ„ط­ظپط§ط¸ ط¹ظ„ظ‰ ط³ظ„ط³ظ„ط© ط¥ظ†ط¬ط§ط²ط§طھظƒ';
    fireEl.textContent  = 'ًںŒ±';
  } else if (streak < 3) {
    titleEl.textContent = 'ط¨ط¯ط§ظٹط© ط±ط§ط¦ط¹ط©!';
    subEl.textContent   = `${streak} ظٹظˆظ… ظ…طھطھط§ظ„ظٹ â€” ط§ط³طھظ…ط± ظˆط§ط¨ظ†ظگ ط§ظ„ط¹ط§ط¯ط©`;
    fireEl.textContent  = 'ًں”¥';
  } else if (streak < 7) {
    titleEl.textContent = 'ط£ظ†طھ ظپظٹ ط§ظ„ظ‚ظ…ط©!';
    subEl.textContent   = `${streak} ط£ظٹط§ظ… ظ…طھطھط§ظ„ظٹط© â€” ظ„ط§ طھطھظˆظ‚ظپ`;
    fireEl.textContent  = 'ًں”¥';
  } else {
    titleEl.textContent = 'ط£ط³ط¨ظˆط¹ ظƒط§ظ…ظ„! ط£ط³ط·ظˆط±ط©!';
    subEl.textContent   = `${streak} ظٹظˆظ… â€” ط£ظ†طھ ط¨ط·ظ„ ط§ظ„طھط؛ط°ظٹط© ط§ظ„طµط­ظٹط©`;
    fireEl.textContent  = 'âڑ،';
  }
}
document.addEventListener('DOMContentLoaded', () => setTimeout(updateStreakBanner, 500));

/* â”€â”€ Macro Donut Chart â”€â”€ */
function updateMacroDonut() {
  const p = parseFloat(document.getElementById('sumProtein')?.textContent) || 0;
  const f = parseFloat(document.getElementById('sumFat')?.textContent)    || 0;
  const c = parseFloat(document.getElementById('sumCarbs')?.textContent)  || 0;

  const pCal = p * 4, fCal = f * 9, cCal = c * 4;
  const total = pCal + fCal + cCal;
  const circ  = 2 * Math.PI * 28; // 175.9

  const donutP = document.getElementById('donutProtein');
  const donutF = document.getElementById('donutFat');
  const donutC = document.getElementById('donutCarbs');

  if (total === 0) {
    [donutP, donutF, donutC].forEach(el => el && (el.style.strokeDasharray = `0 ${circ}`));
    document.getElementById('donutValP').textContent = '0g';
    document.getElementById('donutValF').textContent = '0g';
    document.getElementById('donutValC').textContent = '0g';
    document.getElementById('donutPctP').textContent = '0%';
    document.getElementById('donutPctF').textContent = '0%';
    document.getElementById('donutPctC').textContent = '0%';
    return;
  }

  const pArc = (pCal / total) * circ;
  const fArc = (fCal / total) * circ;
  const cArc = (cCal / total) * circ;

  // Offset each slice
  const pOffset = 0;
  const fOffset = pArc;
  const cOffset = pArc + fArc;

  function setSlice(el, arc, offset) {
    if (!el) return;
    el.style.strokeDasharray = `${arc} ${circ - arc}`;
    el.style.strokeDashoffset = -offset;
    el.setAttribute('transform', `rotate(-90 35 35)`);
  }

  // Use stroke-dashoffset trick for pie slices
  if (donutP) { donutP.style.strokeDasharray = `${pArc} ${circ}`; donutP.style.strokeDashoffset = 0; }
  if (donutF) { donutF.style.strokeDasharray = `${fArc} ${circ}`; donutF.style.strokeDashoffset = -pArc; }
  if (donutC) { donutC.style.strokeDasharray = `${cArc} ${circ}`; donutC.style.strokeDashoffset = -(pArc + fArc); }

  document.getElementById('donutValP').textContent = p.toFixed(0) + 'g';
  document.getElementById('donutValF').textContent = f.toFixed(0) + 'g';
  document.getElementById('donutValC').textContent = c.toFixed(0) + 'g';
  document.getElementById('donutPctP').textContent = ((pCal/total)*100).toFixed(0) + '%';
  document.getElementById('donutPctF').textContent = ((fCal/total)*100).toFixed(0) + '%';
  document.getElementById('donutPctC').textContent = ((cCal/total)*100).toFixed(0) + '%';
}

/* â”€â”€ Pacing Bar â”€â”€ */
function updatePacingBar() {
  const now   = new Date();
  const hours = now.getHours() + now.getMinutes() / 60;
  const dayPct = Math.min(hours / 24, 1);

  const target   = parseInt(document.querySelector('[data-stat="target"]')?.textContent) || 1460;
  const consumed = parseInt(document.querySelector('[data-stat="consumed"]')?.textContent) || 0;
  const expected = Math.round(target * dayPct);
  const diff     = consumed - expected;

  const fill    = document.getElementById('pacingBarFill');
  const marker  = document.getElementById('pacingMarker');
  const hint    = document.getElementById('pacingHint');

  const consumedPct = Math.min((consumed / target) * 100, 100);
  if (fill)   { fill.style.width = consumedPct + '%'; }
  if (marker) { marker.style.right = (100 - dayPct * 100) + '%'; }

  if (hint) {
    if (consumed === 0) {
      hint.textContent = 'ظ„ظ… طھظڈط³ط¬ظژظ‘ظ„ ظˆط¬ط¨ط§طھ ط¨ط¹ط¯';
      hint.style.color = 'var(--text-muted)';
    } else if (Math.abs(diff) < 50) {
      hint.textContent = 'âœ“ ظˆطھظٹط±ط© ظ…ظ…طھط§ط²ط©';
      hint.style.color = 'var(--carbs)';
    } else if (diff > 0) {
      hint.textContent = `+${diff} ط³ط¹ط±ط© ظپظˆظ‚ ط§ظ„ظ…طھظˆظ‚ط¹`;
      hint.style.color = 'var(--gold)';
    } else {
      hint.textContent = `${Math.abs(diff)} ط³ط¹ط±ط© ط¯ظˆظ† ط§ظ„ظ…طھظˆظ‚ط¹`;
      hint.style.color = 'var(--text-secondary)';
    }
  }
}

/* â”€â”€ Celebration / Confetti â”€â”€ */
let _celebratedAt = 0;
let _confettiParticles = [];
let _confettiRaf;

function launchConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  _confettiParticles = [];
  const COLORS = ['#D4A656','#3DAA72','#5B8DD4','#9A6AB8','#E8903A','#E8C276'];
  for (let i = 0; i < 120; i++) {
    _confettiParticles.push({
      x: Math.random() * canvas.width,
      y: -10, r: Math.random() * 6 + 3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      speed: Math.random() * 4 + 2,
      drift: (Math.random() - .5) * 2,
      spin: Math.random() * .3 - .15,
      angle: 0,
      opacity: 1,
    });
  }

  cancelAnimationFrame(_confettiRaf);
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    _confettiParticles = _confettiParticles.filter(p => {
      p.y += p.speed; p.x += p.drift; p.angle += p.spin;
      p.opacity -= .005;
      if (p.y > canvas.height + 20 || p.opacity <= 0) return false;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .4);
      ctx.restore();
      return true;
    });
    if (_confettiParticles.length > 0) _confettiRaf = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

function checkGoalCelebration(consumed, target) {
  if (!target || consumed < target) return;
  const now = Date.now();
  if (now - _celebratedAt < 60000) return; // debounce 1 min
  _celebratedAt = now;

  const overlay = document.getElementById('celebrationOverlay');
  const emoji   = document.getElementById('celebEmoji');
  const title   = document.getElementById('celebTitle');
  const body    = document.getElementById('celebBody');

  if (consumed > target * 1.1) {
    emoji.textContent = 'âڑ ï¸ڈ';
    title.textContent = 'طھط¬ط§ظˆط²طھ ط§ظ„ظ‡ط¯ظپ!';
    body.textContent  = `طھظ†ط§ظˆظ„طھ ${consumed} ط³ط¹ط±ط© ظ…ظ† ${target}. طھط°ظƒظ‘ط± ط§ظ„طھظˆط§ط²ظ† ط؛ط¯ط§ظ‹.`;
  } else {
    emoji.textContent = 'ًںژ¯';
    title.textContent = 'ظ‡ط¯ظپ ط§ظ„ظٹظˆظ… ط§ظƒطھظ…ظ„!';
    body.textContent  = `ط£ط­ط³ظ†طھ! ${consumed} ط³ط¹ط±ط© â€” ظˆطµظ„طھ ظ„ظ‡ط¯ظپظƒ ط§ظ„ظٹظˆظ… ًں’ھ`;
    launchConfetti();
  }

  overlay.classList.add('show');
  setTimeout(() => overlay.classList.remove('show'), 3500);
}

/* â”€â”€ Target Editor â”€â”€ */
const TARGET_KEY = 'mealplanner_custom_target';
function openTargetEditor() {
  const current = parseInt(localStorage.getItem(TARGET_KEY)) ||
    parseInt(document.querySelector('[data-stat="target"]')?.textContent) || 1460;
  const slider = document.getElementById('targetSlider');
  const valEl  = document.getElementById('targetSliderVal');
  if (slider) { slider.value = current; updateSliderBackground(slider); }
  if (valEl)  valEl.textContent = current;
  document.querySelectorAll('.target-preset-btn').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.textContent) === current);
  });
  document.getElementById('targetEditor').classList.add('open');
}
function closeTargetEditor() {
  document.getElementById('targetEditor').classList.remove('open');
}
function onTargetSliderInput(slider) {
  const v = parseInt(slider.value);
  document.getElementById('targetSliderVal').textContent = v;
  updateSliderBackground(slider);
  document.querySelectorAll('.target-preset-btn').forEach(btn =>
    btn.classList.toggle('active', parseInt(btn.textContent) === v));
}
function updateSliderBackground(slider) {
  const min = parseFloat(slider.min), max = parseFloat(slider.max);
  const val = parseFloat(slider.value);
  const pct = ((val - min) / (max - min) * 100).toFixed(1) + '%';
  slider.style.setProperty('--pct', pct);
  slider.style.background = `linear-gradient(90deg, var(--gold-dim) ${pct}, var(--surface-3) ${pct})`;
}
function setTargetPreset(val) {
  const slider = document.getElementById('targetSlider');
  const valEl  = document.getElementById('targetSliderVal');
  if (slider) { slider.value = val; updateSliderBackground(slider); }
  if (valEl)  valEl.textContent = val;
  document.querySelectorAll('.target-preset-btn').forEach(btn =>
    btn.classList.toggle('active', parseInt(btn.textContent) === val));
}
function saveTargetFromEditor() {
  const val = parseInt(document.getElementById('targetSlider')?.value) || 1460;
  localStorage.setItem(TARGET_KEY, val);
  // Update all target displays
  document.querySelectorAll('[data-stat="target"]').forEach(el => el.textContent = val);
  if (typeof updateAll === 'function') updateAll();
  closeTargetEditor();
  showToast(`âœ“ طھظ… ط­ظپط¸ ط§ظ„ظ‡ط¯ظپ: ${val} ط³ط¹ط±ط©`);
}
// Close on overlay click
document.addEventListener('DOMContentLoaded', () => {
  const te = document.getElementById('targetEditor');
  if (te) te.addEventListener('click', e => { if (e.target === te) closeTargetEditor(); });

  // Load saved target
  const saved = localStorage.getItem(TARGET_KEY);
  if (saved) {
    document.querySelectorAll('[data-stat="target"]').forEach(el => el.textContent = saved);
  }
});

/* â”€â”€ Ripple Effect â”€â”€ */
function addRipple(e) {
  const btn = e.currentTarget;
  btn.classList.add('ripple-host');
  const r = document.createElement('span');
  r.className = 'ripple';
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px`;
  btn.appendChild(r);
  setTimeout(() => r.remove(), 600);
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.modal-add-btn, .new-day-btn, .fdb-btn, .water-ctrl-btn, .qty-btn').forEach(btn => {
    btn.addEventListener('click', addRipple);
  });
});

/* â”€â”€ Animated number counting â”€â”€ */
function animateNumber(el, from, to, duration = 400) {
  if (!el || from === to) return;
  const start = performance.now();
  const range = to - from;
  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + range * ease);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* â”€â”€ Hook into updateAll to sync new features â”€â”€ */
// Override updateAll globally after load (when the original function is defined)
window.addEventListener('load', () => {
  if (typeof updateAll === 'function') {
    const _origUpdateAll = updateAll;
    window.updateAll = function() {
      _origUpdateAll();
      setTimeout(() => {
        updateMacroDonut();
        updatePacingBar();

        const consumed = parseInt(document.querySelector('[data-stat="consumed"]')?.textContent) || 0;
        const target   = parseInt(localStorage.getItem(TARGET_KEY)) ||
          parseInt(document.querySelector('[data-stat="target"]')?.textContent) || 1460;
        checkGoalCelebration(consumed, target);

        // Ring color state
        const ringFill  = document.getElementById('ringFill');
        const dashboard = document.getElementById('nutritionDashboard');
        const pct = target > 0 ? consumed / target : 0;
        if (ringFill) {
          ringFill.classList.toggle('goal-reached', pct >= 1 && pct <= 1.1);
          ringFill.classList.toggle('goal-over',    pct > 1.1);
        }
        if (dashboard) {
          dashboard.classList.toggle('goal-reached', pct >= 0.98 && pct <= 1.05);
        }
      }, 60);
    };
  }

  // Initial calls
  setTimeout(() => {
    updateMacroDonut();
    updatePacingBar();
    updateStreakBanner();
  }, 300);

  // Update pacing every minute
  setInterval(updatePacingBar, 60000);
});

/* â”€â”€ Keyboard shortcuts â”€â”€ */
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  const hint = document.getElementById('kbdHint');
  if (e.key === 't' || e.key === 'T') {
    openTargetEditor();
    if (hint) { hint.textContent = 'T â€” طھط¹ط¯ظٹظ„ ط§ظ„ظ‡ط¯ظپ'; showKbdHint(); }
  }
  if (e.key === 'q' || e.key === 'Q') {
    rotateQuote();
    if (hint) { hint.textContent = 'Q â€” ط§ظ‚طھط¨ط§ط³ ط¬ط¯ظٹط¯'; showKbdHint(); }
  }
  if (e.key === 'Escape') {
    closeTargetEditor();
    document.getElementById('celebrationOverlay')?.classList.remove('show');
  }
});
let kbdHintTimer;
function showKbdHint() {
  const el = document.getElementById('kbdHint');
  if (!el) return;
  el.classList.add('show');
  clearTimeout(kbdHintTimer);
  kbdHintTimer = setTimeout(() => el.classList.remove('show'), 2000);
}

/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   âœ¨ PREMIUM DECORATIVE & INTERACTIVE ENHANCEMENTS
â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

/* â”€â”€ 1. Ambient Orb Background â”€â”€ */
(function injectAmbientOrbs() {
  const style = document.createElement('style');
  style.textContent = `
    /* Ambient floating orbs */
    .ambient-orb {
      position: fixed;
      border-radius: 50%;
      pointer-events: none;
      z-index: 0;
      filter: blur(80px);
      opacity: 0;
      animation: orbFloat linear infinite;
      will-change: transform, opacity;
    }
    @keyframes orbFloat {
      0%   { transform: translateY(0px) scale(1);   opacity: 0; }
      10%  { opacity: 1; }
      50%  { transform: translateY(-40px) scale(1.08); }
      90%  { opacity: 1; }
      100% { transform: translateY(0px) scale(1);   opacity: 0; }
    }

    /* â”€â”€ 2. Cursor Glow Trail â”€â”€ */
    #cursor-glow {
      position: fixed;
      width: 280px; height: 280px;
      border-radius: 50%;
      pointer-events: none;
      z-index: 0;
      background: radial-gradient(circle, rgba(212,166,86,.055) 0%, transparent 70%);
      transform: translate(-50%, -50%);
      transition: left .08s linear, top .08s linear;
      will-change: left, top;
    }

    /* â”€â”€ 3. Meal Section Enter Animation â”€â”€ */
    .meal-section {
      opacity: 0;
      transform: translateY(18px);
      transition: opacity .55s cubic-bezier(.22,1,.36,1), transform .55s cubic-bezier(.22,1,.36,1), border-color .2s, box-shadow .2s;
    }
    .meal-section.in-view {
      opacity: 1;
      transform: translateY(0);
    }

    /* â”€â”€ 4. Food Item Stagger Animation â”€â”€ */
    @keyframes itemSlideIn {
      from { opacity: 0; transform: translateX(12px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    .food-log-item {
      animation: itemSlideIn .28s cubic-bezier(.22,1,.36,1) both;
    }

    /* â”€â”€ 5. Glowing Meal Border on Hover â”€â”€ */
    .meal-section[data-meal="breakfast"]:hover { box-shadow: var(--shadow-lg), 0 0 0 1px rgba(232,144,58,.15), 0 0 28px rgba(232,144,58,.06); }
    .meal-section[data-meal="lunch"]:hover     { box-shadow: var(--shadow-lg), 0 0 0 1px rgba(61,170,114,.15),  0 0 28px rgba(61,170,114,.06); }
    .meal-section[data-meal="dinner"]:hover    { box-shadow: var(--shadow-lg), 0 0 0 1px rgba(91,141,212,.15),  0 0 28px rgba(91,141,212,.06); }
    .meal-section[data-meal="snacks"]:hover    { box-shadow: var(--shadow-lg), 0 0 0 1px rgba(154,106,184,.15), 0 0 28px rgba(154,106,184,.06); }

    /* â”€â”€ 6. Macro Value Box Pulse on Update â”€â”€ */
    @keyframes valuePop {
      0%   { transform: scale(1); }
      40%  { transform: scale(1.12); }
      70%  { transform: scale(.96); }
      100% { transform: scale(1); }
    }
    .meal-item__value-box.updated {
      animation: valuePop .38s cubic-bezier(.22,1,.36,1);
    }

    /* â”€â”€ 7. Brand Icon Shimmer â”€â”€ */
    .brand-icon {
      position: relative;
      overflow: hidden;
    }
    .brand-icon::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,.28) 50%, transparent 70%);
      transform: translateX(-100%);
      animation: shimmer 3.5s ease-in-out infinite;
    }
    @keyframes shimmer {
      0%,70%   { transform: translateX(-100%); }
      85%  { transform: translateX(100%); }
      100% { transform: translateX(100%); }
    }

    /* â”€â”€ 8. Gold Header line pulse â”€â”€ */
    .header::before {
      animation: linePulse 4s ease-in-out infinite;
    }
    @keyframes linePulse {
      0%,100% { opacity: .35; }
      50%     { opacity: .75; }
    }

    /* â”€â”€ 9. Stat Cell Hover Lift â”€â”€ */
    .stat-cell {
      cursor: default;
      transition: background .2s, transform .2s;
    }
    .stat-cell:hover {
      background: rgba(255,255,255,.025);
      transform: translateY(-1px);
    }
    .stat-cell:hover .stat-cell__value {
      text-shadow: 0 0 20px currentColor;
    }
    .stat-cell__value { transition: text-shadow .25s; }

    /* â”€â”€ 10. Add Button Sparkle on Click â”€â”€ */
    @keyframes sparkle {
      0%   { box-shadow: 0 0 0 0 rgba(212,166,86,.5); }
      70%  { box-shadow: 0 0 0 10px rgba(212,166,86,0); }
      100% { box-shadow: 0 0 0 0 rgba(212,166,86,0); }
    }
    .meal-section__add-btn.spark {
      animation: sparkle .5s ease-out;
    }

    /* â”€â”€ 11. Floating Scroll-to-Top Gem â”€â”€ */
    #scrollTopBtn {
      position: fixed;
      bottom: 28px;
      left: 28px;
      width: 42px; height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--gold-dim), var(--gold));
      border: none;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 20px rgba(212,166,86,.35), inset 0 1px 0 rgba(255,255,255,.2);
      opacity: 0;
      transform: translateY(12px) scale(.9);
      transition: opacity .3s, transform .3s;
      z-index: 99;
    }
    #scrollTopBtn.visible {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    #scrollTopBtn:hover {
      box-shadow: 0 6px 28px rgba(212,166,86,.5), inset 0 1px 0 rgba(255,255,255,.25);
      transform: translateY(-2px) scale(1.05);
    }
    #scrollTopBtn:active { transform: scale(.95); }
    #scrollTopBtn svg {
      width: 16px; height: 16px;
      stroke: #fff; stroke-width: 2.5;
      stroke-linecap: round; stroke-linejoin: round;
      fill: none;
    }

    /* â”€â”€ 12. Section Divider Ornament â”€â”€ */
    .section-ornament {
      display: flex; align-items: center; gap: 12px;
      padding: 2px 0;
      opacity: .35;
    }
    .section-ornament__line {
      flex: 1; height: 1px;
      background: linear-gradient(90deg, transparent, var(--gold), transparent);
    }
    .section-ornament__diamond {
      width: 5px; height: 5px;
      background: var(--gold);
      transform: rotate(45deg);
      flex-shrink: 0;
    }

    /* â”€â”€ 13. Toast Enhancement â”€â”€ */
    .toast {
      backdrop-filter: blur(12px) !important;
    }

    /* â”€â”€ 14. Meal header emoji breathing animation â”€â”€ */
    .meal-section__emoji {
      transition: transform .3s cubic-bezier(.34,1.56,.64,1);
    }
    .meal-section:hover .meal-section__emoji {
      transform: scale(1.15) rotate(-4deg);
    }

    /* â”€â”€ 15. Water bottle ripple â”€â”€ */
    .water-bottle {
      transition: transform .2s cubic-bezier(.34,1.56,.64,1);
    }
    .water-bottle:hover {
      transform: scale(1.08) rotate(2deg);
    }

    /* â”€â”€ 16. Progress track reveal on meal hover â”€â”€ */
    .meal-section:hover .meal-item__progress-track {
      opacity: 1;
      transition: opacity .4s ease;
    }

    /* â”€â”€ 17. Daily greeting banner â”€â”€ */
    #dailyGreeting {
      background: linear-gradient(135deg, rgba(212,166,86,.07), rgba(212,166,86,.03));
      border: 1px solid rgba(212,166,86,.12);
      border-radius: 14px;
      padding: 12px 18px;
      display: flex; align-items: center; gap: 12px;
      font-size: .82rem;
      color: var(--text-secondary);
      margin-bottom: 2px;
      opacity: 0;
      transform: translateY(-8px);
      transition: opacity .6s .2s ease, transform .6s .2s cubic-bezier(.22,1,.36,1);
    }
    #dailyGreeting.show { opacity: 1; transform: translateY(0); }
    #dailyGreeting__emoji { font-size: 1.4rem; }
    #dailyGreeting__text strong { color: var(--gold); font-weight: 600; }

    /* â”€â”€ 18. Ingredient row slide in builder â”€â”€ */
    @keyframes builderRowIn {
      from { opacity: 0; transform: translateX(16px) scale(.97); }
      to   { opacity: 1; transform: translateX(0) scale(1); }
    }
    .builder-ingredient-row {
      animation: builderRowIn .25s cubic-bezier(.22,1,.36,1) both;
    }

    /* â”€â”€ 19. Modal open spring â”€â”€ */
    .modal-overlay.open .modal {
      animation: modalSpring .35s cubic-bezier(.34,1.4,.64,1) both;
    }
    @keyframes modalSpring {
      from { opacity: 0; transform: scale(.93) translateY(10px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* â”€â”€ 20. Calorie number glow on goal approach â”€â”€ */
    [data-stat="consumed"] .stat-cell__value {
      transition: text-shadow .6s ease, color .6s ease;
    }

    /* â”€â”€ 21. Page load stagger for main cards â”€â”€ */
    @keyframes cardReveal {
      from { opacity: 0; transform: translateY(22px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    /* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
       âœ¦ CREATIVE ENHANCEMENTS LAYER âœ¦
    â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

    /* â”€â”€ Grid texture background â”€â”€ */
    body::before {
      content: '';
      position: fixed; inset: 0; z-index: 0; pointer-events: none;
      background-image:
        linear-gradient(rgba(255,255,255,.018) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,.018) 1px, transparent 1px);
      background-size: 40px 40px;
      mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%);
    }

    /* â”€â”€ Diagonal shine on meal sections â”€â”€ */
    .meal-section {
      position: relative;
      overflow: hidden;
    }
    .meal-section::before {
      content: '';
      position: absolute;
      top: -60%; right: -30%;
      width: 200px; height: 200px;
      border-radius: 50%;
      pointer-events: none;
      opacity: 0;
      transition: opacity .5s ease;
      filter: blur(40px);
      z-index: 0;
    }
    .meal-section[data-meal="breakfast"]::before { background: radial-gradient(circle, rgba(232,144,58,.12), transparent 70%); }
    .meal-section[data-meal="lunch"]::before     { background: radial-gradient(circle, rgba(61,170,114,.12), transparent 70%); }
    .meal-section[data-meal="dinner"]::before    { background: radial-gradient(circle, rgba(91,141,212,.12), transparent 70%); }
    .meal-section[data-meal="snacks"]::before    { background: radial-gradient(circle, rgba(154,106,184,.12), transparent 70%); }
    .meal-section:hover::before { opacity: 1; }

    /* â”€â”€ Food log item â€” staggered micro-entrance â”€â”€ */
    .food-log-item {
      animation: foodItemIn .3s cubic-bezier(.22,1,.36,1) both;
    }
    @keyframes foodItemIn {
      from { opacity: 0; transform: translateX(-12px); }
      to   { opacity: 1; transform: translateX(0); }
    }

    /* â”€â”€ Food card shimmer on hover â”€â”€ */
    .food-card {
      overflow: hidden;
    }
    .food-card::after {
      content: '';
      position: absolute; inset: 0;
      background: linear-gradient(120deg, transparent 30%, rgba(255,255,255,.07) 50%, transparent 70%);
      transform: translateX(-100%);
      transition: transform .4s ease;
      pointer-events: none;
    }
    .food-card:hover::after { transform: translateX(100%); }

    /* â”€â”€ Calorie badge glow pulse â”€â”€ */
    .meal-section__cal-badge {
      transition: border-color .3s, color .3s, box-shadow .3s;
    }
    .meal-section:hover .meal-section__cal-badge {
      border-color: rgba(212,166,86,.25);
      color: var(--gold);
      box-shadow: 0 0 10px rgba(212,166,86,.1);
    }

    /* â”€â”€ Ripple effect on interactive buttons â”€â”€ */
    .ripple-btn { position: relative; overflow: hidden; }
    .ripple-wave {
      position: absolute;
      border-radius: 50%;
      background: rgba(255,255,255,.18);
      transform: scale(0);
      animation: rippleAnim .55s ease-out forwards;
      pointer-events: none;
    }
    @keyframes rippleAnim {
      to { transform: scale(4); opacity: 0; }
    }

    /* â”€â”€ Qty input â€” gold glow ring on focus â”€â”€ */
    .qty-input:focus {
      border-color: var(--gold);
      box-shadow: 0 0 0 3px rgba(212,166,86,.12), 0 0 16px rgba(212,166,86,.1);
    }

    /* â”€â”€ Qty preset buttons â€” slide-in on selection â”€â”€ */
    .qty-preset-btn.active {
      transform: translateY(-1px);
      box-shadow: 0 3px 10px rgba(212,166,86,.2);
    }
    .qty-preset-btn { transition: border-color .15s, color .15s, background .15s, transform .15s, box-shadow .15s; }

    /* â”€â”€ Macro dot heartbeat when value is set â”€â”€ */
    @keyframes dotBeat {
      0%,100% { transform: scale(1); opacity: 1; }
      50%     { transform: scale(1.6); opacity: .7; }
    }
    .meal-item__dot.beat { animation: dotBeat .4s ease; }

    /* â”€â”€ Dashboard ring â€” animated entry â”€â”€ */
    @keyframes ringIn {
      from { stroke-dashoffset: 138.2; opacity: 0; }
    }
    #ringFill { animation: ringIn .8s .3s cubic-bezier(.4,0,.2,1) both; }

    /* â”€â”€ Dashboard bar rows â€” stagger in â”€â”€ */
    .dash-row {
      animation: dashRowIn .4s cubic-bezier(.22,1,.36,1) both;
    }
    .dash-row:nth-child(1) { animation-delay: .05s; }
    .dash-row:nth-child(2) { animation-delay: .10s; }
    .dash-row:nth-child(3) { animation-delay: .15s; }
    .dash-row:nth-child(4) { animation-delay: .20s; }
    .dash-row:nth-child(5) { animation-delay: .25s; }
    @keyframes dashRowIn {
      from { opacity: 0; transform: translateX(12px); }
      to   { opacity: 1; transform: translateX(0); }
    }

    /* â”€â”€ Dashboard bar fill animated progress â”€â”€ */
    .dash-row__fill-track > div {
      transition: width .7s cubic-bezier(.4,0,.2,1) !important;
    }

    /* â”€â”€ Modal header â€” gradient accent line â”€â”€ */
    .modal__header::after {
      content: '';
      position: absolute;
      bottom: 0; left: 22px; right: 22px;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(212,166,86,.3), transparent);
    }
    .modal__header { position: relative; }

    /* â”€â”€ Modal overlay â€” radial spotlight â”€â”€ */
    .modal-overlay::before {
      content: '';
      position: absolute; inset: 0;
      background: radial-gradient(ellipse 50% 60% at 50% 50%, rgba(212,166,86,.04) 0%, transparent 70%);
      pointer-events: none;
    }

    /* â”€â”€ Search field â€” animated border gradient â”€â”€ */
    .food-search-wrap::after {
      content: '';
      position: absolute; bottom: 0; left: 0; right: 0;
      height: 2px;
      background: linear-gradient(90deg, var(--breakfast), var(--gold), var(--lunch), var(--dinner));
      border-radius: 0 0 var(--r-sm) var(--r-sm);
      opacity: 0;
      transition: opacity .25s;
    }
    .food-search:focus ~ svg { stroke: var(--gold-dim); }
    .food-search-wrap:focus-within::after { opacity: 1; }

    /* â”€â”€ Category chips â€” rainbow active states â”€â”€ */
    .cat-chip[data-cat="protein"].active  { background: rgba(232,144,58,.12); border-color: rgba(232,144,58,.35); color: var(--protein); }
    .cat-chip[data-cat="fat"].active      { background: rgba(212,166,86,.12); border-color: rgba(212,166,86,.35); color: var(--fat); }
    .cat-chip[data-cat="carbs"].active    { background: rgba(61,170,114,.12); border-color: rgba(61,170,114,.35); color: var(--carbs); }
    .cat-chip[data-cat="veg"].active      { background: rgba(93,184,84,.12);  border-color: rgba(93,184,84,.35);  color: var(--veg); }
    .cat-chip[data-cat="dairy"].active    { background: rgba(91,141,212,.12); border-color: rgba(91,141,212,.35); color: var(--dinner); }

    /* â”€â”€ Add-food confirm button â€” shine sweep â”€â”€ */
    .modal-add-btn {
      position: relative; overflow: hidden;
    }
    .modal-add-btn::after {
      content: '';
      position: absolute; top: 0; left: -100%; bottom: 0;
      width: 60%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,.22), transparent);
      transform: skewX(-15deg);
      transition: none;
    }
    .modal-add-btn:not(:disabled):hover::after {
      animation: btnShine .5s ease forwards;
    }
    @keyframes btnShine {
      to { left: 150%; }
    }

    /* â”€â”€ Meal section items â€” hover highlight â”€â”€ */
    .meal-item {
      transition: background .18s;
      border-radius: var(--r-xs);
      padding-right: 6px;
      padding-left: 6px;
      margin: 0 -6px;
    }
    .meal-item:hover { background: rgba(255,255,255,.025); }

    /* â”€â”€ Macro value â€” color coded on hover â”€â”€ */
    .meal-item[data-macro="protein"]:hover .meal-item__value { color: var(--protein); }
    .meal-item[data-macro="fat"]:hover     .meal-item__value { color: var(--fat); }
    .meal-item[data-macro="carbs"]:hover   .meal-item__value { color: var(--carbs); }
    .meal-item[data-macro="veg"]:hover     .meal-item__value { color: var(--veg); }
    .meal-item__value { transition: color .2s; }

    /* â”€â”€ Food log item remove â€” slide out â”€â”€ */
    .food-log-item.removing {
      animation: itemRemove .28s cubic-bezier(.4,0,1,1) forwards;
    }
    @keyframes itemRemove {
      to { opacity: 0; transform: translateX(20px); max-height: 0; padding: 0; overflow: hidden; }
    }

    /* â”€â”€ Toast notification â€” gold variant â”€â”€ */
    .toast {
      border-left: 3px solid var(--gold) !important;
    }

    /* â”€â”€ Water tracker â€” wave animation â”€â”€ */
    @keyframes waterWave {
      0%,100% { transform: translateX(-10px) scaleY(1); }
      50%     { transform: translateX(10px) scaleY(1.05); }
    }
    .water-fill-visual {
      animation: waterWave 3s ease-in-out infinite;
    }

    /* â”€â”€ Section ornament â€” animated reveal â”€â”€ */
    .section-ornament {
      transition: opacity .4s;
    }
    .section-ornament:hover { opacity: .65; }
    .section-ornament__diamond {
      animation: diamondSpin 8s linear infinite;
    }
    @keyframes diamondSpin {
      to { transform: rotate(405deg); }
    }

    /* â”€â”€ Header brand â€” hover tilt â”€â”€ */
    .brand-icon {
      transition: transform .25s cubic-bezier(.34,1.56,.64,1), box-shadow .25s;
    }
    .brand-icon:hover {
      transform: rotate(-6deg) scale(1.08);
      box-shadow: 0 4px 20px rgba(212,166,86,.5), inset 0 1px 0 rgba(255,255,255,.2);
    }

    /* â”€â”€ New day button â€” particle trail on hover â”€â”€ */
    .new-day-btn {
      position: relative; overflow: hidden;
    }

    /* â”€â”€ Sticky header â€” enhanced shadow on scroll â”€â”€ */
    .header.scrolled {
      box-shadow: 0 4px 30px rgba(0,0,0,.5), 0 1px 0 rgba(212,166,86,.1);
    }
    .header { transition: box-shadow .3s; }

    /* â”€â”€ Calorie ring â€” color-coded glow â”€â”€ */
    .ring-svg circle:last-child {
      filter: drop-shadow(0 0 6px rgba(212,166,86,.4));
      transition: filter .6s, stroke .6s;
    }

    /* â”€â”€ Food card selected â€” bounce in â”€â”€ */
    .food-card.selected {
      animation: cardSelect .3s cubic-bezier(.34,1.56,.64,1);
    }
    @keyframes cardSelect {
      0%   { transform: scale(1); }
      50%  { transform: scale(1.04); }
      100% { transform: scale(1) translateY(-1px); }
    }

    /* â”€â”€ Greeting banner â€” shimmer text â”€â”€ */
    #dailyGreeting__text strong {
      background: linear-gradient(90deg, var(--gold), var(--gold-bright), var(--gold));
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: textShimmer 3s linear infinite;
    }
    @keyframes textShimmer {
      to { background-position: 200% center; }
    }

    /* â”€â”€ Scroll-to-top button â€” orbit dot â”€â”€ */
    #scrollTopBtn::before {
      content: '';
      position: absolute;
      width: 6px; height: 6px;
      border-radius: 50%;
      background: rgba(255,255,255,.7);
      top: 4px; right: 4px;
      animation: orbitDot 2.5s linear infinite;
    }
    @keyframes orbitDot {
      0%   { transform: rotate(0deg) translateX(14px) rotate(0deg); opacity: 1; }
      50%  { opacity: .3; }
      100% { transform: rotate(360deg) translateX(14px) rotate(-360deg); opacity: 1; }
    }

    /* â”€â”€ Light mode â€” warm paper texture â”€â”€ */
    body.light-mode::before {
      background-image:
        linear-gradient(rgba(0,0,0,.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0,0,0,.025) 1px, transparent 1px);
    }
  `;
  document.head.appendChild(style);
})();

/* â”€â”€ Inject ambient orbs into body â”€â”€ */
document.addEventListener('DOMContentLoaded', () => {
  const orbConfigs = [
    { size: 420, color: 'rgba(212,166,86,.045)',   x: '10%',  y: '20%',  dur: 22 },
    { size: 340, color: 'rgba(61,170,114,.035)',   x: '80%',  y: '55%',  dur: 28 },
    { size: 280, color: 'rgba(91,141,212,.03)',    x: '50%',  y: '80%',  dur: 18 },
    { size: 200, color: 'rgba(232,144,58,.04)',    x: '25%',  y: '70%',  dur: 24 },
  ];
  orbConfigs.forEach((cfg, i) => {
    const orb = document.createElement('div');
    orb.className = 'ambient-orb';
    Object.assign(orb.style, {
      width: cfg.size + 'px',
      height: cfg.size + 'px',
      background: `radial-gradient(circle, ${cfg.color} 0%, transparent 70%)`,
      left: cfg.x,
      top: cfg.y,
      animationDuration: cfg.dur + 's',
      animationDelay: -(i * cfg.dur / orbConfigs.length) + 's',
    });
    document.body.appendChild(orb);
  });

  /* Cursor glow */
  const glow = document.createElement('div');
  glow.id = 'cursor-glow';
  document.body.appendChild(glow);
  document.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top  = e.clientY + 'px';
  });

  /* â”€â”€ Ripple effect on interactive buttons â”€â”€ */
  function addRipple(e) {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.5;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top  - size / 2;
    const wave = document.createElement('span');
    wave.className = 'ripple-wave';
    Object.assign(wave.style, {
      width: size + 'px', height: size + 'px',
      left: x + 'px', top: y + 'px',
    });
    btn.classList.add('ripple-btn');
    btn.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove());
  }

  /* Apply ripple to primary interactive buttons */
  document.querySelectorAll('.modal-add-btn, .new-day-btn, .fdb-btn, .qty-btn, .meal-section__add-btn, .water-ctrl-btn').forEach(btn => {
    btn.addEventListener('click', addRipple);
  });

  /* â”€â”€ Header scroll shadow â”€â”€ */
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    header?.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });

  /* â”€â”€ Macro dot beat on value change â”€â”€ */
  document.querySelectorAll('.meal-item__dot').forEach(dot => {
    const row = dot.closest('.meal-item');
    if (!row) return;
    const meal  = row.dataset.meal;
    const macro = row.dataset.macro;
    if (!meal || !macro) return;
    const valueEl = row.querySelector('[data-field="grams"]');
    if (!valueEl) return;
    const mo = new MutationObserver(() => {
      dot.classList.remove('beat');
      void dot.offsetWidth;
      dot.classList.add('beat');
      setTimeout(() => dot.classList.remove('beat'), 450);
    });
    mo.observe(valueEl, { childList: true, characterData: true, subtree: true });
  });

  /* â”€â”€ Food log remove animation â”€â”€ */
  document.addEventListener('click', e => {
    const btn = e.target.closest('.food-log-item__remove');
    if (!btn) return;
    const item = btn.closest('.food-log-item');
    if (item) {
      item.classList.add('removing');
    }
  });

  /* Scroll-to-top button */
  const scrollBtn = document.createElement('button');
  scrollBtn.id = 'scrollTopBtn';
  scrollBtn.setAttribute('aria-label', 'ط§ظ„ط¹ظˆط¯ط© ظ„ظ„ط£ط¹ظ„ظ‰');
  scrollBtn.innerHTML = `<svg viewBox="0 0 24 24"><polyline points="18 15 12 9 6 15"/></svg>`;
  scrollBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.body.appendChild(scrollBtn);

  window.addEventListener('scroll', () => {
    scrollBtn.classList.toggle('visible', window.scrollY > 320);
  });

  /* Daily greeting banner */
  const main = document.querySelector('.main');
  if (main) {
    const hour = new Date().getHours();
    let greeting, emoji;
    if (hour < 6)        { greeting = 'ظ„ظٹظ„ط© ظ‡ط§ط¯ط¦ط© â€” طھط°ظƒط± ط§ظ„ط¥ظ…ط§ظ‡ط© ظ‚ط¨ظ„ ط§ظ„ظ†ظˆظ… ًں’§'; emoji = 'ًںŒ™'; }
    else if (hour < 11)  { greeting = 'طµط¨ط§ط­ ط§ظ„طµط­ط© ظˆط§ظ„ط¹ط§ظپظٹط© â€”'; emoji = 'ًںŒ…'; }
    else if (hour < 14)  { greeting = 'ظˆظ‚طھ ط§ظ„ط؛ط¯ط§ط، ط§ظ‚طھط±ط¨ â€”'; emoji = 'âک€ï¸ڈ'; }
    else if (hour < 18)  { greeting = 'ط¨ط¹ط¯ ط§ظ„ط¸ظ‡ط± â€” ظƒظٹظپ ظٹط³ظٹط± ظ†ط¸ط§ظ…ظƒ ط§ظ„ظٹظˆظ…طں'; emoji = 'ًںŒ¤'; }
    else if (hour < 21)  { greeting = 'ظ…ط³ط§ط، ط§ظ„ط®ظٹط± â€” ط§ظ„ط¹ط´ط§ط، ظٹظƒطھظ…ظ„ ط§ظ„ظٹظˆظ… ًںچ½'; emoji = 'ًںŒ†'; }
    else                 { greeting = 'ظˆظ‚طھ ط§ظ„ط±ط§ط­ط© â€”'; emoji = 'ًںŒ™'; }

    const today = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    const banner = document.createElement('div');
    banner.id = 'dailyGreeting';
    banner.innerHTML = `
      <span id="dailyGreeting__emoji">${emoji}</span>
      <span id="dailyGreeting__text">${greeting} <strong>${today}</strong></span>
    `;
    main.insertBefore(banner, main.firstChild);
    requestAnimationFrame(() => setTimeout(() => banner.classList.add('show'), 120));
  }

  /* Section ornaments between meal cards */
  const sections = document.querySelectorAll('.meal-section');
  sections.forEach((sec, i) => {
    if (i < sections.length - 1) {
      const orn = document.createElement('div');
      orn.className = 'section-ornament';
      orn.innerHTML = `
        <div class="section-ornament__line"></div>
        <div class="section-ornament__diamond"></div>
        <div class="section-ornament__line"></div>`;
      sec.after(orn);
    }
  });

  /* Intersection Observer â†’ meal section reveal */
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('in-view'), idx * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  sections.forEach(s => observer.observe(s));

  /* Add-btn sparkle */
  document.querySelectorAll('.meal-section__add-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.add('spark');
      setTimeout(() => btn.classList.remove('spark'), 520);
    });
  });

  /* Macro value box pop on MutationObserver */
  document.querySelectorAll('.meal-item__value').forEach(el => {
    const box = el.closest('.meal-item__value-box');
    if (!box) return;
    const mo = new MutationObserver(() => {
      box.classList.remove('updated');
      void box.offsetWidth; // reflow to retrigger animation
      box.classList.add('updated');
      setTimeout(() => box.classList.remove('updated'), 400);
    });
    mo.observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* Calorie glow as goal approaches */
  function updateCalorieGlow() {
    const consumedEl = document.querySelector('[data-stat="consumed"] .stat-cell__value');
    const targetEl   = document.querySelector('[data-stat="target"] .stat-cell__value');
    if (!consumedEl || !targetEl) return;
    const consumed = parseInt(consumedEl.textContent) || 0;
    const target   = parseInt(targetEl.textContent)   || 1460;
    const pct = consumed / target;
    if (pct >= 0.9 && pct <= 1.0) {
      consumedEl.style.textShadow = '0 0 24px rgba(61,170,114,.7)';
      consumedEl.style.color = 'var(--carbs)';
    } else if (pct > 1.0) {
      consumedEl.style.textShadow = '0 0 24px rgba(232,144,58,.7)';
      consumedEl.style.color = 'var(--protein)';
    } else {
      consumedEl.style.textShadow = '';
      consumedEl.style.color = '';
    }
  }
  setInterval(updateCalorieGlow, 1200);
  updateCalorieGlow();

  /* â”€â”€ Floating food particle emojis â”€â”€ */
  const foodEmojis = ['ًں¥—','ًںچ³','ًں¥©','ًں«گ','ًں¥‘','ًںچژ','ًں¥¦','ًںچ‹','ًں«ڑ','ًںŒ¾','ًں¥ڑ','ًںچ‡'];
  function spawnParticle() {
    const el = document.createElement('div');
    const emoji = foodEmojis[Math.floor(Math.random() * foodEmojis.length)];
    const startX = Math.random() * window.innerWidth;
    const dur = 12 + Math.random() * 10;
    const size = 0.7 + Math.random() * 0.8;
    const drift = (Math.random() - 0.5) * 120;
    Object.assign(el.style, {
      position: 'fixed',
      left: startX + 'px',
      bottom: '-40px',
      fontSize: (14 * size) + 'px',
      opacity: '0',
      pointerEvents: 'none',
      zIndex: '0',
      animation: `floatParticle ${dur}s linear forwards`,
      '--drift': drift + 'px',
    });
    el.textContent = emoji;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), dur * 1000);
  }

  /* Inject particle keyframes */
  const pStyle = document.createElement('style');
  pStyle.textContent = `
    @keyframes floatParticle {
      0%   { transform: translateX(0) translateY(0) rotate(0deg); opacity: 0; }
      5%   { opacity: .18; }
      90%  { opacity: .1; }
      100% { transform: translateX(var(--drift)) translateY(-110vh) rotate(360deg); opacity: 0; }
    }
  `;
  document.head.appendChild(pStyle);

  /* Spawn particles gradually â€” very subtle */
  setTimeout(() => {
    spawnParticle();
    setInterval(spawnParticle, 4500);
  }, 2000);

  /* â”€â”€ Confetti burst when calorie goal is hit â”€â”€ */
  let _lastCalPct = 0;
  function checkGoalConfetti() {
    const consumedEl = document.querySelector('[data-stat="consumed"] .stat-cell__value');
    const targetEl   = document.querySelector('[data-stat="target"] .stat-cell__value');
    if (!consumedEl || !targetEl) return;
    const consumed = parseInt(consumedEl.textContent) || 0;
    const target   = parseInt(targetEl.textContent)   || 1460;
    const pct = (consumed / target) * 100;
    if (_lastCalPct < 100 && pct >= 100 && pct < 115) {
      launchConfetti();
    }
    _lastCalPct = pct;
  }

  function launchConfetti() {
    const colors = ['#D4A656','#E8C276','#3DAA72','#5B8DD4','#E8903A','#9A6AB8'];
    for (let i = 0; i < 38; i++) {
      const el = document.createElement('div');
      const color = colors[Math.floor(Math.random() * colors.length)];
      const x = 30 + Math.random() * 40; // center-ish
      const tx = (Math.random() - .5) * 300;
      const ty = -(120 + Math.random() * 200);
      const rot = Math.random() * 720 - 360;
      const size = 5 + Math.random() * 6;
      const delay = Math.random() * 0.3;
      Object.assign(el.style, {
        position: 'fixed',
        left: x + 'vw', top: '35vh',
        width: size + 'px', height: (size * 0.6) + 'px',
        background: color,
        borderRadius: '2px',
        pointerEvents: 'none',
        zIndex: '9999',
        opacity: '1',
        transform: 'rotate(0deg)',
        animation: `confettiFall .9s ${delay}s cubic-bezier(.25,.46,.45,.94) forwards`,
        '--tx': tx + 'px', '--ty': ty + 'px', '--rot': rot + 'deg',
      });
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1400 + delay * 1000);
    }
  }

  const confStyle = document.createElement('style');
  confStyle.textContent = `
    @keyframes confettiFall {
      0%   { transform: translate(0,0) rotate(0deg); opacity: 1; }
      70%  { opacity: 1; }
      100% { transform: translate(var(--tx), var(--ty)) rotate(var(--rot)); opacity: 0; }
    }
  `;
  document.head.appendChild(confStyle);
  setInterval(checkGoalConfetti, 800);

  /* â”€â”€ Number counter animation for stat cells â”€â”€ */
  function animateNumber(el, to, duration = 500) {
    const from = parseInt(el.textContent) || 0;
    if (from === to) return;
    const start = performance.now();
    const update = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(from + (to - from) * ease);
      if (t < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }

  /* Patch updateHeader to use animated numbers */
  window.addEventListener('load', () => {
    const _origUpdateHeader = window.updateHeader;
    if (typeof updateHeader === 'function') {
      const origUH = updateHeader;
      window.updateHeader = function() {
        origUH();
        const consumed  = State?.totals?.calories ?? 0;
        const remaining = (TARGET_KCAL ?? 1460) - consumed;
        const consumedEl  = document.querySelector('[data-stat="consumed"] .stat-cell__value');
        const remainingEl = document.querySelector('[data-stat="remaining"] .stat-cell__value');
        if (consumedEl)  animateNumber(consumedEl, consumed, 400);
        if (remainingEl) animateNumber(remainingEl, Math.max(0, remaining), 400);
      };
    }
  });
});

/* â”€â”€ Food log calorie pill injection â”€â”€ */
// We patch renderFoodLog after the page fully loads (so the original is defined)
window.addEventListener('load', () => {
  if (typeof renderFoodLog !== 'function') return;
  const _origRL = renderFoodLog;

  window.renderFoodLog = function(meal) {
    // Call original first (sets innerHTML)
    _origRL(meal);

    // Then inject cal pills into the freshly-rendered items
    const container = document.querySelector(`[data-meal="${meal}"][data-field="food-log"]`);
    if (!container) return;

    container.querySelectorAll('.food-log-item').forEach(item => {
      // Skip if pill already exists
      if (item.querySelector('.food-log-item__cal-pill')) return;

      // Get cal value from the existing .food-log-item__cal div
      const calDiv = item.querySelector('.food-log-item__cal');
      if (!calDiv) return;

      const calText  = calDiv.textContent.trim();          // e.g. "230 kcal"
      const calMatch = calText.match(/(\d+)/);
      if (!calMatch) return;

      // Build pill
      const pill = document.createElement('span');
      pill.className   = 'food-log-item__cal-pill';
      pill.textContent = calMatch[1] + ' kcal';

      // Insert pill before the remove button (safe DOM insertion)
      const removeBtn = item.querySelector('.food-log-item__remove');
      if (removeBtn && removeBtn.parentNode) {
        removeBtn.parentNode.insertBefore(pill, removeBtn);
      }
    });
  };
});


/* â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ
   SMART RECOMMENDATION ENGINE
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ

   Architecture:
   â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   SmartEngine
     â”œâ”€ _targetMeal           â€” which meal to suggest adding to
     â”œâ”€ computeRemaining()    â€” calculates macro deficit vs targets
     â”œâ”€ scoreFoods()          â€” professional scoring algorithm
     â”œâ”€ getRecommendations()  â€” returns top-N scored suggestions
     â”œâ”€ renderSuggestions()   â€” updates the UI section
     â””â”€ refresh()             â€” manual refresh trigger

   Hooks into:
     updateAll() â†’ SmartEngine.renderSuggestions() (auto live update)
   â•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گâ•گ */

const SmartEngine = (() => {
  'use strict';

  /* â”€â”€ State â”€â”€ */
  let _targetMeal = 'breakfast';
  let _renderTimer = null;

  /* â”€â”€ Weights for scoring algorithm â”€â”€ */
  const MACRO_WEIGHTS = { protein: 1.4, fat: 1.2, carbs: 1.0, calories: 0.9 };

  /* â”€â”€ Reason tag config â”€â”€ */
  const REASON_TAGS = {
    highProtein:   { label: 'ًں’ھ High Protein',    style: 'background:rgba(232,144,58,.15);color:var(--protein);border-color:rgba(232,144,58,.25)' },
    highFat:       { label: 'ًں«’ High Fat',         style: 'background:rgba(212,166,86,.15);color:var(--fat);border-color:rgba(212,166,86,.25)' },
    highCarbs:     { label: 'ًںŒ¾ High Carbs',       style: 'background:rgba(61,170,114,.15);color:var(--carbs);border-color:rgba(61,170,114,.25)' },
    lightSnack:    { label: 'ًںچƒ Light Snack',      style: 'background:rgba(93,184,84,.12);color:#5DB854;border-color:rgba(93,184,84,.22)' },
    balanced:      { label: 'âڑ–ï¸ڈ Balanced',         style: 'background:rgba(91,141,212,.12);color:var(--dinner);border-color:rgba(91,141,212,.22)' },
    fineTuning:    { label: 'ًںژ¯ Fine Tuning',      style: 'background:rgba(154,106,184,.12);color:#C49CE8;border-color:rgba(154,106,184,.22)' },
    bestMatch:     { label: 'âœ¨ Best Match',       style: 'background:rgba(212,166,86,.12);color:var(--gold);border-color:rgba(212,166,86,.22)' },
  };

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     1. computeRemaining()
     Returns remaining macros vs targets.
     Negative = already exceeded.
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function computeRemaining() {
    const t = State.totals;
    return {
      protein:  Math.max(0, MACRO_TARGETS.protein - t.protein),
      fat:      Math.max(0, MACRO_TARGETS.fat     - t.fat),
      carbs:    Math.max(0, MACRO_TARGETS.carbs   - t.carbs),
      calories: Math.max(0, TARGET_KCAL           - t.calories),
      /* raw (can be negative â€” used for overshoot detection) */
      proteinRaw: MACRO_TARGETS.protein - t.protein,
      fatRaw:     MACRO_TARGETS.fat     - t.fat,
      carbsRaw:   MACRO_TARGETS.carbs   - t.carbs,
      calRaw:     TARGET_KCAL           - t.calories,
    };
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     2. classifyDeficit(rem)
     Determines the primary deficit type.
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function classifyDeficit(rem) {
    const totalRemCal = rem.calories;
    const prot10 = MACRO_TARGETS.protein * 0.10;
    const fat10  = MACRO_TARGETS.fat     * 0.10;
    const carb10 = MACRO_TARGETS.carbs   * 0.10;
    const isFine = rem.protein < prot10 && rem.fat < fat10 && rem.carbs < carb10;
    const isLight = totalRemCal < 200;
    const dominated = { protein: rem.protein, fat: rem.fat, carbs: rem.carbs };
    const maxKey = Object.keys(dominated).reduce((a, b) =>
      dominated[a] / MACRO_TARGETS[a] > dominated[b] / MACRO_TARGETS[b] ? a : b
    );
    const allAchieved = rem.protein <= 0 && rem.fat <= 0 && rem.carbs <= 0 && rem.calories <= 0;
    return { isFine, isLight, dominant: maxKey, allAchieved };
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     3. scoreFoods(rem, foods)
     Professional scoring algorithm:
     - Rewards foods that fill remaining macro
     - Penalises overshooting heavily
     - Rewards high-density in the deficit macro
     - Weights by relative macro importance
     Lower score = better match
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function scoreFoods(rem, foods, defaultGrams = 100) {
    const clf = classifyDeficit(rem);

    /* Dynamic weights based on dominant deficit */
    const weights = { ...MACRO_WEIGHTS };
    if (!clf.isFine && !clf.allAchieved) {
      weights[clf.dominant] = weights[clf.dominant] * 2.2; // boost dominant deficit
    }

    return foods.map(food => {
      const g = defaultGrams;
      const ratio = g / 100;
      const fp = food.protein * ratio;
      const ff = food.fat     * ratio;
      const fc = food.carbs   * ratio;
      const fCal = (food.cal || food.calories_per_100g || 0) * ratio;

      /* Base score: weighted distance from remaining */
      let score = 0;
      score += Math.abs(rem.protein - fp) * weights.protein;
      score += Math.abs(rem.fat     - ff) * weights.fat;
      score += Math.abs(rem.carbs   - fc) * weights.carbs;

      /* Overshooting penalty â€” quadratic for severe overshoot */
      const overshootP = Math.max(0, fp - rem.proteinRaw);
      const overshootF = Math.max(0, ff - rem.fatRaw);
      const overshootC = Math.max(0, fc - rem.carbsRaw);
      const overshootCal = Math.max(0, fCal - rem.calRaw);
      score += overshootP   * 3.5 * weights.protein;
      score += overshootF   * 3.5 * weights.fat;
      score += overshootC   * 3.5 * weights.carbs;
      score += overshootCal * 2.8 * weights.calories;

      /* Calorie ceiling â€” penalise if eating this exceeds daily cals */
      if (fCal > rem.calories + 50) score += (fCal - rem.calories) * 1.5;

      /* Fine-tuning mode: prefer foods with small macro values */
      if (clf.isFine) {
        score += (fp + ff + fc) * 0.8; // prefer lower-value foods
      }

      /* Light snack mode: prefer low-calorie foods */
      if (clf.isLight) {
        score += fCal * 0.6;
      }

      /* Dominant macro density bonus (lower score = more of what we need) */
      const dominantValue = { protein: fp, fat: ff, carbs: fc }[clf.dominant] || 0;
      if (dominantValue > 0) {
        score -= dominantValue * 0.5 * weights[clf.dominant];
      }

      /* Compute match percentage: inverse of normalised score */
      const maxScore = MACRO_TARGETS.protein * 3 + MACRO_TARGETS.fat * 3 + MACRO_TARGETS.carbs * 3;
      const matchPct = Math.max(1, Math.min(99, Math.round(100 - (score / maxScore) * 45)));

      /* Determine reason tag */
      let reasonKey = 'bestMatch';
      if (clf.isFine)                reasonKey = 'fineTuning';
      else if (clf.isLight)          reasonKey = 'lightSnack';
      else if (clf.dominant === 'protein') reasonKey = 'highProtein';
      else if (clf.dominant === 'fat')     reasonKey = 'highFat';
      else if (clf.dominant === 'carbs')   reasonKey = 'highCarbs';
      else                           reasonKey = 'balanced';

      return { food, score, matchPct, reasonKey, gramsUsed: g };
    });
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     4. getRecommendations(n)
     Returns top-N food suggestions.
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function getRecommendations(n = 3) {
    const foods = getAllFdbFoods();
    if (!foods.length) return [];
    const rem = computeRemaining();
    const clf = classifyDeficit(rem);
    if (clf.allAchieved) return [];

    /* Filter out foods that would massively overshoot calories (>200% of remaining) */
    const filtered = foods.filter(f => {
      if (rem.calories <= 0) return false;
      const cal100 = f.cal || f.calories_per_100g || 0;
      return cal100 <= rem.calories * 2.2 + 100; // allow some flex
    });

    const candidates = filtered.length > 0 ? filtered : foods;
    const scored = scoreFoods(rem, candidates, 100);
    scored.sort((a, b) => a.score - b.score);
    return scored.slice(0, n);
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     5. renderDeficitRow()
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function renderDeficitRow() {
    const row = document.getElementById('smartDeficitRow');
    if (!row) return;
    const rem = computeRemaining();
    const t = State.totals;

    const pills = [
      {
        key: 'protein', label: 'ط¨ط±ظˆطھظٹظ†',
        remaining: rem.protein,
        achieved: t.protein >= MACRO_TARGETS.protein,
        cls: 'smart-deficit-pill--protein',
        val: rem.protein > 0 ? `${Math.round(rem.protein)}g` : 'âœ“',
      },
      {
        key: 'fat', label: 'ط¯ظ‡ظˆظ†',
        remaining: rem.fat,
        achieved: t.fat >= MACRO_TARGETS.fat,
        cls: 'smart-deficit-pill--fat',
        val: rem.fat > 0 ? `${Math.round(rem.fat)}g` : 'âœ“',
      },
      {
        key: 'carbs', label: 'ظƒط§ط±ط¨',
        remaining: rem.carbs,
        achieved: t.carbs >= MACRO_TARGETS.carbs,
        cls: 'smart-deficit-pill--carbs',
        val: rem.carbs > 0 ? `${Math.round(rem.carbs)}g` : 'âœ“',
      },
      {
        key: 'cal', label: 'ط³ط¹ط±ط§طھ',
        remaining: rem.calories,
        achieved: t.calories >= TARGET_KCAL,
        cls: 'smart-deficit-pill--cals',
        val: rem.calories > 0 ? `${Math.round(rem.calories)} kcal` : 'âœ“',
      },
    ];

    row.innerHTML = `<span class="smart-deficit-row__label">ط§ظ„ظ…طھط¨ظ‚ظٹ:</span>` +
      pills.map(p => `
        <span class="smart-deficit-pill ${p.cls} ${p.achieved ? 'achieved' : ''}">
          ${p.label}: ${p.val}
        </span>`).join('');
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     6. renderSuggestions()
     Main render function â€” updates the UI.
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function renderSuggestions() {
    const body = document.getElementById('smartSuggestionsBody');
    if (!body) return;

    renderDeficitRow();

    const foods = getAllFdbFoods();

    /* No foods in database at all */
    if (!foods.length) {
      body.innerHTML = `
        <div class="smart-empty">
          <div class="smart-empty__icon">ًںچ½</div>
          <div class="smart-empty__title">ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ ظپط§ط±ط؛ط©</div>
          <div>ط£ط¶ظپ ط£ط·ط¹ظ…ط© ظ…ظ† "ط£ط·ط¹ظ…طھظٹ" ظ„طھظپط¹ظٹظ„ ط§ظ„ط§ظ‚طھط±ط§ط­ط§طھ ط§ظ„ط°ظƒظٹط©</div>
        </div>`;
      return;
    }

    const rem = computeRemaining();
    const clf = classifyDeficit(rem);

    /* All targets achieved */
    if (clf.allAchieved) {
      body.innerHTML = `
        <div class="smart-empty">
          <div class="smart-empty__icon">ًںژ¯</div>
          <div class="smart-empty__title">ط£ظ‡ط¯ط§ظپ ط§ظ„ظٹظˆظ… ظ…ط­ظ‚ظ‚ط©!</div>
          <div>ظˆطµظ„طھ ط¥ظ„ظ‰ ط¬ظ…ظٹط¹ ط£ظ‡ط¯ط§ظپظƒ ط§ظ„ط؛ط°ط§ط¦ظٹط© ط§ظ„ظٹظˆظ… â€” ط¹ظ…ظ„ ط±ط§ط¦ط¹ ًںŒں</div>
        </div>`;
      return;
    }

    const recommendations = getRecommendations(3);

    if (!recommendations.length) {
      body.innerHTML = `
        <div class="smart-empty">
          <div class="smart-empty__icon">âœ…</div>
          <div class="smart-empty__title">ط£ظ†طھ ظ‚ط±ظٹط¨ ط¬ط¯ط§ظ‹ ظ…ظ† ظ‡ط¯ظپظƒ</div>
          <div>طھط¨ظ‚ظ‘ظ‰ ط§ظ„ظ‚ظ„ظٹظ„ ط¬ط¯ط§ظ‹ â€” ط­ط§ظپط¸ ط¹ظ„ظ‰ ظ…ط§ ط£ظ†ط¬ط²طھظ‡ ط§ظ„ظٹظˆظ…</div>
        </div>`;
      return;
    }

    const CIRCUMFERENCE = 107; // svg circle circumference for r=17

    body.innerHTML = recommendations.map((rec, i) => {
      const { food, matchPct, reasonKey, gramsUsed } = rec;
      const tag = REASON_TAGS[reasonKey] || REASON_TAGS.bestMatch;
      const dashOffset = Math.round(CIRCUMFERENCE * (1 - matchPct / 100));

      const ringColor =
        matchPct >= 80 ? 'var(--carbs)' :
        matchPct >= 55 ? 'var(--gold)' :
                         'var(--protein)';

      const fp  = ((food.protein || 0) * gramsUsed / 100).toFixed(1);
      const ff  = ((food.fat     || 0) * gramsUsed / 100).toFixed(1);
      const fc  = ((food.carbs   || 0) * gramsUsed / 100).toFixed(1);
      const fCal = Math.round((food.cal || food.calories_per_100g || 0) * gramsUsed / 100);

      const foodId = food.id.replace(/'/g, "\\'");

      return `
        <div class="smart-card" id="smart-card-${i}">
          <div class="smart-card__rank">${i + 1}</div>
          <div class="smart-card__emoji">${food.emoji || 'ًںچ½'}</div>
          <div class="smart-card__info">
            <div class="smart-card__name" title="${food.nameEn || food.nameAr}">${food.nameAr || food.name}</div>
            <span class="smart-card__reason-tag" style="${tag.style};border:1px solid transparent">${tag.label}</span>
            <div class="smart-card__macros">
              <span class="smart-card__macro-pill" style="color:var(--protein)">P ${fp}g</span>
              <span class="smart-card__macro-pill" style="color:var(--fat)">F ${ff}g</span>
              <span class="smart-card__macro-pill" style="color:var(--carbs)">C ${fc}g</span>
              <span class="smart-card__macro-pill" style="color:var(--gold)">${fCal} kcal</span>
            </div>
          </div>
          <div class="smart-card__match">
            <div class="smart-card__match-ring">
              <svg viewBox="0 0 44 44">
                <circle class="smart-match-bg" cx="22" cy="22" r="17"/>
                <circle class="smart-match-fill" cx="22" cy="22" r="17"
                  style="stroke:${ringColor};stroke-dashoffset:${dashOffset}"/>
              </svg>
              <div class="smart-card__match-pct">${matchPct}%</div>
            </div>
            <span class="smart-card__match-label">match</span>
          </div>
          <div class="smart-card__actions">
            <div class="smart-card__portion-row">
              <span class="smart-card__portion-label">ظƒظ…ظٹط©:</span>
              <input class="smart-card__portion-input" type="number" min="10" max="2000"
                value="${gramsUsed}" id="smart-grams-${i}"
                onchange="SmartEngine._updateCardMacros(${i},'${foodId}')"
                oninput="SmartEngine._updateCardMacros(${i},'${foodId}')" />
              <span class="smart-card__portion-unit">g</span>
            </div>
            <button class="smart-card__add-btn"
              onclick="SmartEngine.addToMeal('${foodId}', ${i})">
              + ط£ط¶ظپ ظ„ظ„ظˆط¬ط¨ط©
            </button>
          </div>
        </div>`;
    }).join('');
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     7. _updateCardMacros â€” updates macro pills
     when user changes grams in a card
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function _updateCardMacros(cardIdx, foodId) {
    const gInput = document.getElementById(`smart-grams-${cardIdx}`);
    if (!gInput) return;
    const grams = Math.max(10, parseInt(gInput.value) || 100);
    const food = getAllFdbFoods().find(f => f.id === foodId);
    if (!food) return;

    const card = document.getElementById(`smart-card-${cardIdx}`);
    if (!card) return;

    const ratio = grams / 100;
    const fp  = (food.protein * ratio).toFixed(1);
    const ff  = (food.fat     * ratio).toFixed(1);
    const fc  = (food.carbs   * ratio).toFixed(1);
    const fCal = Math.round((food.cal || food.calories_per_100g || 0) * ratio);

    const pills = card.querySelectorAll('.smart-card__macro-pill');
    if (pills[0]) pills[0].textContent = `P ${fp}g`;
    if (pills[1]) pills[1].textContent = `F ${ff}g`;
    if (pills[2]) pills[2].textContent = `C ${fc}g`;
    if (pills[3]) pills[3].textContent = `${fCal} kcal`;
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     8. addToMeal â€” adds recommended food to target meal
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function addToMeal(foodId, cardIdx) {
    const food = getAllFdbFoods().find(f => f.id === foodId);
    if (!food) { showToast('âڑ ï¸ڈ ط§ظ„ط·ط¹ط§ظ… ط؛ظٹط± ظ…ظˆط¬ظˆط¯ ظپظٹ ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ'); return; }

    const gInput = document.getElementById(`smart-grams-${cardIdx}`);
    const grams = gInput ? Math.max(10, parseInt(gInput.value) || 100) : 100;

    FoodLog.add(_targetMeal, food, grams);

    /* Flash the card */
    const card = document.getElementById(`smart-card-${cardIdx}`);
    if (card) {
      card.style.borderColor = 'var(--carbs)';
      card.style.boxShadow   = '0 0 14px rgba(61,170,114,.2)';
      setTimeout(() => {
        card.style.borderColor = '';
        card.style.boxShadow   = '';
      }, 600);
    }

    /* Spin the refresh icon */
    const btn = document.getElementById('smartRefreshBtn');
    if (btn) {
      btn.classList.add('spinning');
      setTimeout(() => btn.classList.remove('spinning'), 520);
    }
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     9. setTargetMeal â€” updates the meal chip selection
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function setTargetMeal(meal, chipEl) {
    _targetMeal = meal;
    document.querySelectorAll('.smart-meal-chip').forEach(c => c.classList.remove('active'));
    if (chipEl) chipEl.classList.add('active');
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     10. refresh â€” manual refresh (debounced)
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function refresh() {
    const btn = document.getElementById('smartRefreshBtn');
    if (btn) { btn.classList.add('spinning'); setTimeout(() => btn.classList.remove('spinning'), 520); }

    /* Skeleton flash */
    const body = document.getElementById('smartSuggestionsBody');
    if (body && getAllFdbFoods().length > 0) {
      body.innerHTML = `<div class="smart-skeleton">
        <div class="smart-skeleton__card"></div>
        <div class="smart-skeleton__card" style="animation-delay:.1s"></div>
        <div class="smart-skeleton__card" style="animation-delay:.2s"></div>
      </div>`;
      setTimeout(() => renderSuggestions(), 340);
    } else {
      renderSuggestions();
    }
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     11. scheduledRender â€” debounced render
     Prevents excessive re-renders on rapid updates
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function scheduledRender() {
    clearTimeout(_renderTimer);
    _renderTimer = setTimeout(() => renderSuggestions(), 220);
  }

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     12. init â€” set default meal chip based on time of day
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  function init() {
    const hour = new Date().getHours();
    let defaultMeal = 'breakfast';
    if (hour >= 11 && hour < 15) defaultMeal = 'lunch';
    else if (hour >= 15 && hour < 19) defaultMeal = 'snacks';
    else if (hour >= 19) defaultMeal = 'dinner';

    _targetMeal = defaultMeal;
    const chip = document.querySelector(`.smart-meal-chip[data-meal="${defaultMeal}"]`);
    if (chip) {
      document.querySelectorAll('.smart-meal-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
    }

    renderSuggestions();
  }

  /* Public API */
  return {
    refresh,
    renderSuggestions: scheduledRender,
    setTargetMeal,
    addToMeal,
    _updateCardMacros,
    init,
    computeRemaining,
    getRecommendations,
  };
})();

/* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   Hook SmartEngine into the central update pipeline.
   Every updateAll() call now also refreshes suggestions.
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
(function patchUpdateAll() {
  const _origUpdateAll = window.updateAll;
  if (typeof _origUpdateAll !== 'function') {
    /* updateAll not yet in scope â€” defer */
    document.addEventListener('DOMContentLoaded', patchUpdateAll, { once: true });
    return;
  }
  window.updateAll = function() {
    _origUpdateAll();
    SmartEngine.renderSuggestions();
  };
})();

/* Hook into food database changes so suggestions refresh when foods are added/deleted */
(function patchFDBRefresh() {
  const _origRefreshFoodModal = window._fdbRefreshFoodModal;
  window._fdbRefreshFoodModal = function() {
    if (typeof _origRefreshFoodModal === 'function') _origRefreshFoodModal();
    SmartEngine.renderSuggestions();
  };
})();

/* Init on DOM ready */
document.addEventListener('DOMContentLoaded', () => {
  SmartEngine.init();
});

