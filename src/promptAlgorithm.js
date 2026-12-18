import {Random} from "./util.js"

export class Algorithm {
    prompts;

    constructor(prompts) {
        this.prompts = prompts;
    }

    nextPrompt(response) {
        return null;
    }
}

export const ResultType = Object.freeze({
    CORRECT: "correct",
    WRONG: "wrong",
    TYPO: "typo"
});

export class Response {
    answerType;
    timeMillis;
    id;

    constructor(type, timeMillis, id) {
        this.answerType = type;
        this.timeMillis = timeMillis;
        this.id = id;
    }
}

export class Prompt {
    id;
    isNew;

    constructor(isNew, id) {
        this.isNew = isNew;
        this.id = id;
    }
}

export class RandomSelection extends Algorithm {
    random;

    constructor(prompts) {
        super(prompts);
        this.random = new Random(50);
    }

    // returns int, not Prompt
    nextPrompt(response) {
        return Math.floor(Math.random() * this.prompts.length);
    }
}

// this algorithm is very slow, but im tryna see what works rn
// it should rebuild order every time a response is asked for
// this does mean you will always get a consistent stack

// FOLLOW UP: I've moved from recomputing every single time
// to doing individual operations and resetting later
// when/if needed
export class SpacedRepetition extends Algorithm {
    // re-used numbers
    len;

    // re-used PRNG
    random;

    // previously given responses, that determine
    // the order
    responseStack;

    // order of IDs to be seen
    order;

    // different 'states' that the algorithm is in
    // based on the responseStack
    seen;
    learning;
    firstTry;

    constructor(prompts, responseStack) {
        super(prompts);
        this.responseStack = responseStack;
        //this.random = new Random(50);
        this.generateOrder(this.responseStack);
        this.len = this.prompts.length;
    }

    // run through a full responseStack
    // can be used to sync
    // or repair in case of desync
    //
    // NOTE: removed shuffledIDs, it was pointless
    generateOrder(responseStack) {
        this.random = new Random(50);
        this.order = this.random.shuffle(
            // cool trick to make a list of IDs
            [...Array(this.prompts.length).keys()]
        );
        this.seen = [];
        //TODO: IMPLEMENT THESE
        this.learning = [];
        this.firstTry = [];

        for (const response of responseStack) {
            this.handleResponse(response);
        }
    }

    // id must be updated after response handled
    handleResponse(response) {
        let timeMillis = response.timeMillis;
        let id = response.id;
        let answerType = response.answerType;

        // continuity check
        // this ensures our algorithm is actually following the stack properly.
        if (id !== this.order[0]) {
            throw new Error("Handled response is for wrong ID!");
        }

        // this relentless push prioritises performance over memory
        // since memory usage from extra numbers isn't as significant
        // as querying for said number
        this.seen.push(id);

        // most basic logic of all, take current answer and reinsert later
        // has no memory - for now
        this.order.splice(
            this.getPresentationDelay(timeMillis, answerType),
            0, this.order.shift()
        )
    }

    // main part of algorithm (simple version)
    getPresentationDelay(millis, type) {
        // eg 0.1 inserts correct answers into back 10% of the order
        const CORRECT_INSERTION_SLICE = 0.75;
        // min/max values for wrong answers returning - can be delayed
        const MIN_WRONG_RETURN = 6;
        const MAX_WRONG_RETURN = 8;

        let index;

        if (type === ResultType.CORRECT) {
            // handle correct answers
            index = this.random.upTo(this.len * CORRECT_INSERTION_SLICE) +
                (1 - CORRECT_INSERTION_SLICE)
        } else {
            // handle wrong answers
            index = this.random.upTo(
                MAX_WRONG_RETURN - MIN_WRONG_RETURN + 1
            ) + MIN_WRONG_RETURN;
        }
        //console.log("Inserted " + type + " answer at index: " + index);

        // make sure we return integer index
        return Math.round(index);
    }

    // ...
    nextPrompt(response) {
        // ensure this isnt a null 'query' response
        if (response !== null && response.answerType !== null) {
            this.responseStack.push(response);
            this.handleResponse(response)
        }

        // next prompt will be next in the order
        let id = this.order[0];

        // checks if this id has been seen before
        return new Prompt(!this.seen.includes(id), id);
    }
}