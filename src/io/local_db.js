/*
 * this is so i can load data from this json i have
 * generated using a python script from the aqa specification
 * needs to generate clean stuff as well
 * and needs to use brackets to create multiple alternative definitions
 */

async function loadWords(url = "./words.json") {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Couldn't load words. Status: " + response.status);
    }
    return response.json();
}

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const data = await loadWords("./words.json");
        console.log("test:", data);
    } catch (err) {
        console.error("Error loading JSON: " + err);
    }
});

// strip response of anything that isnt a letter
function cleanResponse(answer) {
    return answer.replace(/[^a-zA-Z0-9]/g, "");
}