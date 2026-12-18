export class Algorithm {
    dbLength;

    constructor(dbLength) {
        this.dbLength = dbLength;
    }

    nextPrompt() {
        return -1;
    }
}

export class RandomSelection extends Algorithm {
    nextPrompt() {
        return Math.floor(Math.random() * dbLength);
    }
}

export class SpacedRepetition extends Algorithm {
    current;

    constructor(dbLength) {
        super(dbLength);
        this.current = 0;
    }

    // placeholder: goes in order
    nextPrompt() {
        return current++;
    }
}