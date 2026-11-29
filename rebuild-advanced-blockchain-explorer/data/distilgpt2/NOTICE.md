# DistilGPT-2 inference asset

DistilGPT-2 was developed by Hugging Face. Its weights are Apache-2.0 licensed. This application uses Xenova's quantized ONNX conversion, not a hosted prediction service.

- Model card: https://huggingface.co/distilbert/distilgpt2
- Conversion: https://huggingface.co/Xenova/distilgpt2
- Revision: a41c10485c18a64b6606729b6a082330cbd8f49e
- Asset: onnx/decoder_model_quantized.onnx
- SHA-256: 1d3ab4d7e08ca9b8ea9a42dda13a05b7ff0f1b0c9bdc4f6eba27e7f0ceff8431
- License: see LICENSE in this directory.

TokenLab scores up to 128 byte-pair tokens with a document-start token (50256) as initial context. The initial context is not counted in the loss. Each actual token is scored against the previous position's complete 50,257-way output distribution. No end token is appended. All model probabilities originate from an actual forward pass. Quantization may cause small differences from full-precision results.
