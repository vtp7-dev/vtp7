/*
 * this is so i can load data from this json i have
 * generated using a python script from the aqa specification
 * needs to generate clean stuff as well
 * and needs to use brackets to create multiple alternative definitions
 */

async function loadWords(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Couldn't load words. Status: " + response.status);
    }
    return response.json();
}

document.addEventListener("DOMContentLoaded", async () => {
    let prompts = [];
    let defs = [];
    try {
        const data = await loadWords("./io/words.json");
        for (const item of data) {
            prompts.push(item.prompt);
            let temp = [];
            for (const def of item.def) {
                let final = cleanResponse(def);
                temp.push(final.replace(/[()]/g, ""));
                temp.push(final.replace(/\([^)]*\)/g, ""));
            }
            defs.push(temp);
        }
        console.log(prompts);
        console.log(defs);
    } catch (err) {
        console.error("Corrupt data present: " + err);
    }
});

// strip response of anything that isnt a letter
function cleanResponse(answer) {
    return answer.replace(/[^a-zA-Z0-9()]/g, "");
}