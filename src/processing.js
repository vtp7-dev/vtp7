/*
 * dev log 1
 * ON LOAD: HTML IS EMPTY
 * it should load response stack or prompt stack into memory
 * find correct word
 * insert word into prompt
 *
 * ON CLICK:
 * push response onto local stack
 * async: push response to stack on db
 * pick next word
 *
 * OPTIONAL:
 * wait until db definitely received our response?
 * for now i don't worry about this
 *
 */

/*
 * dev log 2
 * need some way to generate words and defs (externally?)
 * json parser needed
 * decide on format
 */


const form = document.getElementById("answer-form");
const box = document.getElementById("answer");
const prompt = document.getElementById("prompt");
const result = document.getElementById("result");

// NEW SYSTEM

import {prompts, defs, rawDefs, initLocalDb} from "./io/localDb.js";

//const prompts = ["1", "2", "3", "4"];
// this must be cleaned before hand
//const defs = [["one", "1"], ["two", "2"], ["three", "3"], ["four", "4"]];

let usedTypo = false;
let currentID = -1;
let lastTime;

// algorithm system

import {RandomSelection, SpacedRepetition, ResultType, Response} from "./promptAlgorithm.js";

let algorithm;

document.addEventListener("DOMContentLoaded", () => {
    init();
});

// when you click the button
form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const answer = data.get("answer");

    processResponse(answer)
});

async function init() {
    // load db and construct word order
    await initLocalDb();
    algorithm = new SpacedRepetition(prompts.length, []);
    lastTime = Date.now();
    displayNextPrompt();
}

// ...
function processResponse(answer) {
    answer = cleanResponse(answer);
    let type = getType(answer);
    displayCorrectness(type);
    if (type !== ResultType.TYPO) {
        //append to stack (correct, time, prompt[id])
        displayNextPrompt(type);
        usedTypo = false;
    } else {
        usedTypo = true;
    }
};

function getType(answer) {
    if (getCurrentDefs().includes(answer)) {
        return ResultType.CORRECT;
    }
    if (!usedTypo) {
        for (const def of getCurrentDefs()) {
            let score = adaptedTypoScore(answer, def)
            let calLen = clamp(def.length / 2 - 0.5, 0.5, 4)
            if (score <= calLen) {
                return ResultType.TYPO;
            }
        }
    }
    return ResultType.WRONG;
}

// Sourced from original VTP6
// credits to https://stackoverflow.com/a/11958496 by James Westgate
// adapted to lower cost of swapping
function adaptedTypoScore(s, t) {
    const n = s.length;
    const m = t.length;

    if (n === 0) return m;
    if (m === 0) return n;

    const d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

    for (let i = 0; i <= n; i++) d[i][0] = i;
    for (let j = 0; j <= m; j++) d[0][j] = j;

    for (let i = 1; i <= n; i++) {
        const s_i = s[i - 1];

        for (let j = 1; j <= m; j++) {
            const t_j = t[j - 1];
            const subCost = s_i === t_j ? 0 : 1;

            let best = Math.min(
                d[i - 1][j] + 1,
                d[i][j - 1] + 1,
                d[i - 1][j - 1] + subCost
            );

            if (
                i > 1 &&
                j > 1 &&
                s[i - 1] === t[j - 2] &&
                s[i - 2] === t[j - 1]
            ) {
                best = Math.min(best, d[i - 2][j - 2] + 0.5);
            }

            d[i][j] = best;
        }
    }

    return d[n][m];
}

// strip response of anything that isnt a letter or number
function cleanResponse(answer) {
    return answer.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

// chooses next prompt
function displayNextPrompt(type) {
    currentID = algorithm.nextPrompt(
        new Response(type, lastTime - Date.now(), currentID)
    );
    prompt.textContent = prompts[currentID];
    box.value = "";
}

// ...
function displayCorrectness(type) {
    switch (type) {
        case ResultType.CORRECT:
            result.textContent = "Correct!";
            result.dataset.type = "correct";
            break;
        case ResultType.WRONG:
            result.textContent = "Incorrect, correct="
                +getCurrentDefsFormatted();
            result.dataset.type = "wrong";
            break;
        case ResultType.TYPO:
            result.textContent = "Typo. Try again.";
            result.dataset.type = "typo";
            break;
    }
}

function getCurrentDefs() {
    return defs[currentID];
}

function getCurrentDefsFormatted() {
    return rawDefs[currentID]
        .join(", ");
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

