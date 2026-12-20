import assert from "node:assert/strict";
import { TicTacToe } from "./tictactoe/TicTacToe.ts";

const app = new TicTacToe();
assert.equal(app.status(), "READY");
console.log("TicTacToe sample checks passed.");
