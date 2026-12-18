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
    timeTaken;
    timeFinished;
    id;

    constructor(type, timeTaken, timeFinished, id) {
        this.answerType = type;
        this.timeTaken = timeTaken;
        this.timeFinished = timeFinished;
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

// these 2 helper classes act as lists with extra
// information attached.
class LearntList {
    IDs;
    times;

    constructor() {
        this.IDs = [];
        this.times = [];
    }

    push(ID, timeFinished) {
        this.IDs.push(ID);
        this.times.push(timeFinished);
    }

    includes(ID) {
        return this.IDs.includes(ID);
    }

    getAndRemoveRandomDue(random, dueMS) {
        // nothing learnt check
        if (this.IDs.length === 0) {
            return null;
        }

        let index = this.getRandomDueIndex(random, dueMS);

        if (index === -1) {
            return null;
        }

        let id = IDs[index];

        this.IDs.splice(index, 1);
        this.times.splice(index, 1);

        return id;
    }

    getRandomDueIndex(random, dueMS) {
        let due = [];

        for (let i = 0; i < ids.length; i++) {
            if (Date.now() - this.times[i] > dueMS) {
                due.push(i);
            }
        }

        // nothing is due check
        if (due.length === 0) {
            return -1;
        }

        // fast exit
        if (due.length === 1) {
            return due[0];
        }

        let randomIndex = due[random.upTo(due.length)];
        return randomIndex;
    }
}

// TODO: FINISH THIS
class LearningList {
    IDs;
    amount;

    constructor() {
        this.IDs = [];
        this.amount = [];
    }

    includes(ID) {
        return this.IDs.includes(ID);
    }

    // increment id by 1,
    // or add ID and set amount to 1
    push(ID) {
        let index = this.IDs.indexOf(ID);
        if (index !== -1) {
            this.amount[index]++;
        } else {
            this.IDs.push(ID);
            this.amount.push(1);
        }
    }

    // either add id, with amount 'to'
    // or set amount of id to 'to'
    pushBack(ID, to) {
        let index = this.IDs.indexOf(ID);
        if (index !== -1) {
            this.amount[index] = to;
        } else {
            this.IDs.push(ID);
            this.amount.push(to);
        }
    }

    attemptFinish(ID, required) {
        let index = this.IDs.indexOf(ID);
        if (index === -1) {
            return false;
        }
        if (amount[index] >= required) {
            this.IDs.splice(index, 1);
            this.amount.splice(index, 1);
            return true;
        }
        return false;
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
    seen; // append when id is shown. never remove
    learning; /* append when id was got wrong.
                 remove once id has been got
                 right a certain amount of times,
                 and transfer to learnt. */
    firstTry; /* append when id is got right first try,
                 i.e. not in learning.
                 remove once you get it right twice,
                 and transfer to learnt. */

    // learnt words, to be reviewed in N days
    // will be moved to very back of order
    // so they don't come back before they
    // are due.
    learnt;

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
    generateOrder(responseStack) {
        // same random on same seed for consistency
        this.random = new Random(50);

        // init all arrays
        this.order = this.random.shuffle(
            // cool trick to make a list of IDs
            [...Array(this.prompts.length).keys()]
        );
        this.seen = [];
        this.learning = new LearningList();
        this.firstTry = [];
        this.learnt = new LearntList();

        for (const response of responseStack) {
            this.handleResponse(response);
        }
    }

    // id must be updated after response handled
    handleResponse(response) {
        let timeTaken = response.timeTaken;
        let id = response.id;
        let answerType = response.answerType;
        let timeFinished = response.timeFinished;

        // continuity check
        // this ensures our algorithm is actually following the stack properly.
        if (id !== this.order[0]) {
            throw new Error("Handled response is for the wrong ID!");
        }

        // this relentless push prioritises performance over memory
        // since memory usage from extra numbers isn't as significant
        // as querying for said number
        this.seen.push(id);

        // most basic logic of all, take current answer and reinsert later
        // has no memory - for now
        this.order.splice(
            this.getPresentationDelay(timeTaken, answerType, id, timeFinished),
            0, this.order.shift()
        )
    }

    // main part of algorithm
    getPresentationDelay(millis, type, id, timeFinished) {
        const LEARNING_AMOUNT = 3;
        const LEARNING_CORRECT_DELAY = 20;
        const LEARNING_WRONG_DELAY = 6;
        const FIRST_TRY_DELAY = 30;

        // default to stay on same card.
        let index = 0;
        let isLearning = this.learning.includes(id);
        let isFirstTry = this.firstTry.includes(id);

        // TODO: FINISH ALGORITHM LOGIC
        if (type === ResultType.CORRECT) {
            // handle correct answers
            if (isLearning) {
                this.learning.push(id);
                index = LEARNING_CORRECT_DELAY;
            } else if (isFirstTry) {
                this.learnt.push(id, timeFinished);
                index = this.len - 1; // learnt words go to back
            } else {
                this.firstTry.push(id);
                index = FIRST_TRY_DELAY;
            }
        } else {
            // handle wrong answers
            this.learning.pushBack(id, 0);
            index = LEARNING_WRONG_DELAY;
        }

        if (this.learning.attemptFinish(id, LEARNING_AMOUNT)) {
            this.learnt.push(id, timeFinished);
            index = this.len - 1; // learnt words go to back
        }

        // make sure we return integer index
        return Math.round(index);
    }

    // TODO: FINISH DUE LOGIC
    handleDue() {

    }

    // ...
    nextPrompt(response) {
        // ensure this isnt a null 'query' response
        if (response !== null && response.answerType !== null) {
            this.responseStack.push(response);
            this.handleResponse(response)
        }

        this.handleDue();

        // next prompt will be next in the order
        let id = this.order[0];

        // checks if this id has been seen before
        return new Prompt(!this.seen.includes(id), id);
    }
}