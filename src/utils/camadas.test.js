import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarCamadas } from './camadas.js';

// Histórico de mentira: `go` só chega no próximo ciclo, como no navegador.
function criarJanela() {
  const pilha = [null];
  let posicao = 0;
  let ouvinte = null;
  const janela = {
    setTimeout: (fn) => setTimeout(fn, 0),
    addEventListener: (_, fn) => { ouvinte = fn; },
    history: {
      get state() { return pilha[posicao]; },
      pushState: (estado) => { pilha.splice(++posicao, Infinity, estado); },
      go: (n) => setTimeout(() => { posicao += n; ouvinte({ state: pilha[posicao] }); }, 0),
    },
    get posicao() { return posicao; },
  };
  return janela;
}
const esperar = () => new Promise((r) => setTimeout(r, 10));

function montar() {
  const janela = criarJanela();
  const abrir = criarCamadas(janela);
  const fechadas = [];
  const camada = (nome) => {
    const sair = abrir(() => { fechadas.push(nome); sair(); });
    return sair;
  };
  return { janela, camada, fechadas };
}

test('voltar fecha só a camada de cima', async () => {
  const { janela, camada, fechadas } = montar();
  camada('folha');
  await esperar();
  camada('foto');
  await esperar();
  assert.equal(janela.posicao, 2);
  janela.history.go(-1);
  await esperar();
  assert.deepEqual(fechadas, ['foto']);
  assert.equal(janela.posicao, 1);
  janela.history.go(-1);
  await esperar();
  assert.deepEqual(fechadas, ['foto', 'folha']);
  assert.equal(janela.posicao, 0);
});

test('fechar pelo X devolve a entrada sem fechar as outras', async () => {
  const { janela, camada, fechadas } = montar();
  camada('folha');
  await esperar();
  const sairFoto = camada('foto');
  await esperar();
  sairFoto();
  await esperar();
  assert.equal(janela.posicao, 1);
  assert.deepEqual(fechadas, []);
});

test('trocar de camada no mesmo ciclo não mexe no histórico', async () => {
  const { janela, camada } = montar();
  const sair = camada('folha');
  await esperar();
  sair();
  camada('cartão');
  await esperar();
  assert.equal(janela.posicao, 1);
});

test('abrir enquanto o histórico ainda volta empilha depois', async () => {
  const { janela, camada, fechadas } = montar();
  const sair = camada('folha');
  await esperar();
  sair();
  await new Promise((r) => setTimeout(r, 0));
  camada('janela');
  await esperar();
  assert.equal(janela.posicao, 1);
  assert.deepEqual(fechadas, []);
});
