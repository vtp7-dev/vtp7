import {Random} from "./util.js"

export class Algorithm {
    prompts;

    constructor(prompts) {
        this.prompts = prompts;
    }

    nextPrompt(response) {
        return -1;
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

export class RandomSelection extends Algorithm {
    random;

    constructor(prompts) {
        super(prompts);
        this.random = new Random(50);
    }

    nextPrompt(response) {
        return Math.floor(Math.random() * this.prompts.length);
    }
}

// this algorithm is very slow, but im tryna see what works rn
// it should rebuild order every time a response is asked for
// this does mean you will always get a consistent stack
export class SpacedRepetition extends Algorithm {
    current;
    random;
    responseStack;
    order;
    shuffledIDs;

    constructor(prompts, responseStack) {
        super(prompts);
        this.current = 0;
        this.responseStack = responseStack;
        this.random = new Random(50);
        this.shuffledIDs = this.random.shuffle(
            // cool trick to make a list of IDs
            [...Array(this.prompts.length).keys()]
        );
        this.order = this.generateOrder(this.responseStack);
    }

    generateOrder(responseStack) {
        this.random = new Random(50);
        this.order = [...this.shuffledIDs];
        // implement spaced repetition here!!
        for (const response of responseStack) {
            let timeMillis = response.timeMillis;
            let id = response.id;
            let answerType = response.answerType;
            // continuity check
            // this ensures our algorithm is actually following the stack properly.
            if (id !== this.order[0]) {
                throw new Error("Response stack contains response for wrong ID(s)!");
            }

            // super super basic spaced repetition.
            if (answerType === ResultType.CORRECT) {
                this.order.push(this.order.shift())
            } else {
                // makes it reappear the card after next card
                // hopefully
                this.order.splice(1, 0, this.order.shift())
            }
        }
    }

    // placeholder: goes in order
    nextPrompt(response) {
        if (response !== null && response.answerType !== null) {
            this.responseStack.push(response);
        }
        this.generateOrder(
            this.responseStack
        )
        return this.order[0];
    }
}