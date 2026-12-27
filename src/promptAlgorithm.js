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
    CORRECT: 0,
    WRONG: 1,
    TYPO: 2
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
    learningAmount;

    constructor(isNew, id, learningAmount) {
        this.isNew = isNew;
        this.id = id;
        this.learningAmount = learningAmount;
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
    ids;
    times;

    constructor() {
        this.ids = [];
        this.times = [];
    }

    push(id, timeFinished) {
        this.ids.push(id);
        this.times.push(timeFinished);
    }

    includes(id) {
        return this.ids.includes(id);
    }

    getAndRemoveRandomDue(random, dueMS, now) {
        // nothing learnt check
        if (this.ids.length === 0) {
            return null;
        }

        let index = this.getRandomDueIndex(random, dueMS);

        if (index === -1) {
            return null;
        }

        let id = this.ids[index];

        this.ids.splice(index, 1);
        this.times.splice(index, 1);

        return id;
    }

    getRandomDueIndex(random, dueMS, now) {
        let due = [];

        for (let i = 0; i < this.ids.length; i++) {
            if (now - this.times[i] > dueMS) {
                due.push(i);
            }
        }

        // nothing is due check
        if (due.length === 0) {
            return -1;
        }

        // fast exit
        if (due.length === 1) {
            return 0;
        }

        return random.upTo(due.length);
    }
}

class LearningList {
    ids;
    amount;
    length;

    constructor() {
        this.ids = [];
        this.amount = [];
        this.length = 0;
    }

    includes(id) {
        return this.ids.includes(id);
    }

    getLearningAmount(id) {
        let index = this.ids.indexOf(id);
        if (index !== -1) {
            return this.amount[index];
        }
        return -1;
    }


    // increment id by 1,
    // or add id and set amount to 1
    push(id) {
        let index = this.ids.indexOf(id);
        if (index !== -1) {
            this.amount[index]++;
        } else {
            this.ids.push(id);
            this.amount.push(1);
            this.length++;
        }
    }

    // either add id, with amount 'to'
    // or set amount of id to 'to'
    pushBack(id, to) {
        let index = this.ids.indexOf(id);
        if (index !== -1) {
            this.amount[index] = to;
        } else {
            this.ids.push(id);
            this.amount.push(to);
            this.length++;
        }
    }

    attemptFinish(id, required) {
        let index = this.ids.indexOf(id);
        if (index === -1) {
            return false;
        }
        if (this.amount[index] >= required) {
            this.ids.splice(index, 1);
            this.amount.splice(index, 1);
            this.length--;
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

    // order of ids to be seen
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
    
    // CONSTANTS
    static AlgorithmConstants = class {
        LEARNING_AMOUNT;
        LEARNING_CORRECT_DELAY;
        V_LCD ;
        LEARNING_WRONG_DELAY;
        V_LWD;
        FIRST_TRY_DELAY;
        V_FTD;
        DUE_MS;

        constructor(LEARNING_AMOUNT, LEARNING_CORRECT_DELAY,
                    V_LCD, LEARNING_WRONG_DELAY, V_LWD,
                    FIRST_TRY_DELAY, V_FTD, DUE_MS) {
            this.LEARNING_AMOUNT = LEARNING_AMOUNT;
            this.LEARNING_CORRECT_DELAY = LEARNING_CORRECT_DELAY;
            this.V_LCD = V_LCD;
            this.LEARNING_WRONG_DELAY = LEARNING_WRONG_DELAY;
            this.V_LWD = V_LWD;
            this.FIRST_TRY_DELAY = FIRST_TRY_DELAY;
            this.V_FTD = V_FTD;
            this.DUE_MS = DUE_MS;
        }
    }

    constants;

    constructor(prompts, responseStack, constants) {
        super(prompts);
        this.responseStack = responseStack;
        this.constants = constants;
        this.len = this.prompts.length;
        //this.random = new Random(50);
        this.generateOrder(this.responseStack);
    }

    // run through a full responseStack
    // can be used to sync
    // or repair in case of desync
    generateOrder(responseStack) {
        // same random on same seed for consistency
        this.random = new Random(50);

        // init all arrays
        this.order = this.random.shuffle(
            // cool trick to make a list of ids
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
            console.log("order: " + this.order);
            console.log("stack: " + this.responseStack);
            console.log("id: " + id);
            throw new Error("Handled response is for the wrong id!");
        }

        // this relentless push prioritises performance over memory
        // since memory usage from extra numbers isn't as significant
        // as querying for said number
        this.seen.push(id);

        // most basic logic of all, take current answer and reinsert later
        let delay = this.getPresentationDelay(timeTaken, answerType, id, timeFinished);
        this.order.splice(
            delay,
            0, this.order.shift()
        )
    }

    // main part of algorithm
    getPresentationDelay(millis, type, id, timeFinished) {
        // V_ followed by an abbreviation represents
        // the amount of variance given to that
        // delay.
        // these also will be stored and loaded
        // externally eventually.

        // default to stay on same card.
        let index = 0;
        let isLearning = this.learning.includes(id);
        let isFirstTry = this.firstTry.includes(id);

        // TODO: UPGRADE ALGORITHM + FINE TUNING
        if (type === ResultType.CORRECT) {
            // handle correct answers
            if (isLearning) {
                this.learning.push(id);
                index = this.constants.LEARNING_CORRECT_DELAY
                    + this.random.upTo(this.constants.V_LCD) + 1;
            } else if (isFirstTry) {
                this.firstTry.splice(
                    this.firstTry.indexOf(id), 1
                )
                this.learnt.push(id, timeFinished);
                index = this.len - 1; // learnt words go to back
            } else {
                this.firstTry.push(id);
                index = this.constants.FIRST_TRY_DELAY
                    + this.random.upTo(this.constants.V_FTD) + 1;
            }
        } else {
            // handle wrong answers
            this.learning.pushBack(id, 0);
            index = this.constants.LEARNING_WRONG_DELAY
                + this.random.upTo(this.constants.V_LWD) + 1;
        }

        // this only returns true if the id
        // has enough successes to be considered
        // learnt, then the id gets removed.
        if (this.learning.attemptFinish(
            id,
            this.constants.LEARNING_AMOUNT)
        ) {
            this.learnt.push(id, timeFinished);
            index = this.len - 1; // learnt words go to back
                                  // due handling will fix this eventually
        }

        // make sure we return integer index
        return Math.round(index);
    }

    handleDue() {
        if (this.responseStack.length % 10 !== 0) {
            return;
        }
        let last;
        if (last = this.getLastResponse() === undefined) {
            return;
        }

        let dueID = this.learnt.getAndRemoveRandomDue(
            this.random,
            this.constants.DUE_MS,
            // this is safe because we check earlier.
            // used to ensure time continuity (roughly).
            last.timeFinished
        );

        if (dueID === null) {
            return;
        }

        // first remove them from old position
        this.order.splice(
            this.order.indexOf(dueID),
            1
        )

        // insert due cards at 5th index.
        this.order.splice(
            4,
            0,
            dueID
        )
    }

    // ...
    nextPrompt(response) {
        // ensure this isn't a null 'query' response
        if (response !== null && response.answerType !== null) {
            this.responseStack.push(response);
            this.handleResponse(response);
        }

        this.handleDue();

        // next prompt will be next in the order
        let id = this.order[0];

        // checks if this id has been seen before
        return new Prompt(
            !this.seen.includes(id), 
            id,
            this.learning.getLearningAmount(id)
        );
    }

    getLastResponse() {
        return this.responseStack[this.responseStack.length - 1];
    }
}