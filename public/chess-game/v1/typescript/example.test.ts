import assert from "node:assert/strict";
import { ChessGame } from "./chessgame/ChessGame.ts";

const app = new ChessGame();
assert.equal(app.status(), "READY");
console.log("ChessGame sample checks passed.");
