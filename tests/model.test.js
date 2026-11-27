import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, architecture, newState, switchRole, canViewCase, readWithAI, confirmReview, requestAccess, decideRequest, readWorkWithAI, confirmWorkReview } from '../model.js';

test('la lectura es simulada y la revisión exige confirmación humana', () => {
  let state = newState();
  assert.throws(() => confirmReview(state, 'PER-101', true), /Primero/);
  state = readWithAI(state, 'PER-101');
  assert.equal(state.caseStates['PER-101'], 'review');
  assert.throws(() => readWithAI(state, 'PER-101'), /ya se realizó/);
  assert.throws(() => confirmReview(state, 'PER-101', false), /Confirmá/);
  state = confirmReview(state, 'PER-101', true);
  assert.equal(state.caseStates['PER-101'], 'completed');
  assert.equal(state.events[0].action, 'Revisión confirmada');
  assert.throws(() => readWithAI(switchRole(state, 'it'), 'PER-102'), /perfil/);
});

test('TI solicita acceso, Personas lo aprueba y revoca para un solo caso', () => {
  let state = switchRole(newState(), 'it');
  assert.equal(canViewCase(state, 'PER-101'), false);
  assert.throws(() => requestAccess(state, 'PER-101', ''), /motivo/);
  state = requestAccess(state, 'PER-101', 'Soporte de incidencia');
  assert.equal(canViewCase(state, 'PER-101'), false);
  assert.throws(() => requestAccess(state, 'PER-101', 'Validación técnica'), /Ya existe/);
  assert.throws(() => decideRequest(state, 'ACC-001', 'approved'), /perfil/);
  state = switchRole(state, 'personas');
  state = decideRequest(state, 'ACC-001', 'approved');
  state = switchRole(state, 'it');
  assert.equal(canViewCase(state, 'PER-101'), true);
  assert.equal(canViewCase(state, 'PER-102'), false);
  state = switchRole(state, 'personas');
  state = decideRequest(state, 'ACC-001', 'revoked');
  state = switchRole(state, 'it');
  assert.equal(canViewCase(state, 'PER-101'), false);
  assert.equal(state.events[0].action, 'Acceso revocado');
  state = requestAccess(state, 'PER-101', 'Validación técnica');
  assert.equal(state.requests[0].id, 'ACC-002');
});

test('una solicitud rechazada no habilita acceso y no acepta decisiones repetidas', () => {
  let state = requestAccess(switchRole(newState(), 'it'), 'PER-102', 'Validación técnica');
  state = decideRequest(switchRole(state, 'personas'), 'ACC-001', 'denied');
  assert.throws(() => decideRequest(state, 'ACC-001', 'approved'), /cambió/);
  assert.equal(canViewCase(switchRole(state, 'it'), 'PER-102'), false);
});

test('cada área tiene una lectura simulada y una revisión independientes', () => {
  let state = newState();
  assert.throws(() => confirmWorkReview(state, 'OP-201', true), /Primero/);
  state = readWorkWithAI(state, 'OP-201');
  assert.equal(state.operationStates['OP-201'], 'review');
  assert.equal(state.operationStates['CO-201'], 'pending');
  assert.throws(() => confirmWorkReview(state, 'OP-201', false), /Confirmá/);
  state = confirmWorkReview(state, 'OP-201', true);
  assert.equal(state.operationStates['OP-201'], 'completed');
  assert.equal(state.events[0].subject, 'OP-201');
  assert.throws(() => readWorkWithAI(state, 'OP-201'), /ya se realizó/);
  assert.throws(() => readWorkWithAI(state, 'inexistente'), /no existe/);
  state = readWorkWithAI(state, 'CO-201');
  assert.equal(state.operationStates['CO-201'], 'review');
  assert.throws(() => canViewCase(state, 'inexistente'), /no existe/);
  for (const list of [cases, architecture]) assert.equal(new Set(list.map(item => item.id)).size, list.length);
});
