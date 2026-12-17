/*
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
* */


const form = document.getElementById("answer-form");
const prompt = document.getElementById("prompt");
const result = document.getElementById("result");
const words = ["1", "2", "3", "4"];
const defs = ["a", "b", "c", "d"];
let usedTypo = false;
let currentID = -1;

const ResultType = Object.freeze({
    CORRECT: "correct",
    WRONG: "wrong",
    TYPO: "typo"
});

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

function init() {
    // load db and construct word order
    displayNextPrompt();
}

// ...
function processResponse(answer) {
    answer = cleanResponse(answer);
    let type = getType(answer);
    displayCorrectness(type);
    if (type !== ResultType.TYPO) {
        //append to stack (correct, time, prompt[id])
        displayNextPrompt();
        used_typo = false;
    } else {
        used_typo = true;
    }
};

function getType(answer) {
    if (answer === defs[currentID]) {
        return ResultType.CORRECT;
    }
    if (!usedTypo) {
        //typo logic
    }
    return ResultType.WRONG;
}

// strip response of anything that isnt a letter
function cleanResponse(answer) {
    return answer.replace(/[^a-zA-Z0-9]/g, "");
}

// remove answer argument later
function displayNextPrompt() {
    currentID = Math.floor(Math.random() * words.length);
    prompt.textContent = words[currentID];
}

// ...
function displayCorrectness(type) {
    switch (type) {
        case ResultType.CORRECT:
            result.textContent = "Correct!";
            result.dataset.type = "correct";
            break;
        case ResultType.WRONG:
            result.textContent = "Incorrect, correct="+defs[currentID];
            result.dataset.type = "wrong";
            break;
        case ResultType.TYPO:
            result.textContent = "Typo. Try again.";
            result.dataset.type = "typo";
            break;
    }
}

