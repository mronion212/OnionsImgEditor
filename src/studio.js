// Native controls are the visible UI; the editor keeps the select values as its
// canonical inputs so the crop and export renderer do not depend on presentation.
export function setupStudio(ui, t) {
  const byId = (id) => document.getElementById(id);
  const presetOptions = byId("preset-options");
  const presetHeading = byId("active-preset-size");
  const guidelineToggle = byId("toggle-guidelines");
  const guidelines = byId("preset-guidance");
  const seasonGuidance = byId("season-guidance-note");
  const positionValue = byId("stamp-position-value");
  const textColorValue = byId("stamp-color-value");
  const badgeColorValue = byId("stamp-background-color-value");
  const colorControls = [[textColorValue, ui.stampColor], [badgeColorValue, ui.stampBackground]];
  const positionChoices = Array.from(document.querySelectorAll('input[name="label-position"]'));
  const formatChoices = Array.from(document.querySelectorAll('input[name="export-kind"]'));
  const downloadLabel = byId("download-label");
  const previewOptions = byId("preview-options");
  const stageCard = ui.stage.closest(".stage-card");
  const browse = byId("browse-image");

  function setDisclosure(trigger, content, open) {
    content.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  }
  function closePresets() {
    if (presetOptions.hidden) return;
    setDisclosure(ui.more, presetOptions, false);
    ui.more.focus({ preventScroll: true });
  }
  function relayChoice(choice, select) {
    choice.addEventListener("change", () => {
      if (!choice.checked) return;
      select.value = choice.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  function step(input, amount) {
    if (input.disabled) return;
    const min = Number(input.min);
    const max = Number(input.max);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return;
    input.value = String(Math.min(max, Math.max(min, (Number(input.value) || 0) + amount)));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function setText(node, value) {
    if (node.textContent !== value) node.textContent = value;
  }

  ui.more.addEventListener("click", () => setDisclosure(ui.more, presetOptions, presetOptions.hidden));
  guidelineToggle.addEventListener("click", () => setDisclosure(guidelineToggle, guidelines, guidelines.hidden));
  ui.more.closest(".preset-section").addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!presetOptions.hidden && (presetOptions.contains(event.target) || event.target === ui.more)) {
      event.preventDefault();
      closePresets();
    } else if (!guidelines.hidden && (guidelines.contains(event.target) || event.target === guidelineToggle)) {
      event.preventDefault();
      setDisclosure(guidelineToggle, guidelines, false);
      guidelineToggle.focus({ preventScroll: true });
    }
  });
  for (const choice of positionChoices) relayChoice(choice, ui.stampPosition);
  for (const choice of formatChoices) relayChoice(choice, ui.format);
  const openImage = () => ui.input.click();
  browse.addEventListener("click", openImage);
  byId("replace-image").addEventListener("click", openImage);
  byId("canvas-upload").addEventListener("click", openImage);
  ui.remove.addEventListener("click", () => queueMicrotask(() => browse.focus({ preventScroll: true })));
  const steps = [
    ["previous-season", ui.seasonNumber, -1], ["next-season", ui.seasonNumber, 1],
    ["zoom-out", ui.zoom, -.05], ["zoom-in", ui.zoom, .05]
  ];
  for (const [id, input, amount] of steps) byId(id).addEventListener("click", () => step(input, amount));

  return {
    closePresets,
    setPortraitLayout(ratio) { stageCard.classList.toggle("portrait-stage", ratio <= .68); },
    syncPreset(preset, label, showPreviewOptions) {
      setText(ui.presetName, label);
      const iconClass = "preset-mini " + preset.shape;
      if (ui.presetIcon.className !== iconClass) ui.presetIcon.className = iconClass;
      setText(presetHeading, `${preset.width} × ${preset.height} px`);
      previewOptions.hidden = !showPreviewOptions;
      seasonGuidance.hidden = preset.id !== "season-poster";
    },
    syncSeason() {
      const current = ui.stampPosition.value;
      for (const choice of positionChoices) choice.checked = current === choice.value;
      setText(positionValue, t("position_" + current.replaceAll("-", "_")));
      for (const [node, input] of colorControls) setText(node, input.value.toUpperCase());
      ui.stampBackground.disabled = ui.stampTransparent.checked;
    },
    syncFormat(label) {
      for (const choice of formatChoices) {
        choice.checked = choice.value === ui.format.value;
        choice.disabled = ui.format.querySelector(`option[value="${choice.value}"]`).disabled;
      }
      setText(downloadLabel, label);
    }
  };
}
