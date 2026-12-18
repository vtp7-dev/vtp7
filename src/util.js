export class Random {
    state;

    constructor(seed) {
        this.state = seed >>> 0;
    }

    // Mulberry32 0->1 float
    next() {
        this.state = (this.state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    // random integer up to max value
    // (exclusive)
    upTo(max) {
        return Math.floor(this.next() * (max + 1));
    }

    shuffle(items) {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = this.upTo(i);
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }
}

// Sourced from original VTP6
// credits to https://stackoverflow.com/a/11958496 by James Westgate
// adapted to lower cost of swapping
export function adaptedTypoScore(s, t) {
    const n = s.length;
    const m = t.length;

    if (n === 0) return m;
    if (m === 0) return n;

    const d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));

    for (let i = 0; i <= n; i++) d[i][0] = i;
    for (let j = 0; j <= m; j++) d[0][j] = j;

    for (let i = 1; i <= n; i++) {
        const s_i = s[i - 1];

        for (let j = 1; j <= m; j++) {
            const t_j = t[j - 1];
            const subCost = s_i === t_j ? 0 : 1;

            let best = Math.min(
                d[i - 1][j] + 1,
                d[i][j - 1] + 1,
                d[i - 1][j - 1] + subCost
            );

            if (
                i > 1 &&
                j > 1 &&
                s[i - 1] === t[j - 2] &&
                s[i - 2] === t[j - 1]
            ) {
                best = Math.min(best, d[i - 2][j - 2] + 0.5);
            }

            d[i][j] = best;
        }
    }

    return d[n][m];
}

export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}