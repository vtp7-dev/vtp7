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

/*
 * dev log 3
 * performance on the inefficient algorithm is ok
 *  - it recomputes the order fully
 *    every time you respond
 *  - still takes 5-15ms on my really old CPU
 *    per response, after adding 6000 responses
 *    to the stack.
 *  - control tests takes 0-1ms per response
 *    when responseStack is (near) empty
 *
 * based off this, i will try to move towards
 * only computing new part of order, instead of
 * recomputing it every time
 */

/*
 * dev log 3.5
 * new fast version has been implemented
 * its really fast
 * all 6000 responses processed <1 sec
 * takes 0-1ms per response
 */

/*
 * dev log 4
 * partially implemented the new algorithm.
 * it still takes 0-1 ms per response at 6k
 * responses.
 * it takes 9ms to rebuild from stack,
 * which is an acceptable speed for 6k
 * responses.
 * it also preserves continuity the entire time!
 */

import {adaptedTypoScore, clamp} from "./util.js";

const form = document.getElementById("answer-form");
const box = document.getElementById("answer");
const prompt = document.getElementById("prompt");
const result = document.getElementById("result");
const info = document.getElementById("info");

// NEW SYSTEM

import {prompts, defs, rawDefs, readOuts, constants, responseStack,
    initLocalDb, saveResponseStack} from "./io/localDb.js";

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
    // and load response stack
    await initLocalDb();

    algorithm = new SpacedRepetition(prompts, responseStack, constants);
    lastTime = Date.now();
    displayNextPrompt(null);
    // debug tests
    // testFor(6000);
    // testConstants();
}

function testConstants() {
    for (let i = 0; i < 100; i++) {
        algorithm = new SpacedRepetition(prompts, [], new SpacedRepetition.AlgorithmConstants(
            3, 10, 4, i, 2, 20, 7, 604800000)
        );
        lastTime = Date.now();
        displayNextPrompt(null);
        console.log("Learning amount (i=" + i + "): " + testFor(1000));
    }
}

function testFor(g) {
    let learningCards = 0;
    let time = 0;
    for (let i = 0; i < g; i++) {
        let a = Date.now();
        if (Math.random() > 0.2) {
            processResponse(getCurrentDefs()[0]);
        } else {
            processResponse("wrong");
        }
        learningCards += algorithm.learning.length;
        time += Date.now() - a;
    }
    console.log("card before regen: " + prompt.textContent);
    console.log("average learning cards: " + learningCards / g);
    console.log("average time/res: " + time / g);
    let a = Date.now();
    algorithm.generateOrder(algorithm.responseStack);
    console.log("total regen time: " + (Date.now() - a) + "ms");
    console.log("card after regen: " + prompt.textContent);
    return learningCards / g;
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

// ...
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

// strip response of anything that isnt a letter or number
function cleanResponse(answer) {
    return answer.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

// chooses next prompt
function displayNextPrompt(type) {
    let nextPrompt = algorithm.nextPrompt(
        new Response(
            type,
            Date.now() - lastTime,
            Date.now(),
            currentID
        )
    );
    currentID = nextPrompt.id;
    lastTime = Date.now();
    prompt.textContent = prompts[currentID];
    box.value = "";
    let la = nextPrompt.learningAmount;
    if (la !== -1) {
        info.textContent = la + "/3";
    } else if (nextPrompt.isNew) {
        info.textContent = "New word!"
    } else {
        info.textContent = "";
    }
    sayPrompt();
    saveResponseStack(algorithm.responseStack);
}

// experimental read out style.
// doesn't really work
// if you don't have a german
// voice
function sayPrompt() {
    let utterance =
        new SpeechSynthesisUtterance(readOuts[currentID]);
    console.log(readOuts[currentID]);
    utterance.rate = 0.6;
    utterance.lang = "de";
    console.log(window.speechSynthesis.getVoices());
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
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

