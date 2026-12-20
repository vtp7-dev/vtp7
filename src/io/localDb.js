/*
 * this is so i can load data from this json i have
 * generated using a python script from the aqa specification
 * needs to generate clean stuff as well
 * and needs to use brackets to create multiple alternative definitions
 */

/*
 * new planned functionality:
 * load these constants from storage.
 */

import {SpacedRepetition, ResultType, Response} from "../promptAlgorithm.js";

const LEARNING_AMOUNT = 3;
const LEARNING_CORRECT_DELAY = 10;
const V_LCD = 4;
const LEARNING_WRONG_DELAY = 5;
const V_LWD = 2;
const FIRST_TRY_DELAY = 20;
const V_FTD = 7;
const DUE_MS = 604800000; // 604,800,000 = 7 days

export const constants =
    new SpacedRepetition.AlgorithmConstants(3, 10, 4, 5, 2, 20, 7, 604800000);

// we need 2 arrays, 1 with all prompts, uncleaned
// and another with definitons, all cleaned and duplicated in case of brackets
export const prompts = [];
export const defs = [];
// we also need raw defs to show correct answers
export const rawDefs = [];
// lines to read out
export const readOuts = [];
// stored responseStack.
// might be shared with the one is
// promptAlgorithm.js,
// so don't use this once its
// passed on.
export let responseStack = [];

async function loadWords(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("Couldn't load words. Status: " + response.status);
    }
    return response.json();
}

// this loads local stuff
export async function initLocalDb() {
    // load words
    try {
        const data = await loadWords("./io/words.json");
        for (const item of data) {
            // immediately accept prompt
            prompts.push(item.prompt);
            readOuts.push(item.readOut);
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
    } catch (err1) {
        console.error("Corrupt JSON word data present: " + err1);
    }

    // load response stack
    try {
        responseStack = decompress(localStorage.getItem("responseStack"));
    } catch (err2) {
        console.error("Corrupt responseStack present (overwritten): " + err2);
    }
    if (responseStack === null) {
        // init local storage
        responseStack = [];
        localStorage.setItem("responseStack", compress([]))
    }
}

/* TODO: think of a better way to do this
 * since async might be unreliable
 * once latency becomes a relevant
 * factor
 */
export async function saveResponseStack(stack) {
    localStorage.setItem("responseStack", compress(stack));
}


// strip response of anything that isnt a letter
function cleanResponse1(answer) {
    return answer.replace(/[^a-zA-Z0-9()]/g, "").toLowerCase();
}

// THE FOLLOWING FUNCTIONS
// TOOK A WHILE TO MAKE

// amount of bits assigned to each part of the
// responseStack, in the Unicode string.
const BITS = {
    count: 32, // allows stupidly large response stack;
               // but 32 bits is nothing anyways.
    id: 13, // allows ids up to 8192, don't change!
    answerType: 2, // 3 options = 2 bits
    timeTaken: 16, // enough for ~65s
                   // and i changed it to clamp at 1min
    timeFinished: 44, // current timestamp length
    chunk: 15, // 15 bits per (safe) Unicode character
};

// convert stack of responses into compressed binary data,
// which is Unicode, 0000-7FFF
function compress(stack) {
    let acc = 0n; // accumulator
    let bitLen = 0;
    let out = "";

    // helper method
    const writeBits = (value, width) => {
        // bit-shifting to quickly get max value for
        // a value with 'width' size.
        let max = (1n << BigInt(width)) - 1n;
        // convert to BigInt to keep precision
        // and make it easier to use.
        let bigVal = BigInt(value);

        // also checks for overflow
        if (bigVal < 0n || bigVal > max) {
            throw new RangeError("value is too large: "
                + value + " doesn't fit in " + width + "!");
        }

        // add the value to acc
        // and track this change
        // using bitLen.
        acc = (acc << BigInt(width)) | bigVal;
        bitLen += width;

        // only insert in chunks of at least
        // 15, since 0xD800-0xDFFF
        // causes issues and I don't
        // want to deal with that.
        while (bitLen >= BITS.chunk) {
            // shift needed to isolate the
            // 15 required bits
            let shift = BigInt(bitLen - BITS.chunk);

            // takes the encoded number from acc,
            // converts it to a js 'Number',
            // removes it from acc,
            // then decrements bitLen.
            // (7FFF is 15 bit max)
            let codeUnit = Number((acc >> shift)
                & 0x7FFFn
            );
            acc &= (1n << shift) - 1n;
            bitLen -= BITS.chunk;
            out += String.fromCharCode(codeUnit);
        }
    };

    // 'header' information
    // useful when decompressing it
    writeBits(stack.length, BITS.count);

    for (const r of stack) {
        writeBits(r.id, BITS.id);
        writeBits(r.answerType, BITS.answerType);
        writeBits(r.timeTaken, BITS.timeTaken);
        writeBits(r.timeFinished, BITS.timeFinished);
    }

    // if there are leftover bits
    if (bitLen > 0) {
        // make a new character with the remaining
        // bits all 0, so we can add 1 more character
        // to store the information
        let codeUnit = Number(acc
            << BigInt(BITS.chunk - bitLen)
        );
        out += String.fromCharCode(codeUnit);
    }

    return out;
}

// convert binary data back into stack of responses.
function decompress(str) {
    // when storage is empty, don't
    // throw
    if (str === null) {
        return str;
    }

    let acc = 0n; // accumulator
    let bitLen = 0;
    let pos = 0;

    // helper function - used to
    // make acc has bits we are
    // about to read
    const ensureBits = (needed) => {
        // we need to read 1 character = 15 bits.
        // might need to read >1 character.
        while (bitLen < needed && pos < str.length) {
            // read bottom 15 bits.
            // (be CAREFUL when navigating
            // the string)
            let codeUnit = BigInt(str.charCodeAt(pos++)
                & 0x7fff
            );
            // put bits in acc
            acc = (acc << BigInt(BITS.chunk)) | codeUnit;
            bitLen += BITS.chunk;
        }
    };

    // helper function - decodes the acc
    // bits and outputs a number
    const readBits = (width) => {
        ensureBits(width);

        // move required bits to top
        // read as a number and remove them
        let shift = BigInt(bitLen - width);
        let val = Number(
            (acc >> shift)
            & ((1n << BigInt(width)) - 1n)
        );
        acc &= (1n << shift) - 1n;
        bitLen -= width;
        return val;
    };

    // read header info and hope that
    // the data is actually as long
    // as it claims
    // (careful when changing in future pls)
    const count = readBits(BITS.count);
    const items = [];

    // read data
    for (let i = 0; i < count; i++) {
        let id = readBits(BITS.id);
        let answerType = readBits(BITS.answerType);
        let timeTaken = readBits(BITS.timeTaken);
        let timeFinished = readBits(BITS.timeFinished);
        items.push(new Response(
            // answer type needs to be converted from
            // number to enum again.
            answerType === 0 ? ResultType.CORRECT :
                answerType === 1 ? ResultType.WRONG : ResultType.TYPO,
            timeTaken,
            timeFinished,
            id
        ));
    }

    return items;
}
