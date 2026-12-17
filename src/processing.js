const form = document.getElementById("answer-form");
const prompt = document.getElementById("prompt");

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const answer = data.get("answer");

    prompt.textContent = answer;
});