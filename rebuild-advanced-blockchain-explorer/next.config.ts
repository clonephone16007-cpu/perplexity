import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["onnxruntime-node", "gpt-tokenizer"],
  outputFileTracingIncludes: { "/api/analyze": ["./data/distilgpt2/*.onnx"] },
};
export default nextConfig;
