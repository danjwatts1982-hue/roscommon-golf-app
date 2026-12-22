import {cleanFirstPuttFt, cleanPuttDistancesFt, firstPuttFtFromMetres, firstPuttMetres} from './round.js?v=ux-r451268r1';
import {firstPuttLength, isPuttBound, presetPuttLength} from './story-facts.js?v=ux-r451268r1';
import {esc, icon, plural} from './ui.js?v=ux-r451268r1';

// The parent owns the count, the score and the actual save. Only a live green can offer it here.
export function openPuttLengths({root, draft, unit = 'yd', onDone, onSave, saveButton, breakdown}) {
  const count = draft?.putts;
  if (!root?.isConnected || !Number.isInteger(count) || count < 1) return null;
  const existing = root.querySelector('dialog.pl-dialog[open]');
  if (existing) return existing;
  const trigger = root.contains(document.activeElement) ? document.activeElement : root.querySelector('[data-act="putt-lengths"]');
  const metric = unit === 'm', suffix = metric ? 'm' : 'ft', units = metric ? 'metres' : 'feet';
  const min = metric ? .5 : 1, max = metric ? 30 : 99, step = min;
  const first = cleanFirstPuttFt(draft.firstPuttFt);
  const trail = cleanPuttDistancesFt(draft.puttDistancesFt, count);
  const values = Array.from({length:Math.min(count, 6)}, (_, i) => (i === 0 ? first : null) ?? trail?.[i] ?? null);
  const original = values.slice();
  // GPS and pin estimates belong on the map. Only distances entered by the golfer belong in the rows.
  const liveSave = typeof onSave === 'function' && (saveButton || root.querySelector('[data-act="save"].pt-ready:enabled'));
  let editedFirst = false, editor = null, listTop = 0;
  const dialog = document.createElement('dialog');
  dialog.className = 'pl-dialog';
  dialog.setAttribute('aria-labelledby', 'pl-heading');
  dialog.setAttribute('aria-describedby', 'pl-hint');
  const find = selector => dialog.querySelector(selector);
  const label = v => v + ' ' + suffix;
  const feetOf = (i, v) => {
    const feet = metric ? firstPuttFtFromMetres(v) : cleanFirstPuttFt(v);
    // Older trails used exact thresholds for "3+ m" etc. Match the green editor's encoding.
    return i > 0 && isPuttBound(feet, i) ? Math.round(feet * 10 + 1) / 10 : feet;
  };
  const display = i => {
    const feet = values[i];
    if (feet == null) return 'Optional';
    if ((!i && !editedFirst && first === null) || (i && (isPuttBound(feet, i) || feet === 1.5))) {
      return presetPuttLength(feet, unit, i);
    }
    return firstPuttLength(feet, unit);
  };
  function presets(i, custom = false) {
    const choices = metric ? (i ? [.5, 1, 2, 3] : [1, 2, 4, 6]) : (i ? [1, 3, 6, 9] : [3, 6, 12, 20]);
    const n = i + 1;
    return '<div class="pl-presets" role="group" aria-label="Putt ' + n + ' length">' +
      choices.map(v => '<button type="button" data-pl-preset="' + n + ':' + v + '" aria-pressed="' +
        (values[i] === feetOf(i, v)) + '">' + label(v) + '</button>').join('') +
      (custom ? '<button type="button" data-pl-clear>Clear</button>' :
        '<button type="button" data-pl-other="' + n + '" aria-label="Other length for putt ' + n + '">Other</button>') + '</div>';
  }
  function header(title, detail) {
    const heading = '<h2 id="pl-heading" tabindex="-1" autofocus>' + title + '</h2>';
    if (detail) return '<div class="pl-head"><div>' + heading + '<p id="pl-hint">' + esc(detail) + '</p></div>' +
      '<button type="button" data-pl-return>' + icon('edit') + 'Edit count</button></div>';
    const closeLabel = editor === null ? 'Cancel without applying lengths' : 'Back to putt lengths without applying this entry';
    return '<div class="pl-head">' + heading + '<button type="button" data-pl-close aria-label="' +
      closeLabel + '">' + icon('close') + '</button></div>';
  }
  function list() {
    editor = null;
    const detail = liveSave && (breakdown || root.querySelector('[data-breakdown]')?.textContent || plural(count, 'putt'));
    const hint = liveSave ? (count > 6 ? '<p class="pl-limit">Lengths for the first six putts</p>' : '') :
      '<p id="pl-hint">' + (count > 6 ? 'Enter distances for the first six putts.' : 'Enter distances you know.') +
      ' Your total stays at ' + plural(count, 'putt') + '.</p>';
    dialog.classList.toggle('pl-live', !!liveSave);
    dialog.innerHTML = header('Putt lengths', detail) +
      '<div class="pl-scroll">' + hint +
      values.map((v, i) => '<div class="pl-putt-row"><div class="pl-caption">Putt ' + (i + 1) +
        '<span data-pl-value="' + (i + 1) + '" aria-live="polite"' + (v != null ? ' data-entered' : '') + '>' +
        esc(display(i)) + '</span></div>' + presets(i) + '</div>').join('') +
      '</div><div class="pl-foot">' + (liveSave ? '<button type="button" data-pl-save data-apply-score></button>' :
        '<button type="button" data-pl-done>Done</button>') + '</div>';
    if (liveSave) {
      // Reuse the score, points and destination exactly as presented by the live green, including round review.
      const save = find('[data-pl-save]');
      for (const child of liveSave.childNodes) save.append(child.cloneNode(true));
      if (liveSave.hasAttribute('aria-label')) save.setAttribute('aria-label', liveSave.getAttribute('aria-label'));
    }
    find('.pl-scroll').scrollTop = listTop;
  }
  function custom(i) {
    listTop = find('.pl-scroll').scrollTop;
    editor = i;
    dialog.classList.remove('pl-live');
    const n = i + 1;
    const value = values[i] === null ? '' : Math.max(min, metric ? firstPuttMetres(values[i]) : Math.round(values[i]));
    dialog.innerHTML = header('Putt ' + n + ' length') +
      '<div class="pl-scroll"><p id="pl-hint">Choose a distance or enter your own in ' + units + '.</p>' + presets(i, true) +
      '<div class="pl-number"><button type="button" data-pl-step="-1" aria-label="Decrease length">' + icon('minus') + '</button>' +
      '<input type="number" data-pl-input inputmode="' + (metric ? 'decimal' : 'numeric') + '" min="' + min +
      '" max="' + max + '" step="' + step + '" required value="' + value + '" aria-label="Putt length in ' + units +
      '" aria-describedby="pl-error">' + suffix +
      '<button type="button" data-pl-step="1" aria-label="Increase length">' + icon('plus') + '</button></div>' +
      '<p id="pl-error" role="alert" hidden>' + (metric ? 'Use 0.5 to 30 metres in half-metre steps.' : 'Use 1 to 99 whole feet.') +
      '</p></div><div class="pl-foot"><button type="button" data-pl-back>Back</button>' +
      '<button type="button" data-pl-use>Use length</button></div>';
    find('#pl-heading').focus({preventScroll:true});
  }
  function returnToList() {
    const number = editor + 1;
    list();
    find('[data-pl-other="' + number + '"]').focus({preventScroll:true});
  }
  function setValue(i, feet) {
    if (i === 0) editedFirst = true;
    values[i] = feet;
    if (editor !== null) { returnToList(); return; }
    const text = find('[data-pl-value="' + (i + 1) + '"]');
    text.textContent = display(i);
    text.toggleAttribute('data-entered', feet != null);
    for (const b of text.closest('.pl-putt-row').querySelectorAll('[data-pl-preset]')) {
      b.setAttribute('aria-pressed', String(feet === feetOf(i, Number(b.dataset.plPreset.split(':')[1]))));
    }
  }
  function useCustom() {
    const field = find('[data-pl-input]');
    if (!field.checkValidity()) {
      find('#pl-error').hidden = false;
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    // Merely visiting Other must not round a legacy value or convert an estimate.
    if (field.value === field.defaultValue) returnToList();
    else setValue(editor, feetOf(editor, field.valueAsNumber));
  }
  function finish(save = false) {
    if (draft.putts !== count) { dialog.close(); return; }
    if (editedFirst) {
      draft.firstPuttFt = values[0];
      draft.paces = null;
    }
    if (editedFirst || values.some((v, i) => v !== original[i])) {
      draft.puttDistancesFt = cleanPuttDistancesFt(values, count);
    }
    dialog.close();
    onDone?.();
    if (save && liveSave?.isConnected && !liveSave.disabled) onSave();
  }
  // A nested numeric entry is unconfirmed until Use length. Back from the live list keeps the
  // selected lengths in the parent draft. Card edits still require an explicit Done.
  dialog.puttBack = () => {
    if (!dialog.open) return;
    if (editor !== null) returnToList();
    else if (liveSave) finish();
    else dialog.close();
  };
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dialog.puttBack();
  });
  dialog.addEventListener('click', event => {
    event.stopPropagation();
    const button = event.target.closest('button');
    if (!button || !dialog.open) return;
    const data = button.dataset;
    if ('plClose' in data || 'plReturn' in data || 'plBack' in data) dialog.puttBack();
    else if ('plSave' in data) finish(true);
    else if ('plDone' in data) finish();
    else if ('plOther' in data) custom(Number(data.plOther) - 1);
    else if ('plClear' in data) setValue(editor, null);
    else if ('plUse' in data) useCustom();
    else if ('plPreset' in data) {
      const [n, v] = data.plPreset.split(':').map(Number), i = n - 1;
      const feet = feetOf(i, v);
      setValue(i, editor === null && values[i] === feet ? null : feet);
    } else if ('plStep' in data) {
      const field = find('[data-pl-input]');
      const value = Math.round((field.valueAsNumber || 0) / step) * step + step * Number(data.plStep);
      field.value = Math.max(min, Math.min(max, value));
      field.dispatchEvent(new Event('input'));
    }
  });
  dialog.addEventListener('input', event => {
    event.stopPropagation();
    find('#pl-error').hidden = true;
    event.target.removeAttribute('aria-invalid');
    for (const b of dialog.querySelectorAll('[data-pl-preset]')) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.plPreset.split(':')[1]) === event.target.valueAsNumber));
    }
  });
  // Keep the parent sheet open while the dialog owns keyboard focus.
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      if (!event.repeat) dialog.puttBack();
    } else if (event.key === 'Enter' && event.target.matches('[data-pl-input]') && !event.isComposing) {
      event.preventDefault();
      useCustom();
    }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (trigger?.isConnected && !document.querySelector('dialog[open]') &&
        (document.activeElement === document.body || document.activeElement === root)) trigger.focus({preventScroll:true});
  }, {once:true});
  list();
  root.append(dialog);
  dialog.showModal();
  return dialog;
}
