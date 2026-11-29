# TokenLab

An interactive, fullstack learning studio for real language-model probabilities and perplexity. Built with Next.js App Router, React, Drizzle ORM, and PostgreSQL.

## Workspaces

- **Manual playground:** edit up to 20 tokens and probabilities, load presets, and inspect live log-space perplexity and bits/token.
- **Model analyzer:** actual CPU inference with locally bundled, quantized DistilGPT-2 weights. Inspect BPE token surprisal and the top five next-token predictions.
- **Sentence battle:** compare two inputs under the same model, tokenizer, and document-boundary convention.
- **N-gram studio:** train unigram, bigram, and trigram models, explore smoothing, build sequences, inspect conditional probability maps and graphs, sample text, and score held-out sentences.
- **Saved experiments:** private PostgreSQL persistence via an unguessable HTTP-only browser cookie; open, search, filter, delete, and export setups.
- **Field guide:** equations, worked examples, exact implementation conventions, limitations, and source links.

## Run

Use Node.js 22 or newer and a PostgreSQL database. Set `DATABASE_URL` in `.env` and configure Drizzle for that database. The sandbox includes its own database and managed production runtime. `.npmrc` skips the unnecessary ONNX CUDA download; this app uses the CPU execution provider.

1. Install dependencies with `npm install`.
2. Apply the schema using `npx drizzle-kit push`.
3. Run `npm run dev`, or use the platform's managed production build.

No third-party inference credentials, hosted models, or browser-side model downloads are required. The pinned 83.5 MB model asset and attribution are in `data/distilgpt2/`.

## Correctness

Perplexity is `exp(-mean(ln(p)))`; zero probabilities yield infinity. The neural model prepends a document boundary and scores every real BPE token against the preceding position's logits using stable full-vocabulary log-sum-exp. The 128-token limit is enforced without truncation. A model failure is reported, never replaced by a mock score.

The word-level n-gram engine uses sentence-boundary padding, an explicit end token and unknown bucket, and `(count(context, word) + k) / (count(context) + k * V)`. Word-level scoring includes the end token. The app explains why these perplexities are not directly comparable to BPE scores.

## Tests

- `node --experimental-strip-types --test tests/mathematics.test.mjs`
- `npx next typegen`
- `npm exec tsc -- --noEmit --pretty false`
- `npm run build`
- `node tests/browser.mjs` against a running preview (`TEST_URL` defaults to `http://127.0.0.1:3000`).

Neural inputs are not automatically persisted on the server. Only an explicit save inserts a database row. Browser drafts and the theme preference are local. The experiment cookie acts as the private notebook key; clearing it loses access to that notebook.
