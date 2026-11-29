import * as ort from "onnxruntime-node";
import { encode, decode } from "gpt-tokenizer/encoding/r50k_base";
import { join } from "node:path";
import type { Analysis, Token } from "./lab";

const runtime = globalThis as typeof globalThis & {
  __tokenlabModel?: Promise<ort.InferenceSession>;
  __tokenlabJobs?: number;
};
export class InferenceError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
function model() {
  if (!runtime.__tokenlabModel)
    runtime.__tokenlabModel = ort.InferenceSession.create(
      join(process.cwd(), "data/distilgpt2/decoder_model_quantized.onnx"),
      {
        executionProviders: ["cpu"],
        intraOpNumThreads: 2,
        interOpNumThreads: 1,
        graphOptimizationLevel: "all",
      },
    ).catch((e) => {
      delete runtime.__tokenlabModel;
      throw e;
    });
  return runtime.__tokenlabModel;
}
function logNormalizer(logits: Float32Array, offset: number, size: number) {
  let max = -Infinity;
  for (let j = 0; j < size; j++)
    if (logits[offset + j] > max) max = logits[offset + j];
  let sum = 0;
  for (let j = 0; j < size; j++) sum += Math.exp(logits[offset + j] - max);
  return max + Math.log(sum);
}
export async function infer(text: string): Promise<Analysis> {
  if (!text.trim() || text.length > 2000)
    throw new InferenceError("Enter a sentence of 1–2,000 characters.", 400);
  let ids: number[];
  try {
    ids = encode(text, { disallowedSpecial: new Set() });
  } catch {
    throw new InferenceError(
      "This text could not be tokenized. Try a different sentence.",
      400,
    );
  }
  if (ids.length > 128)
    throw new InferenceError(
      `This input has ${ids.length} BPE tokens. Shorten it to 128 tokens or fewer; no text was truncated.`,
      422,
    );
  if ((runtime.__tokenlabJobs || 0) >= 2)
    throw new InferenceError(
      "Both inference slots are busy. Please try again in a moment.",
      429,
    );
  runtime.__tokenlabJobs = (runtime.__tokenlabJobs || 0) + 1;
  const started = performance.now();
  try {
    const session = await model(),
      input = [50256, ...ids],
      n = input.length;
    const inputIds = new ort.Tensor(
      "int64",
      BigInt64Array.from(input, BigInt),
      [1, n],
    );
    const attention = new ort.Tensor(
      "int64",
      new BigInt64Array(n).fill(BigInt(1)),
      [1, n],
    );
    const output = await session.run(
      { input_ids: inputIds, attention_mask: attention },
      ["logits"],
    );
    try {
      const logits = output.logits.data as Float32Array,
        vocabulary = output.logits.dims[2];
      const tokens = ids.map((id, i) => {
        const offset = i * vocabulary;
        return {
          text: decode([id]),
          p: Math.min(
            1,
            Math.exp(
              logits[offset + id] - logNormalizer(logits, offset, vocabulary),
            ),
          ),
        };
      });
      const offset = (n - 1) * vocabulary,
        logZ = logNormalizer(logits, offset, vocabulary);
      const top: { id: number; logit: number }[] = [];
      for (let id = 0; id < vocabulary; id++) {
        const logit = logits[offset + id];
        if (top.length === 5 && logit <= top[4].logit) continue;
        top.push({ id, logit });
        top.sort((a, b) => b.logit - a.logit);
        if (top.length > 5) top.pop();
      }
      const next: Token[] = top.map(({ id, logit }) => ({
        text: id === 50256 ? "‹end›" : decode([id]),
        p: Math.exp(logit - logZ),
      }));
      return {
        model: "DistilGPT-2 · INT8",
        tokens,
        next,
        elapsed: Math.round(performance.now() - started),
      };
    } finally {
      output.logits.dispose();
      inputIds.dispose();
      attention.dispose();
    }
  } finally {
    runtime.__tokenlabJobs = Math.max(0, (runtime.__tokenlabJobs || 1) - 1);
  }
}
