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
* for now i dont worry about this
* */


const form = document.getElementById("answer-form");
const prompt = document.getElementById("prompt");
const words = ["1", "2", "3", "4"];

// when you click the button
form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const answer = data.get("answer");

    processResponse(answer)
});
// ...
function processResponse(answer) {
    answer = cleanResponse(answer);
    //append to stack
    displayNextPrompt();
};

// strip response of anything that isnt a letter
function cleanResponse(answer) {
    return answer.replace(/[^a-zA-Z]/g, "");
}

// ...
function displayNextPrompt() {
    prompt.textContent = words[Math.floor(Math.random() * words.length)]
}

