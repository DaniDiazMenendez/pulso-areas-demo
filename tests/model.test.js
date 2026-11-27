import test from 'node:test';
import assert from 'node:assert/strict';
import { documents, architecture, newState, setRole, selectDocument, simulateReading, confirmReview } from '../model.js';

test('la revisión exige elegir un ejemplo, simular lectura y confirmar revisión humana', () => {
  let state = newState();
  assert.throws(() => simulateReading(state));
  assert.throws(() => confirmReview(state, true));
  assert.throws(() => selectDocument(state, 'no-existe'));
  state = selectDocument(state, 'alta');
  state = simulateReading(state);
  assert.throws(() => confirmReview(state, false), /revisaste/);
  state = confirmReview(state, true);
  assert.equal(state.stage, 'confirmed');
  assert.deepEqual(state.events, ['Revisión simulada: Solicitud de incorporación']);
  assert.throws(() => confirmReview(state, true));
});

test('cambiar de perfil borra el contenido anterior y TI no puede simular lectura', () => {
  let state = simulateReading(selectDocument(newState(), 'remuneracion'));
  state = setRole(state, 'it');
  assert.equal(state.documentId, null);
  assert.equal(state.stage, 'select');
  assert.throws(() => selectDocument(state, 'alta'), /no tiene acceso/);
  assert.throws(() => simulateReading(state));
  assert.throws(() => setRole(state, 'otro'));
  state = setRole(state, 'personas');
  assert.equal(state.documentId, null);
});

test('ejemplos y etapas tienen identificadores distintos y contenido legible', () => {
  for (const list of [documents, architecture]) {
    assert.equal(new Set(list.map(item => item.id)).size, list.length);
    assert.ok(list.every(item => item.title && item.id));
  }
});
