/*
 * this is so i can load data from this json i have
 * generated using a python script from the aqa specification
 * needs to generate clean stuff as well
 * and needs to use brackets to create multiple alternative definitions
 */

// we need 2 arrays, 1 with all prompts, uncleaned
// and another with definitons, all cleaned and duplicated in case of brackets
export const prompts = [];
export const defs = [];
// we also need raw defs to show correct answers
export const rawDefs = [];

async function loadWords(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Couldn't load words. Status: " + response.status);
    }
    return response.json();
}

// this loads the json smartly
export async function initLocalDb() {
    try {
        const data = await loadWords("./io/words.json");
        for (const item of data) {
            // immediately accept prompt
            prompts.push(item.prompt);
            let temp = [];
            let temp1 = [];
            // iterate every definition
            for (const def of item.def) {
                temp1.push(def);
                let final = cleanResponse1(def);
                if (final.includes("(")) {
                    // take one version with brackets removed but words kept
                    temp.push(final.replace(/[()]/g, ""));
                    // take one version with bracketed contents stripped
                    temp.push(final.replace(/\([^)]*\)/g, ""));
                } else {
                    // simply take stripped version if there are no brackets to clean
                    temp.push(final);
                }
            }
            // push nested array
            defs.push(temp);
            rawDefs.push(temp1);
        }
        // debug - it works now!
        //console.log(prompts);
        //console.log(defs);
        //console.log(rawDefs);
    } catch (err) {
        console.error("Corrupt data present: " + err);
    }
}

// strip response of anything that isnt a letter
function cleanResponse1(answer) {
    return answer.replace(/[^a-zA-Z0-9()]/g, "").toLowerCase();
}