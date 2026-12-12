# LiveHealthy

A weight-category check that runs entirely in your browser. You answer 16 questions about your body and habits, and a random forest trained on 2,111 survey answers from Mexico, Peru and Colombia names one of seven categories, from insufficient weight to obesity type III. It also shows how its 46 trees voted and which of your answers would move the result.

Nothing you type leaves the page. There is no server: the model ships as a 126 KB file and runs in the tab.

![LiveHealthy home page](public/og.png)

## What is in here

| Path | What it holds |
| --- | --- |
| `src/pages/` | The three pages: `/` (home), `/check` (the check and its result), `/model` (how the model works) |
| `src/lib/model/forest.ts` | Runs the exported forest, matching scikit-learn's `predict` exactly |
| `src/lib/answers.ts` | The 16 answers in everyday units and how they map onto the survey's coding |
| `src/lib/levers.ts` | The "what would move your result" list: the forest re-run with one answer changed |
| `src/scripts/` | The only client code: the step flow, the `<lh-dial>` input, and the result view |
| `model/` | The trained model (`forest.joblib`, `scaler.joblib`), the survey CSV, and `export.py` |
| `DESIGN.md` | The design contract: tokens, type, motion rules |

## Run it

```sh
npm install
npm run dev        # http://localhost:4321
npm test           # parity and advice tests
npm run build      # type check, then a static site in dist/
```

Node 22.23 or newer. The site is static files, so `dist/` can go on any host. On Vercel, `vercel.json` turns on clean URLs and sends the old `/analyse`, `/about` and `/stats` routes to their new pages with 301s.

## How the model gets to the browser

The forest was trained once, in 2024, in the [Kaggle notebook](https://www.kaggle.com/code/abhisheksan1/obesity-level-classification): 46 trees, at most 15 levels deep, on 90% of the survey. `model/export.py` turns it into flat arrays in `src/lib/model/forest.json` and writes `model/parity.json`, scikit-learn's answers for every survey row plus 400 random inputs.

`npm test` replays those 2,511 rows through the TypeScript forest and fails if a single answer differs. To re-export after changing the model:

```sh
npm run export-model   # needs uv; pins scikit-learn 1.2.2
npm test
```

## Accuracy

| Method | Correct on 212 held-out rows |
| --- | --- |
| This model | 206 (97.2%) |
| BMI cutoffs alone (WHO bands, overweight split at 27.5) | 196 (92.5%) |

All six of the model's misses are one category away from the right answer.

77% of the survey rows were generated with SMOTE to balance the categories, and the categories were assigned mostly from BMI. The result is a screening estimate from survey data, not a diagnosis.

## Credits

- Survey data: Palechor and de la Hoz Manotas, [Estimation of obesity levels based on eating habits and physical condition](https://archive.ics.uci.edu/dataset/544/estimation+of+obesity+levels+based+on+eating+habits+and+physical+condition), UCI Machine Learning Repository, CC BY 4.0.
- World figures: [WHO, Obesity and overweight fact sheet](https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight), October 2026.
- Footer illustration: "Ultramarine 03" from [Backgrounds Supply](https://backgrounds.supply), free for commercial use, recoloured to the site palette.
- Built by [Abhishek Sharma](https://github.com/abhisheksharm-3) in 2024 as Data Mining and Analysis lab coursework, and rebuilt in 2026. The project is finished and parked.

## History

| When | What changed |
| --- | --- |
| April 2024 | Built as lab coursework for Data Mining and Analysis in the fifth semester of a B.E. in Computer Science and Engineering. Trained the random forest in a Kaggle notebook and built the first site in about a week: a React and Vite frontend, with a Flask API that ran the model on each request. |
| May 2024 | Added social preview images, clearer validation messages, a new footer and a reworked About page. |
| September 2024 | Added a `/health` route to the Flask API. |
| January 2026 | Refactored both apps: Flask blueprints, input schemas and rate limiting on the API; typed services, form validation and PDF export on the frontend. |
| December 2026 | Rebuilt as a static Astro site. The forest moved into the browser, the Flask backend was retired, and accuracy was restated as 97.2% on held-out rows instead of 99% on training rows. The project was parked. |
