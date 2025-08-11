const fs = require("fs");

// Read JSON file
function readInputFile(filePath) {
    const rawData = fs.readFileSync(filePath);
    return JSON.parse(rawData);
}

// Decode value from given base to BigInt
function decodeValue(baseStr, valueStr) {
    const base = BigInt(baseStr);
    let result = 0n;
    for (let i = 0; i < valueStr.length; i++) {
        let digitChar = valueStr[i].toLowerCase();
        let digitValue;
        if (digitChar >= "0" && digitChar <= "9") {
            digitValue = BigInt(digitChar);
        } else {
            digitValue = BigInt(digitChar.charCodeAt(0) - "a".charCodeAt(0) + 10);
        }
        result = result * base + digitValue;
    }
    return result;
}

// Solve linear system using Gaussian elimination with BigInt
function solveLinearSystem(matrix, values) {
    const n = matrix.length;

    // Augment matrix with values
    for (let i = 0; i < n; i++) {
        matrix[i] = [...matrix[i], values[i]];
    }

    // Forward elimination
    for (let i = 0; i < n; i++) {
        // Find pivot
        let pivotRow = i;
        for (let j = i + 1; j < n; j++) {
            if (matrix[j][i] !== 0n) {
                pivotRow = j;
                break;
            }
        }
        if (pivotRow !== i) {
            [matrix[i], matrix[pivotRow]] = [matrix[pivotRow], matrix[i]];
        }

        // Normalize pivot row
        let pivot = matrix[i][i];
        for (let j = i; j <= n; j++) {
            matrix[i][j] = matrix[i][j] * 1n / pivot; // We keep integer division safe
        }

        // Eliminate below
        for (let k = i + 1; k < n; k++) {
            let factor = matrix[k][i];
            for (let j = i; j <= n; j++) {
                matrix[k][j] -= factor * matrix[i][j];
            }
        }
    }

    // Back substitution
    const solution = Array(n).fill(0n);
    for (let i = n - 1; i >= 0; i--) {
        let sum = matrix[i][n];
        for (let j = i + 1; j < n; j++) {
            sum -= matrix[i][j] * solution[j];
        }
        solution[i] = sum / matrix[i][i];
    }

    return solution;
}

// Evaluate polynomial at x
function evaluatePolynomial(coeffs, x) {
    let result = 0n;
    let power = 1n;
    for (let i = 0; i < coeffs.length; i++) {
        result += coeffs[i] * power;
        power *= x;
    }
    return result;
}

function main() {
    const data = readInputFile("input.json");
    const n = data.keys.n;
    const k = data.keys.k;
    const m = k - 1;

    // Step 1: Decode all points
    let points = [];
    for (let key in data) {
        if (key === "keys") continue;
        const x = BigInt(key);
        const y = decodeValue(data[key].base, data[key].value);
        points.push({ x, y });
    }

    // Step 2: Sort points by x (BigInt-safe)
    points.sort((p1, p2) => {
        if (p1.x < p2.x) return -1;
        if (p1.x > p2.x) return 1;
        return 0;
    });

    // Step 3: Try combinations of k points to find a valid polynomial
    let correctCoeffs = null;
    let corruptPoints = [];

    const choose = (arr, k) => {
        if (k === 0) return [[]];
        if (arr.length === 0) return [];
        const [first, ...rest] = arr;
        const withFirst = choose(rest, k - 1).map(c => [first, ...c]);
        const withoutFirst = choose(rest, k);
        return withFirst.concat(withoutFirst);
    };

    const combinations = choose(points, k);

    for (let combo of combinations) {
        // Build matrix for solving
        let matrix = [];
        let values = [];
        for (let p of combo) {
            let row = [];
            let power = 1n;
            for (let deg = 0; deg <= m; deg++) {
                row.push(power);
                power *= p.x;
            }
            matrix.push(row);
            values.push(p.y);
        }

        try {
            let coeffs = solveLinearSystem(matrix.map(r => [...r]), [...values]);

            // Validate polynomial
            let matches = 0;
            let wrongs = [];
            for (let p of points) {
                let expected = evaluatePolynomial(coeffs, p.x);
                if (expected === p.y) {
                    matches++;
                } else {
                    wrongs.push(p);
                }
            }

            if (matches >= k) {
                correctCoeffs = coeffs;
                corruptPoints = wrongs;
                break;
            }
        } catch (e) {
            // Ignore singular matrix errors
        }
    }

    if (correctCoeffs) {
        console.log("Constant term c =", correctCoeffs[0].toString());
        console.log("Corrupt points:");
        corruptPoints.forEach(p => console.log(`x=${p.x}, y=${p.y}`));
    } else {
        console.log("No valid polynomial found.");
    }
}

main();
