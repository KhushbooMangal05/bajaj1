const express = require('express');
const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const app = express();
app.use(express.json());

const OFFICIAL_EMAIL = process.env.EMAIL;
const ai = new GoogleGenAI({ apiKey: process.env.KEY });


const getFibonacci = (n) => {
    if (n === 0) return [];
    if (n === 1) return [0];

    const fib = [0, 1];
    for (let i = 2; i < n; i++) {
        fib.push(fib[i - 1] + fib[i - 2]);
    }
    return fib;
};

const isPrime = (num) => {
    num = Number(num);
    if (!Number.isInteger(num) || num <= 1) return false;
    for (let i = 2; i <= Math.sqrt(num); i++) {
        if (num % i === 0) return false;
    }
    return true;
};

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

const getHCF = (arr) => {
    const nums = arr.map(Number).filter(n => !isNaN(n));
    return nums.reduce((a, b) => gcd(a, b));
};

const getLCM = (arr) => {
    const nums = arr.map(Number).filter(n => !isNaN(n));
    return nums.reduce((a, b) => Math.abs(a * b) / gcd(a, b));
};


app.get('/health', (req, res) => {
    res.status(200).json({
        is_success: true,
        official_email: OFFICIAL_EMAIL
    });
});

app.post('/bfhl', async (req, res) => {
    try {
        const body = req.body;
        const keys = Object.keys(body);

        if (keys.length !== 1) {
            return res.status(400).json({
                is_success: false,
                message: "Request must contain exactly one key"
            });
        }

        const key = keys[0];
        let data;

        switch (key) {
            case "fibonacci": {
                const n = Number(body.fibonacci);
                if (!Number.isInteger(n) || n < 0) {
                    throw new Error("Invalid fibonacci input");
                }
                data = getFibonacci(n);
                break;
            }

            case "prime": {
                if (!Array.isArray(body.prime)) {
                    throw new Error("Prime input must be an array");
                }
                data = body.prime.filter(isPrime);
                break;
            }

            case "lcm": {
                if (!Array.isArray(body.lcm)) {
                    throw new Error("LCM input must be an array");
                }
                data = getLCM(body.lcm);
                break;
            }

            case "hcf": {
                if (!Array.isArray(body.hcf)) {
                    throw new Error("HCF input must be an array");
                }
                data = getHCF(body.hcf);
                break;
            }

            case "AI": {
                if (typeof body.AI !== "string") {
                    throw new Error("AI input must be a string");
                }

                const response = await ai.models.generateContent({
                    model: 'gemini-1.5-flash',
                    contents: [
                        {
                            role: 'user',
                            parts: [
                                { text: `${body.AI}. Answer in exactly one single word.` }
                            ]
                        }
                    ],
                });

                const text = result.response.candidates?.[0]?.content?.parts?.[0]?.text;


                if (!text) {
                    throw new Error("No response from AI");
                }

                data = text
                    .replace(/[^\w\s]/g, '')
                    .trim()
                    .split(/\s+/)[0];

                break;
            }

            default:
                return res.status(400).json({
                    is_success: false,
                    message: "Invalid key"
                });
        }

        res.status(200).json({
            is_success: true,
            official_email: OFFICIAL_EMAIL,
            data: data
        });

    } catch (error) {
        if (error.message.includes("429")) {
            return res.status(429).json({
                is_success: false,
                message: "AI rate limit reached. Please try again later."
            });
        }

        res.status(500).json({
            is_success: false,
            message: error.message || "Internal Server Error"
        });
    }
});


const PORT = process.env.PORT
app.listen(PORT, () =>
    console.log("Server is running")
);
