import assert from "node:assert/strict";
import { SnakeAndLadderGame } from "./snakeandladdergame/SnakeAndLadderGame.ts";

const app = new SnakeAndLadderGame();
assert.equal(app.status(), "READY");
console.log("SnakeAndLadderGame sample checks passed.");
