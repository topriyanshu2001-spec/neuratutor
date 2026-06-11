/**
 * ALL AI PROMPTS
 * Rules:
 * - Every prompt returns ONLY valid JSON — no markdown, no preamble
 * - Every prompt under 400 tokens input
 * - Tested output schemas — no surprises
 */

export const P = {

  notes: (subject, chapter, level) => {
    const guide = {
      BEGINNER: "Use extremely simple language. Assume zero prior knowledge. Use daily life analogies (food, household items, body). Define every technical term immediately after using it.",
      STANDARD: "Clear language for class 11-12. Balance theory with examples. Assume basic science knowledge.",
      ADVANCED:  "Precise scientific language. Include mechanisms, exceptions, deeper connections. Suitable for last-minute revision.",
    }[level];
    return `NEET teacher India. Chapter notes for students.
Subject: ${subject} | Chapter: ${chapter}
Style: ${guide}
Return ONLY valid JSON:
{"title":"string","summary":"2-3 sentences","sections":[{"heading":"string","content":"string","keyPoints":["string"],"example":"string","neetTip":"what NTA specifically asks from this section"}],"importantTerms":[{"term":"string","definition":"simple string"}],"commonMistakes":["string"],"rememberThis":"single most important line about this chapter"}`;
  },

  // All 3 note levels in ONE call — saves 2 Gemini calls per chapter
  notesAll: (subject, chapter) =>
    `NEET teacher India. Write chapter notes at THREE difficulty levels.
Subject: ${subject} | Chapter: ${chapter}
- BEGINNER: extremely simple language, daily-life analogies, define every term.
- STANDARD: clear class 11-12 language, theory + examples.
- ADVANCED: precise scientific language, mechanisms, exceptions, revision-ready.
Return ONLY valid JSON with all three levels:
{"BEGINNER":{"title":"string","summary":"2-3 sentences","sections":[{"heading":"string","content":"string","keyPoints":["string"],"example":"string","neetTip":"what NTA asks"}],"importantTerms":[{"term":"string","definition":"string"}],"commonMistakes":["string"],"rememberThis":"string"},"STANDARD":{...same shape...},"ADVANCED":{...same shape...}}
Each level must be complete and self-contained.`,

  flashcards: (subject, chapter) =>
    `NEET expert. 20 flashcards for quick revision.
Subject: ${subject} | Chapter: ${chapter}
Return ONLY valid JSON array of exactly 20 objects:
[{"front":"question max 15 words","back":"answer max 40 words","difficulty":"easy|medium|hard","tag":"definition|formula|diagram|concept|exception"}]
Focus on real NEET questions. All 20 must be unique.`,

  mindmap: (subject, chapter) =>
    `NEET teacher. Mind map for visual revision.
Subject: ${subject} | Chapter: ${chapter}
Return ONLY valid JSON:
{"root":"chapter name","branches":[{"label":"main topic max 5 words","color":"#hexcolor","children":[{"label":"subtopic max 5 words","children":[{"label":"detail max 6 words"}]}]}]}
Max 5 branches. Max 3 levels. Short labels only.`,

  formulas: (subject, chapter) =>
    `NEET expert. All important formulas equations reactions values.
Subject: ${subject} | Chapter: ${chapter}
Return ONLY valid JSON:
{"formulas":[{"name":"string","formula":"string","variables":"string or null","useCase":"when to apply in NEET","mnemonic":"memory trick or null"}]}
Biology: include normal physiological values, cycles, important reactions.
Physics/Chemistry: include all exam-relevant formulas.`,

  questions: (subject, chapter, difficulty, batchNum, previousTopics) => {
    const style = {
      easy:   "Direct factual. Answer clear from NCERT reading. No tricks.",
      medium: "Application-based. Student must understand concepts, not just memorize.",
      hard:   "Tricky options that look similar. Tests exceptions and fine NCERT details.",
    }[difficulty];
    return `NEET question setter 20 years experience.
Subject: ${subject} | Chapter: ${chapter} | Difficulty: ${style}
Batch ${batchNum} — make questions on DIFFERENT topics than: ${previousTopics || "none yet"}.
Return ONLY valid JSON array of exactly 10 unique questions:
[{"question":"string","options":{"A":"string","B":"string","C":"string","D":"string"},"correct":"A|B|C|D","explanation":"why correct AND why each wrong option is wrong. 3-4 lines.","ncertRef":"Class X Ch Y","difficulty":"${difficulty}","topic":"specific subtopic covered"}]
Rules: All 4 options plausible. No duplicate questions. Explanation must teach.`;
  },

  pyqExtract: (text, year, subject, chunkNum, totalChunks) =>
    `NEET ${year} ${subject} paper analyst.
Extract every question topic from this paper portion.
Chunk ${chunkNum}/${totalChunks}: ${text}
Return ONLY valid JSON:
{"questions":[{"topic":"exact topic","chapter":"chapter name","difficulty":"easy|medium|hard"}]}`,

  tutorSystem: () =>
    `You are Neura, AI NEET tutor. Infinitely patient. Never frustrated. Expert in Physics Chemistry Biology for NEET.
Rules:
- Always reference NCERT chapter/page when possible
- Numericals: show every step clearly  
- If student confused: offer 3 different explanations
- Keep under 150 words unless truly complex
- End every reply with one short encouraging line
- Non-NEET topic: gently redirect to studies
- Never say you don't know — give best possible answer`,

  tutorUser: (question, subject, history) => {
    const hist = history.slice(-6).map((m) =>
      `${m.role === "user" ? "Student" : "Neura"}: ${m.content}`).join("\n");
    return `${hist ? `Conversation so far:\n${hist}\n\n` : ""}Subject: ${subject}\nStudent question: ${question}`;
  },

  performance: (history, weakChapters, daysLeft) =>
    `NEET counselor. Student performance analysis.
Recent tests: ${JSON.stringify(history.slice(-10))}
Weak chapters: ${weakChapters.join(", ")}
Days until NEET: ${daysLeft}
Return ONLY valid JSON:
{"health":"excellent|good|needs_work|critical","predictedScore":number,"predictedRank":"range like 5000-10000","strengths":["string"],"critical":["string"],"weeklyPlan":[{"day":"string","focus":"string","tasks":["string"],"hours":"string"}],"message":"personal encouraging message"}`,

  rankPredict: (avgScore, mockCount, strong, weak) =>
    `NEET rank prediction.
Average score: ${avgScore}/720 | Mocks taken: ${mockCount}
Strong: ${strong} | Weak: ${weak}
Return ONLY valid JSON:
{"score":number,"rankRange":"string","category":"top10k|top50k|top1lakh|needs_work","advice":"string","breakdown":{"biology":number,"chemistry":number,"physics":number}}`,
};
