import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addCard, createDefaultState, moveCard } from '../js/domain/board-service.js';
import {
  STORAGE_KEY,
  exportBackupJSON,
  isValidState,
  loadState,
  parseAndValidateBackup,
  saveState,
} from '../js/domain/storage-service.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
}

describe('storage-service', () => {
  it('retorna o quadro inicial quando ainda não há dados salvos', () => {
    const storage = createMemoryStorage();
    const result = loadState(storage, STORAGE_KEY);

    assert.equal(result.ok, true);
    assert.equal(result.recovered, false);
    assert.equal(result.error, null);
    assert.equal(result.state.boards[0].columns.length, 3);
  });

  it('salva e restaura o estado completo entre sessões', () => {
    const storage = createMemoryStorage();
    const initial = createDefaultState();
    const created = addCard(initial, {
      title: 'Publicar página',
      dueDate: '2026-12-01',
    });
    const moved = moveCard(created.state, created.card.id, 'col-doing');

    const saved = saveState(storage, STORAGE_KEY, moved.state);
    assert.equal(saved.ok, true);
    assert.equal(saved.error, null);

    const loaded = loadState(storage, STORAGE_KEY);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.recovered, false);
    assert.equal(loaded.state.boards[0].cards.length, 1);
    assert.equal(loaded.state.boards[0].cards[0].columnId, 'col-doing');
    assert.equal(loaded.state.boards[0].cards[0].title, 'Publicar página');
  });

  it('recupera com quadro padrão e aviso quando JSON está corrompido ou inválido', () => {
    const corruptedStorage = createMemoryStorage({
      [STORAGE_KEY]: '{json-invalido',
    });
    const corruptedResult = loadState(corruptedStorage, STORAGE_KEY);
    assert.equal(corruptedResult.ok, false);
    assert.equal(corruptedResult.recovered, true);
    assert.match(corruptedResult.error, /corrompidos/i);
    assert.equal(corruptedResult.state.boards[0].columns.length, 3);

    const invalidShapeStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 1, activeBoardId: 'x', boards: [] }),
    });
    const invalidResult = loadState(invalidShapeStorage, STORAGE_KEY);
    assert.equal(invalidResult.ok, false);
    assert.equal(invalidResult.recovered, true);
    assert.equal(isValidState(invalidResult.state), true);
  });

  it('trata falhas de leitura e gravação no armazenamento sem quebrar a aplicação', () => {
    const failingStorage = {
      getItem() {
        throw new Error('SecurityError');
      },
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };

    const loadRes = loadState(failingStorage, STORAGE_KEY);
    assert.equal(loadRes.ok, false);
    assert.equal(loadRes.recovered, false);
    assert.match(loadRes.error, /bloqueado/i);

    const saveRes = saveState(failingStorage, STORAGE_KEY, createDefaultState());
    assert.equal(saveRes.ok, false);
    assert.match(saveRes.error, /não foi possível salvar/i);
  });

  it('normaliza cartões legados sem descrição/etiquetas e persiste etiquetas corretamente', () => {
    const legacyState = {
      version: 1,
      activeBoardId: 'board-1',
      boards: [
        {
          id: 'board-1',
          name: 'Meu Quadro',
          columns: [{ id: 'col-todo', name: 'A fazer' }],
          cards: [
            {
              id: 'card-legacy',
              columnId: 'col-todo',
              title: 'Cartão antigo',
              dueDate: null,
            },
          ],
        },
      ],
    };

    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify(legacyState),
    });

    const loaded = loadState(storage, STORAGE_KEY);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.state.boards[0].cards[0].description, '');
    assert.equal(loaded.state.boards[0].cards[0].color, null);
    assert.deepEqual(loaded.state.boards[0].cards[0].tags, []);
  });

  it('exporta e valida cópia de segurança JSON recusando arquivos inválidos', () => {
    let state = createDefaultState();
    state = addCard(state, { title: 'Tarefa backup', color: 'purple' }).state;

    const exported = exportBackupJSON(state);
    assert.equal(exported.ok, true);

    const parsed = parseAndValidateBackup(exported.json);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.state.boards[0].cards[0].title, 'Tarefa backup');
    assert.equal(parsed.state.boards[0].cards[0].color, 'purple');

    assert.equal(parseAndValidateBackup('{invalido').ok, false);
    assert.equal(
      parseAndValidateBackup(JSON.stringify({ version: 1, boards: [] })).ok,
      false,
    );

    const invalidColorBackup = JSON.parse(exported.json);
    invalidColorBackup.boards[0].cards[0].color = 'cor-invalida';
    assert.equal(
      parseAndValidateBackup(JSON.stringify(invalidColorBackup)).ok,
      false,
    );
  });
});
