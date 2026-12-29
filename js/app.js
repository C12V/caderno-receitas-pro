(function () {
  "use strict";

  const STORAGE_KEY = "caderno_receitas_pro_v1";
  const MAX_IMPORT_BYTES = 1024 * 1024;

  const state = {
    recipes: [],
    selectedId: null,
    targetServings: null,
    search: "",
    activeTag: "",
    kitchenMode: false,
    checkedSteps: {},
    editingId: null,
  };

  const els = {
    searchInput: document.getElementById("search-input"),
    tagFilters: document.getElementById("tag-filters"),
    recipeList: document.getElementById("recipe-list"),
    newRecipeBtn: document.getElementById("new-recipe-btn"),
    exportBtn: document.getElementById("export-json-btn"),
    importInput: document.getElementById("import-json-input"),
    recipeView: document.getElementById("recipe-view"),
    kitchenToggleBtn: document.getElementById("kitchen-toggle-btn"),
    convItem: document.getElementById("conv-item"),
    convUnit: document.getElementById("conv-unit"),
    convAmount: document.getElementById("conv-amount"),
    convOutput: document.getElementById("conv-output"),
    timerLabel: document.getElementById("timer-label"),
    timerMinutes: document.getElementById("timer-minutes"),
    timerAddBtn: document.getElementById("timer-add-btn"),
    timersList: document.getElementById("timers-list"),
    editorModal: document.getElementById("editor-modal"),
    editorTitle: document.getElementById("editor-title"),
    edTitle: document.getElementById("ed-title"),
    edServings: document.getElementById("ed-servings"),
    edPrep: document.getElementById("ed-prep"),
    edTags: document.getElementById("ed-tags"),
    edIngredients: document.getElementById("ed-ingredients"),
    edSteps: document.getElementById("ed-steps"),
    edSaveBtn: document.getElementById("ed-save-btn"),
    edCancelBtn: document.getElementById("ed-cancel-btn"),
  };

  const timerManager = window.KitchenTimers.createTimerManager(renderTimers);

  function loadRecipes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidRecipe)) {
          state.recipes = parsed;
          return;
        }
      }
    } catch (_) {
      // Ignora armazenamento corrompido e restaura as receitas iniciais.
    }
    state.recipes = window.RecipePresets.map((r) => JSON.parse(JSON.stringify(r)));
    saveRecipes();
  }

  function saveRecipes() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.recipes));
    } catch (_) {
      // Armazenamento indisponivel ou cheio.
    }
  }

  function isValidRecipe(obj) {
    if (!obj || typeof obj !== "object") return false;
    if (typeof obj.id !== "string" || typeof obj.title !== "string") return false;
    if (!Array.isArray(obj.ingredients) || !Array.isArray(obj.steps)) return false;
    if (typeof obj.servings !== "number" || !Number.isFinite(obj.servings) || obj.servings <= 0) return false;
    return true;
  }

  function selectedRecipe() {
    return state.recipes.find((r) => r.id === state.selectedId) || state.recipes[0] || null;
  }

  function allTags() {
    const set = new Set();
    for (let i = 0; i < state.recipes.length; i += 1) {
      const tags = state.recipes[i].tags || [];
      for (let t = 0; t < tags.length; t += 1) {
        if (tags[t]) set.add(tags[t].toLowerCase());
      }
    }
    return Array.from(set).sort();
  }

  function filteredRecipes() {
    const q = state.search.trim().toLowerCase();
    return state.recipes.filter((r) => {
      if (state.activeTag) {
        const hasTag = (r.tags || []).some((t) => t.toLowerCase() === state.activeTag);
        if (!hasTag) return false;
      }
      if (!q) return true;
      if (r.title.toLowerCase().includes(q)) return true;
      if ((r.tags || []).some((t) => t.toLowerCase().includes(q))) return true;
      return r.ingredients.some((ing) => String(ing.name).toLowerCase().includes(q));
    });
  }

  function renderTags() {
    const tags = allTags();
    const sel = document.createElement("select");
    sel.id = "tag-select";
    sel.setAttribute("aria-label", "Filtrar por categoria");

    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "Todas as categorias";
    if (state.activeTag === "") allOpt.selected = true;
    sel.appendChild(allOpt);

    for (let i = 0; i < tags.length; i += 1) {
      const opt = document.createElement("option");
      opt.value = tags[i];
      opt.textContent = tags[i].charAt(0).toUpperCase() + tags[i].slice(1);
      if (state.activeTag === tags[i]) opt.selected = true;
      sel.appendChild(opt);
    }

    sel.addEventListener("change", function () {
      state.activeTag = sel.value;
      renderList();
    });

    els.tagFilters.replaceChildren(sel);
  }

  function renderList() {
    const items = filteredRecipes();
    if (items.length === 0) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "Nenhuma receita encontrada.";
      els.recipeList.replaceChildren(p);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < items.length; i += 1) {
      const r = items[i];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = r.id === state.selectedId ? "recipe-item active" : "recipe-item";

      const title = document.createElement("strong");
      title.textContent = r.title;
      const meta = document.createElement("span");
      meta.textContent = r.servings + " porções · " + (r.prepMinutes || 0) + " min";

      btn.appendChild(title);
      btn.appendChild(meta);
      btn.addEventListener("click", function () {
        state.selectedId = r.id;
        state.targetServings = r.servings;
        renderList();
        renderView();
      });
      frag.appendChild(btn);
    }
    els.recipeList.replaceChildren(frag);
  }

  function renderView() {
    const recipe = selectedRecipe();
    if (!recipe) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "Selecione ou crie uma receita.";
      els.recipeView.replaceChildren(p);
      return;
    }

    if (state.selectedId !== recipe.id) {
      state.selectedId = recipe.id;
      state.targetServings = recipe.servings;
    }

    const currentServings = state.targetServings || recipe.servings;
    const factor = currentServings / recipe.servings;

    const head = document.createElement("div");
    head.className = "view-head";

    const titleGroup = document.createElement("div");
    const h2 = document.createElement("h2");
    h2.textContent = recipe.title;
    titleGroup.appendChild(h2);
    if (recipe.tags && recipe.tags.length > 0) {
      const tagsLine = document.createElement("div");
      tagsLine.className = "recipe-tags-line";
      tagsLine.textContent = recipe.tags.join(" · ");
      titleGroup.appendChild(tagsLine);
    }

    const actions = document.createElement("div");
    actions.className = "btn-row";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary";
    editBtn.textContent = "Editar";
    editBtn.addEventListener("click", function () {
      openEditor(recipe);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "Excluir";
    delBtn.addEventListener("click", function () {
      const idx = state.recipes.findIndex((r) => r.id === recipe.id);
      if (idx !== -1) {
        state.recipes.splice(idx, 1);
        state.selectedId = state.recipes[0] ? state.recipes[0].id : null;
        state.targetServings = state.recipes[0] ? state.recipes[0].servings : null;
        saveRecipes();
        renderTags();
        renderList();
        renderView();
      }
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    head.appendChild(titleGroup);
    head.appendChild(actions);

    const metaRow = document.createElement("div");
    metaRow.className = "meta-row";
    const metaText = document.createElement("span");
    metaText.textContent = "Tempo: " + (recipe.prepMinutes || 0) + " min";
    metaRow.appendChild(metaText);

    const scaler = document.createElement("div");
    scaler.className = "scaler";
    const scLabel = document.createElement("span");
    scLabel.textContent = "Porções: ";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "btn-icon";
    minus.textContent = "-";
    minus.addEventListener("click", function () {
      state.targetServings = Math.max(1, currentServings - 1);
      renderView();
    });
    const count = document.createElement("strong");
    count.textContent = String(currentServings);
    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "btn-icon";
    plus.textContent = "+";
    plus.addEventListener("click", function () {
      state.targetServings = Math.min(200, currentServings + 1);
      renderView();
    });
    scaler.appendChild(scLabel);
    scaler.appendChild(minus);
    scaler.appendChild(count);
    scaler.appendChild(plus);
    metaRow.appendChild(scaler);

    const ingSection = document.createElement("section");
    ingSection.className = "recipe-block";
    const ingTitle = document.createElement("h3");
    ingTitle.textContent = "Ingredientes";
    const ingList = document.createElement("ul");
    ingList.className = "ingredient-list";
    for (let i = 0; i < recipe.ingredients.length; i += 1) {
      const scaled = window.KitchenFractions.scaleIngredient(recipe.ingredients[i], factor);
      const li = document.createElement("li");
      const parts = [scaled.amountText, scaled.unit, scaled.name].filter(Boolean);
      li.textContent = parts.join(" ");
      ingList.appendChild(li);
    }
    ingSection.appendChild(ingTitle);
    ingSection.appendChild(ingList);

    const stepSection = document.createElement("section");
    stepSection.className = "recipe-block";
    const stepTitle = document.createElement("h3");
    stepTitle.textContent = "Modo de Preparo";
    const stepList = document.createElement("ol");
    stepList.className = "step-list";
    for (let i = 0; i < recipe.steps.length; i += 1) {
      const stepKey = recipe.id + ":" + i;
      const done = Boolean(state.checkedSteps[stepKey]);
      const li = document.createElement("li");
      li.className = done ? "step-item done" : "step-item";

      const label = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = done;
      cb.addEventListener("change", function () {
        state.checkedSteps[stepKey] = cb.checked;
        li.classList.toggle("done", cb.checked);
      });
      const text = document.createElement("span");
      text.textContent = recipe.steps[i];

      label.appendChild(cb);
      label.appendChild(text);
      li.appendChild(label);
      stepList.appendChild(li);
    }
    stepSection.appendChild(stepTitle);
    stepSection.appendChild(stepList);

    const spread = document.createElement("div");
    spread.className = "recipe-spread";
    spread.appendChild(ingSection);
    spread.appendChild(stepSection);

    els.recipeView.replaceChildren(head, metaRow, spread);
  }

  function renderTimers(timers) {
    if (timers.length === 0) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "Nenhum timer ativo.";
      els.timersList.replaceChildren(p);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < timers.length; i += 1) {
      const t = timers[i];
      const card = document.createElement("div");
      card.className = t.done ? "timer-card done" : "timer-card";

      const info = document.createElement("div");
      const lbl = document.createElement("strong");
      lbl.textContent = t.label;
      const clock = document.createElement("span");
      clock.className = "timer-clock";
      clock.textContent = window.KitchenTimers.formatSeconds(t.remaining);
      info.appendChild(lbl);
      info.appendChild(clock);

      const btns = document.createElement("div");
      btns.className = "btn-row";
      const tog = document.createElement("button");
      tog.type = "button";
      tog.className = "btn btn-secondary";
      tog.textContent = t.running ? "Pausar" : "Iniciar";
      tog.addEventListener("click", function () {
        timerManager.toggle(t.id);
      });
      const rst = document.createElement("button");
      rst.type = "button";
      rst.className = "btn btn-secondary";
      rst.textContent = "Zerar";
      rst.addEventListener("click", function () {
        timerManager.reset(t.id);
      });
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-danger";
      rm.textContent = "X";
      rm.addEventListener("click", function () {
        timerManager.remove(t.id);
      });

      btns.appendChild(tog);
      btns.appendChild(rst);
      btns.appendChild(rm);
      card.appendChild(info);
      card.appendChild(btns);
      frag.appendChild(card);
    }
    els.timersList.replaceChildren(frag);
  }

  function populateConverter() {
    const items = window.KitchenFractions.CONVERSIONS;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < items.length; i += 1) {
      const opt = document.createElement("option");
      opt.value = items[i].item;
      opt.textContent = items[i].item;
      frag.appendChild(opt);
    }
    els.convItem.replaceChildren(frag);
    updateConverter();
  }

  function updateConverter() {
    const res = window.KitchenFractions.convertMeasure(
      els.convItem.value,
      els.convUnit.value,
      Number(els.convAmount.value)
    );
    if (!res) {
      els.convOutput.textContent = "-";
      return;
    }
    const fmt = window.KitchenFractions.formatQuantity;
    els.convOutput.textContent =
      res.grams + " g  |  " +
      fmt(res.cups) + " xíc  |  " +
      fmt(res.tbsp) + " c.s.  |  " +
      fmt(res.tsp) + " c.c.";
  }

  function openEditor(recipe) {
    state.editingId = recipe ? recipe.id : null;
    els.editorTitle.textContent = recipe ? "Editar Receita" : "Nova Receita";
    els.edTitle.value = recipe ? recipe.title : "";
    els.edServings.value = recipe ? String(recipe.servings) : "4";
    els.edPrep.value = recipe ? String(recipe.prepMinutes || 30) : "30";
    els.edTags.value = recipe ? (recipe.tags || []).join(", ") : "";
    els.edIngredients.value = recipe
      ? recipe.ingredients.map((i) => [i.amount, i.unit, i.name].filter(Boolean).join(" | ")).join("\n")
      : "";
    els.edSteps.value = recipe ? recipe.steps.join("\n") : "";
    els.editorModal.classList.remove("hidden");
  }

  function closeEditor() {
    els.editorModal.classList.add("hidden");
  }

  function saveEditor() {
    const title = els.edTitle.value.trim();
    if (!title) return;

    const servings = Math.max(1, Math.round(Number(els.edServings.value) || 4));
    const prepMinutes = Math.max(1, Math.round(Number(els.edPrep.value) || 30));
    const tags = els.edTags.value
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const ingredients = els.edIngredients.value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split("|").map((p) => p.trim());
        if (parts.length >= 3) {
          return { amount: Number(parts[0].replace(",", ".")) || 0, unit: parts[1], name: parts.slice(2).join(" ") };
        }
        if (parts.length === 2) {
          return { amount: Number(parts[0].replace(",", ".")) || 0, unit: "", name: parts[1] };
        }
        return { amount: 0, unit: "", name: parts[0] };
      });

    const steps = els.edSteps.value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const id = state.editingId || "rec-" + Date.now();
    const record = { id, title, servings, prepMinutes, tags, ingredients, steps };
    const idx = state.recipes.findIndex((r) => r.id === id);
    if (idx !== -1) {
      state.recipes[idx] = record;
    } else {
      state.recipes.unshift(record);
    }

    state.selectedId = id;
    state.targetServings = servings;
    saveRecipes();
    closeEditor();
    renderTags();
    renderList();
    renderView();
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state.recipes, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "caderno-receitas-backup.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function importJson(file) {
    if (!file || file.size > MAX_IMPORT_BYTES) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data) || !data.every(isValidRecipe)) return;
        state.recipes = data;
        state.selectedId = data[0] ? data[0].id : null;
        state.targetServings = data[0] ? data[0].servings : null;
        saveRecipes();
        renderTags();
        renderList();
        renderView();
      } catch (_) {
        // Ignora arquivo JSON invalido.
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", function () {
      state.search = els.searchInput.value;
      renderList();
    });

    els.newRecipeBtn.addEventListener("click", function () {
      openEditor(null);
    });

    els.edSaveBtn.addEventListener("click", saveEditor);
    els.edCancelBtn.addEventListener("click", closeEditor);

    els.kitchenToggleBtn.addEventListener("click", function () {
      state.kitchenMode = !state.kitchenMode;
      document.body.classList.toggle("kitchen-mode", state.kitchenMode);
      els.kitchenToggleBtn.textContent = state.kitchenMode ? "Sair do Modo Cozinha" : "Modo Cozinha";
    });

    els.convItem.addEventListener("change", updateConverter);
    els.convUnit.addEventListener("change", updateConverter);
    els.convAmount.addEventListener("input", updateConverter);

    els.timerAddBtn.addEventListener("click", function () {
      const minutes = Number(els.timerMinutes.value);
      if (!Number.isFinite(minutes) || minutes <= 0) return;
      timerManager.add(els.timerLabel.value || "Timer", minutes * 60);
      els.timerLabel.value = "";
    });

    els.exportBtn.addEventListener("click", exportJson);
    els.importInput.addEventListener("change", function () {
      const file = els.importInput.files && els.importInput.files[0];
      if (file) importJson(file);
      els.importInput.value = "";
    });
  }

  loadRecipes();
  state.selectedId = state.recipes[0] ? state.recipes[0].id : null;
  state.targetServings = state.recipes[0] ? state.recipes[0].servings : null;
  bindEvents();
  populateConverter();
  renderTags();
  renderList();
  renderView();
  renderTimers([]);
})();
