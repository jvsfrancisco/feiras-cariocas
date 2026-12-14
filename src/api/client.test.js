import test from "node:test";
import assert from "node:assert/strict";
import { ErroCaptcha, erroDeLogin, resultadoDeExcecao } from "./client.js";

test("só recusa de captcha vira ErroCaptcha", () => {
  assert.ok(erroDeLogin(400, { error_code: "captcha_failed" }) instanceof ErroCaptcha);
  assert.ok(!(erroDeLogin(422, { error_code: "anonymous_provider_disabled" }) instanceof ErroCaptcha));
  assert.ok(!(erroDeLogin(401, null) instanceof ErroCaptcha));
});

test("erro do servidor não vira sem conexão", () => {
  assert.equal(resultadoDeExcecao(new Error("x")).codigo, "servidor");
  assert.equal(resultadoDeExcecao(new TypeError("fetch failed")).codigo, "sem_conexao");
});
