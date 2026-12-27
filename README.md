# SameQuestion

**Are students taking the same exam in different languages being asked the same question?**

SameQuestion compares an English multiple-choice question with its Tamil translation. It flags possible differences in meaning, numbers, units, options and answer keys, so a teacher can check them before the exam is used.

Built for ForgeHacks December 2026, **AI + Education** track.

![SameQuestion showing an English question that asks "Which is not even?" beside a Tamil version with the "not" missing](docs/screenshot.jpg)

## The problem

One missing word can change a question. If "Which is **not** even?" is translated as "Which is even?", the Tamil answer changes but the answer key doesn't.

Translation errors have reached real exams. In NEET 2018, India's medical entrance exam, 49 questions in the Tamil paper were disputed. "Cheetah" was printed as "Sita". The Supreme Court set aside the extra marks a lower court had awarded, and said that "the translation must be accurate" ([2018 judgment](https://api.sci.gov.in/supremecourt/2018/25770/25770_2018_Judgement_22-Nov-2018.pdf)).

SameQuestion is for teachers, exam writers and translators who want another check before a human signs off.

## How it works

```mermaid
flowchart LR
  A[English and Tamil question] --> B[Rule checks]
  A --> C[Option matching]
  A --> D[AI answers each version<br/>without the key]
  A --> E[AI compares the meaning]
  C --> F[Compare answers]
  D --> F
  B --> G[Findings]
  E --> G
  F --> G
  G --> H[Teacher or fluent reader decides]
```

1. **Rule checks** compare numbers, units, symbols, negation, some opposite terms, options and keys. For supported maths and science patterns, the app works out the answer itself.
2. **Option matching** pairs English and Tamil choices, even when their order differs. Exact matches come first, then AI suggestions, which a reviewer can confirm or replace.
3. **Independent answers:** a local AI answers the English and Tamil versions separately, without the answer key. For worded questions it repeats this with the options in a different order. Inconsistent answers go to manual review.
4. **Meaning check:** a local AI compares the two versions and must quote the words it thinks changed. The app rejects quotes that don't appear in the question.
5. **Correction test:** for questions the rules can solve, the app tests a proposed fix, a harmless spacing change and the original error put back.
6. **Human review:** the reviewer records a decision and exports the results. Reader mode hides the keys and findings, so a second reader can judge independently.

The app can also read PDFs, use OCR on scanned pages, and save teacher-approved terms.

### Where AI is used

| Task | Model |
|---|---|
| Answer each version | `qwen3:4b-instruct` |
| Cross-check those answers | `qwen3:1.7b` |
| Compare meaning | `qwen3.5:4b` |
| Suggest option matches | `qwen3-embedding:0.6b` |
| Translate Tamil back to English (optional) | IndicTrans2, ONNX version |
| Second opinion (optional, off by default) | OpenAI `gpt-4.1-mini` |

The rule checks, option matching, answer comparison and correction test are this project's own code.

## Try it

### Quick look, no installation

Download [`SameQuestion-Offline.html`](SameQuestion-Offline.html) and open it in a desktop browser. It has the example questions and rule checks, but no AI or PDF reading.

### Full version

You need [Node.js 24](https://nodejs.org/) and [Ollama](https://ollama.com/). No API key is needed.

1. Download the AI models (several GB):

   ```
   ollama pull qwen3:4b-instruct
   ollama pull qwen3:1.7b
   ollama pull qwen3.5:4b
   ollama pull qwen3-embedding:0.6b
   ```

2. Start the app from this folder:

   ```
   node server.js
   ```

3. Open <http://127.0.0.1:4325/>.

**Optional extras**

- **PDF and OCR:** run `npm ci --ignore-scripts`, then restart the app.
- **Back-translation (Windows):** with Python 3.12 or newer, run `python setup-indic.py`.
- **OpenAI second opinion:** set `OPENAI_API_KEY` before starting the app. Each question needs your approval before it is sent, and OpenAI may charge you.

### A short tour

1. Open Question 1. "Not" is missing in Tamil, so the supported answer changes from 3 to 2 and 4.
2. Under **Suggested corrections**, select **Use draft**, then look at the findings again.
3. Open Question 7. The options were reordered, but "both A and C" wasn't updated.
4. Open Question 10. "1 kg" and "1000 g" are treated as equal quantities.

The example questions were written for this demo. Question 8 reconstructs the kind of error reported in NEET 2018; it isn't the original question.

## Privacy

By default, the app sends questions only to AI models on your computer. The one exception is the optional OpenAI check, which leaves out answer keys and reviewer notes. This is a prototype and hasn't had a security audit, so don't use it with confidential exam papers.

## Tests

These tests don't need any AI models:

```
node test.js
node arithmetic-test.js
node compare-test.js
node lab-test.js
node desk-test.js
node meaning-test.js
node meaning-ui-test.js
```

They check the code using fixed examples and simulated AI replies. They don't measure accuracy on real exams.

## Limitations

- **Accuracy hasn't been measured.** There is no benchmark result yet.
- **A finding isn't proof.** Small AI models make mistakes, especially in Tamil. Different answers may come from the AI, not the translation.
- **No finding doesn't mean the translation is correct.** A fluent reader must still check it.
- **AI answers don't show how students would understand a question,** or how hard they would find it.
- The Tamil examples still need review by a fluent reader.
- The rules and correction test cover a limited set of question patterns.
- Only English and Tamil are supported.

## What's next

- Compare each supplied translation with fresh ones, to help separate translation errors from AI mistakes.
- Measure accuracy on a reviewed set of 300 questions, against simpler methods and a single strong AI model.
- Test it with teachers and fluent Tamil readers.
- Add more languages.

## Credits

**Models and tools:** [Qwen](https://github.com/QwenLM), [Ollama](https://github.com/ollama/ollama), [IndicTrans2](https://github.com/AI4Bharat/IndicTrans2) by AI4Bharat through this [ONNX conversion](https://huggingface.co/hari31416/indictrans2-indic-en-dist-200M-ONNX-int8), [PDF.js](https://github.com/mozilla/pdf.js), [Tesseract.js](https://github.com/naptha/tesseract.js), [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas), [ONNX Runtime](https://github.com/microsoft/onnxruntime), [SentencePiece](https://github.com/google/sentencepiece) and [NumPy](https://github.com/numpy/numpy).

**Related work:** comparing AI answers across languages isn't new. See [Spanish and LLM Benchmarks](https://arxiv.org/abs/2406.17789), [AskQE](https://arxiv.org/abs/2504.11582) and [FinalKey](https://github.com/kvk-code/finalkey).

**AI assistance:** AI tools, including Claude Code, were used for research, planning, coding, testing and this README.
