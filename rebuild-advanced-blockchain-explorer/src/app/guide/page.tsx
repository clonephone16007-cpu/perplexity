import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  ArrowUpRight,
  ArrowRight,
  Sigma,
  Network,
  Cpu,
  Lightbulb,
  Bookmark,
  ChevronDown,
} from "lucide-react";
export const metadata: Metadata = { title: "Field guide" };
const chapters = [
  { id: "probability", n: "01", title: "Token probability" },
  { id: "perplexity", n: "02", title: "Surprisal & perplexity" },
  { id: "ngrams", n: "03", title: "Building an n-gram" },
  { id: "methodology", n: "04", title: "Model methodology" },
];
export default function GuidePage() {
  return (
    <main id="main-content" className="page-shell subpage">
      <div className="page-heading guide-page-heading">
        <div>
          <span className="section-kicker">
            <BookOpen size={14} />
            THE REFERENCE SHELF
          </span>
          <h1>
            Field guide<span>.</span>
          </h1>
          <p>The ideas, formulas, and assumptions behind every experiment.</p>
        </div>
        <Link className="button button-light" href="/">
          Back to workspace <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="guide-layout">
        <aside className="guide-contents">
          <span className="micro-label">IN THIS GUIDE</span>
          {chapters.map((c) => (
            <a href={`#${c.id}`} key={c.id}>
              <i>{c.n}</i>
              {c.title}
            </a>
          ))}
          <div className="guide-aside-note">
            <Lightbulb size={17} />
            <p>
              Read a concept, then try it. Every chapter connects to a live
              experiment.
            </p>
          </div>
        </aside>
        <div className="guide-chapters">
          <article id="probability" className="card guide-chapter">
            <span className="section-kicker">CHAPTER 01</span>
            <h2>One token at a time.</h2>
            <p>
              A causal language model assigns a probability to each possible
              next token, given the text it has already seen. A token can be a
              word, part of a word, punctuation, or a byte fragment.
            </p>
            <div className="guide-equation">pᵢ = P(xᵢ | x₁, …, xᵢ₋₁)</div>
            <p>
              For a fixed context, the probabilities of{" "}
              <strong>all possible next tokens</strong> sum to one. The sliders
              in the manual playground refer to <em>different</em> contexts
              along a sequence, so those values do not need to sum to one.
            </p>
            <div className="guide-callout">
              <Bookmark size={17} />
              <p>
                <b>Manual is not model-generated.</b> The colored token chips in
                the playground are editable teaching examples. The analyzer uses
                genuine byte-pair tokens and probabilities from DistilGPT-2.
              </p>
            </div>
            <Link className="inline-link" href="/?mode=manual">
              Try the manual playground <ArrowRight size={14} />
            </Link>
          </article>
          <article id="perplexity" className="card guide-chapter">
            <span className="section-kicker">
              <Sigma size={13} />
              CHAPTER 02
            </span>
            <h2>From surprise to a score.</h2>
            <p>
              <strong>Surprisal</strong> measures the information in an observed
              event. An event with probability ½ gives one bit of surprise. A
              probability of ⅛ gives three bits.
            </p>
            <div className="guide-equation">
              I(xᵢ) = −log₂(pᵢ) <small>bits</small>
            </div>
            <p>
              The average surprisal is the empirical cross-entropy. Using
              natural logarithms gives nats per token; base-two logarithms give
              bits per token.
            </p>
            <div className="guide-equation">
              H = −(1/N) ∑ ln(pᵢ)
              <br />
              PPL = exp(H) = (∏ pᵢ)⁻¹⁄ᴺ
            </div>
            <h3>A worked example</h3>
            <p>
              Suppose the two observed probabilities are 0.5 and 0.125. Their
              surprisals are 1 and 3 bits. The mean is 2 bits/token, so
              perplexity is 2² = <strong>4</strong>. This is equivalent to four
              equally likely choices per step, on average—not the size of the
              actual vocabulary.
            </p>
            <details>
              <summary>
                What happens at the limits?
                <ChevronDown size={15} />
              </summary>
              <p>
                If every probability is 1, perplexity is exactly 1. If any
                observed token has probability 0, its loss and the sequence
                perplexity are infinite. An empty sequence has no defined
                perplexity. The playground keeps at least one token.
              </p>
            </details>
            <details>
              <summary>
                Why calculate in log space?
                <ChevronDown size={15} />
              </summary>
              <p>
                Multiplying many small probabilities can underflow to zero.
                TokenLab sums log probabilities and exponentiates only the final
                mean, preserving numerical stability.
              </p>
            </details>
            <Link href="/?mode=manual&preset=2" className="inline-link">
              Test equal uncertainty <ArrowRight size={14} />
            </Link>
          </article>
          <article id="ngrams" className="card guide-chapter">
            <span className="section-kicker">
              <Network size={13} />
              CHAPTER 03
            </span>
            <h2>A model you can count.</h2>
            <p>
              An n-gram model estimates the next-word distribution from corpus
              counts. A unigram ignores prior words, a bigram conditions on one,
              and a trigram conditions on the previous two.
            </p>
            <div className="guide-equation">
              P(w | h) = [C(h, w) + k] / [C(h) + kV]
            </div>
            <dl className="definition-list">
              <div>
                <dt>h</dt>
                <dd>The previous n − 1 word tokens.</dd>
              </div>
              <div>
                <dt>C(h, w)</dt>
                <dd>How often word w follows context h in the corpus.</dd>
              </div>
              <div>
                <dt>V</dt>
                <dd>
                  Output vocabulary size, including ‹end› and ‹unk›, but
                  excluding ‹start›.
                </dd>
              </div>
              <div>
                <dt>k</dt>
                <dd>
                  Nonnegative additive smoothing. k = 0 uses observed
                  frequencies. k = 1 is Laplace smoothing.
                </dd>
              </div>
            </dl>
            <h3>Boundaries and unknown words</h3>
            <p>
              Training lowercases text, keeps letters and numbers with internal
              apostrophes, and splits sentences at newlines or . ! ?. Each
              sentence begins with n − 1 start markers and ends with one scored
              end token. Out-of-vocabulary words map to ‹unk›.
            </p>
            <p>
              With k &gt; 0, an unseen context produces a uniform distribution.
              With k = 0, unseen contexts have no learned distribution; scoring
              an unsupported continuation yields infinite perplexity. Generation
              uses actual weighted random sampling, stopping at ‹end› or 30
              tokens.
            </p>
            <Link href="/?mode=ngram" className="inline-link">
              Train a small model <ArrowRight size={14} />
            </Link>
          </article>
          <article id="methodology" className="card guide-chapter">
            <span className="section-kicker">
              <Cpu size={13} />
              CHAPTER 04
            </span>
            <h2>What actually runs.</h2>
            <p>
              The analyzer uses <strong>DistilGPT-2</strong>, an
              82-million-parameter English causal language model. Its quantized
              ONNX weights are bundled with the app and executed on the server
              CPU. There is no external model API and no heuristic fallback.
            </p>
            <ol className="method-steps">
              <li>
                Tokenize the input with the GPT-2 byte-pair encoding
                (r50k_base).
              </li>
              <li>
                Prepend token 50256 as a document boundary. It supplies context
                but is not part of the score.
              </li>
              <li>
                Run one causal forward pass. For each input token, use the
                preceding position’s logits and compute a log-sum-exp-normalized
                probability across all 50,257 vocabulary entries.
              </li>
              <li>
                Average the negative log probabilities of the actual input
                tokens and exponentiate. No artificial end token is included.
              </li>
            </ol>
            <p>
              The 128-token input limit stays inside the model’s context window
              and bounds memory use. Longer inputs are rejected, never silently
              truncated. Quantized scores can differ slightly from
              full-precision model outputs.
            </p>
            <div className="guide-callout">
              <Lightbulb size={18} />
              <p>
                <b>Predictability is not truth.</b> Perplexity depends on the
                model, tokenizer, and boundary convention. Use the sentence
                battle for a controlled comparison. Do not rank a word-level
                n-gram and a byte-pair neural model by their raw perplexities.
              </p>
            </div>
            <h3>Privacy & storage</h3>
            <p>
              Manual and n-gram calculations run in your browser. Text sent for
              neural analysis is processed on the server and is not written to
              the experiment database. Your working inputs are retained in
              browser storage. Saving explicitly writes a named setup to
              PostgreSQL, linked to a private, HTTP-only browser cookie.
              Clearing the cookie removes access to that library.
            </p>
            <h3>Sources & credits</h3>
            <div className="source-links">
              <a
                href="https://huggingface.co/docs/transformers/perplexity"
                target="_blank"
                rel="noreferrer"
              >
                Hugging Face · Perplexity definition <ArrowUpRight size={13} />
              </a>
              <a
                href="https://huggingface.co/distilbert/distilgpt2"
                target="_blank"
                rel="noreferrer"
              >
                DistilGPT-2 · Model card and limitations{" "}
                <ArrowUpRight size={13} />
              </a>
              <a
                href="https://huggingface.co/Xenova/distilgpt2"
                target="_blank"
                rel="noreferrer"
              >
                Xenova · Apache-2.0 ONNX conversion <ArrowUpRight size={13} />
              </a>
              <a
                href="https://explorer-neon.vercel.app/"
                target="_blank"
                rel="noreferrer"
              >
                Inspired by Aniket Panara’s Perplexity Explorer{" "}
                <ArrowUpRight size={13} />
              </a>
            </div>
            <Link href="/?mode=model" className="inline-link">
              Run a neural analysis <ArrowRight size={14} />
            </Link>
          </article>
        </div>
      </div>
    </main>
  );
}
