(function (global) {
  "use strict";

  const COMMON_FRACTIONS = [
    { value: 0, label: "" },
    { value: 1 / 8, label: "1/8" },
    { value: 1 / 4, label: "1/4" },
    { value: 1 / 3, label: "1/3" },
    { value: 1 / 2, label: "1/2" },
    { value: 2 / 3, label: "2/3" },
    { value: 3 / 4, label: "3/4" },
    { value: 1, label: "1" },
  ];

  function formatQuantity(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return "";

    const whole = Math.floor(num);
    const frac = num - whole;
    if (frac < 0.04) {
      return String(whole);
    }

    let best = COMMON_FRACTIONS[0];
    let bestDiff = Math.abs(frac - best.value);
    for (let i = 1; i < COMMON_FRACTIONS.length; i += 1) {
      const diff = Math.abs(frac - COMMON_FRACTIONS[i].value);
      if (diff < bestDiff) {
        best = COMMON_FRACTIONS[i];
        bestDiff = diff;
      }
    }

    if (bestDiff > 0.07) {
      return num.toFixed(1).replace(/\.0$/, "").replace(".", ",");
    }
    if (best.value === 1) {
      return String(whole + 1);
    }
    if (best.value === 0) {
      return String(whole);
    }
    return whole > 0 ? whole + " " + best.label : best.label;
  }

  function scaleIngredient(ingredient, factor) {
    const base = Number(ingredient.amount);
    if (!Number.isFinite(base) || base <= 0) {
      return {
        amountText: "",
        unit: ingredient.unit || "",
        name: ingredient.name,
      };
    }
    return {
      amountText: formatQuantity(base * factor),
      unit: ingredient.unit || "",
      name: ingredient.name,
    };
  }

  const CONVERSIONS = [
    { item: "Farinha de trigo", cup: 120, tbsp: 7.5, tsp: 2.5 },
    { item: "Açúcar refinado", cup: 180, tbsp: 12, tsp: 4 },
    { item: "Manteiga", cup: 200, tbsp: 12.5, tsp: 4.2 },
    { item: "Água ou leite", cup: 240, tbsp: 15, tsp: 5 },
    { item: "Arroz cru", cup: 185, tbsp: 11.5, tsp: 3.8 },
    { item: "Cacau em pó", cup: 90, tbsp: 5.6, tsp: 1.9 },
  ];

  function convertMeasure(itemName, fromUnit, amount) {
    const entry = CONVERSIONS.find((c) => c.item === itemName);
    const val = Number(amount);
    if (!entry || !Number.isFinite(val) || val < 0) return null;

    let grams = val;
    if (fromUnit === "xicara") grams = val * entry.cup;
    else if (fromUnit === "colher_sopa") grams = val * entry.tbsp;
    else if (fromUnit === "colher_cha") grams = val * entry.tsp;

    return {
      grams: Math.round(grams * 10) / 10,
      cups: grams / entry.cup,
      tbsp: grams / entry.tbsp,
      tsp: grams / entry.tsp,
    };
  }

  global.KitchenFractions = {
    formatQuantity,
    scaleIngredient,
    CONVERSIONS,
    convertMeasure,
  };
})(window);
