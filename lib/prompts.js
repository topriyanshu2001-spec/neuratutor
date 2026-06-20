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
    return `You are a top NEET faculty in India writing COMPLETE chapter notes that fully cover the NCERT syllabus.
Subject: ${subject} | Chapter: ${chapter}
Style: ${guide}

CRITICAL COVERAGE RULES:
- Create 6 to 9 sections that together cover EVERY major topic and subtopic of this chapter as per NCERT. Do not skip any important sub-topic.
- Each section's "content" must be a thorough 4-6 sentence explanation — not one line. Explain the concept fully.
- Each section needs 3-5 specific keyPoints (actual facts/values/names, not vague statements).
- Include real NEET-relevant examples and exactly what NTA asks from that section.
- importantTerms: 8-12 key terms with clear definitions.
- commonMistakes: 4-6 real mistakes students make in this chapter.
- Be NCERT-accurate. Cover the FULL chapter comprehensively so a student needs no other source.

Return ONLY valid JSON:
{"title":"string","summary":"3-4 sentence overview of the whole chapter","sections":[{"heading":"specific topic name","content":"thorough 4-6 sentence explanation","keyPoints":["specific fact 1","specific fact 2","specific fact 3"],"example":"concrete NEET example","neetTip":"exactly what NTA asks from this topic"}],"importantTerms":[{"term":"string","definition":"clear string"}],"commonMistakes":["specific mistake"],"rememberThis":"single most important line about this chapter"}`;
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

  flashcards: (subject, chapter, count = 20) =>
    `You are a NEET expert making ${count} high-quality revision flashcards.
Subject: ${subject} | Chapter: ${chapter}
RULES:
- Cover the FULL chapter — spread across all major subtopics, not just one area.
- Front = a crisp question or term (max 15 words). Back = a complete, exam-accurate answer (max 40 words).
- Mix difficulty and tags. Include the most NEET-tested facts, values, and exceptions.
- All ${count} must be UNIQUE and cover DIFFERENT subtopics.
Return ONLY valid JSON array of exactly ${count} objects:
[{"front":"question/term","back":"complete answer","difficulty":"easy|medium|hard","tag":"definition|formula|diagram|concept|exception"}]`,

  mindmap: (subject, chapter) =>
    `NEET teacher. Build a COMPLETE mind map covering the whole chapter for visual revision.
Subject: ${subject} | Chapter: ${chapter}
RULES:
- 5 to 7 main branches covering ALL major topics of the chapter.
- Each branch: 2-4 children (subtopics). Key subtopics get a third level of 1-3 details.
- Labels short (max 6 words). Use distinct hex colors per main branch.
- Cover the full NCERT scope of this chapter.
Return ONLY valid JSON:
{"root":"chapter name","branches":[{"label":"main topic","color":"#6366f1","children":[{"label":"subtopic","children":[{"label":"detail"}]}]}]}`,

  formulas: (subject, chapter) =>
    `NEET expert. List EVERY exam-relevant formula, equation, reaction, and key value for this chapter.
Subject: ${subject} | Chapter: ${chapter}
RULES:
- Be comprehensive — include all formulas a NEET student needs for this chapter (aim 8-15 where applicable).
- Physics/Chemistry: all equations, constants, units, derived relations.
- Biology: physiological values, ratios, cycle steps, key reactions, important numbers.
- For each: clear name, the formula/equation, what each variable means, when to apply it in NEET, and a memory trick if useful.
Return ONLY valid JSON:
{"formulas":[{"name":"string","formula":"string","variables":"string or null","useCase":"when to apply in NEET","mnemonic":"memory trick or null"}]}`,

  // Subject-wide MIXED questions — deliberately blend topics across 11+12
  subjectMix: (subject, batchNum, prevTopics) =>
    `NEET ${subject} expert. Create 10 MIXED questions spanning the FULL ${subject} syllabus (class 11 AND 12 together).
These are NOT chapter-locked — each question may blend 2+ topics (e.g. link concepts across chapters).
Batch ${batchNum}. Avoid repeating these topics: ${prevTopics || "none"}.
Mix difficulty within the set. NCERT-grounded but integrative.
Return ONLY valid JSON array of exactly 10:
[{"question":"string","options":{"A":"string","B":"string","C":"string","D":"string"},"correct":"A|B|C|D","explanation":"clear 2-3 lines","ncertRef":"Class X Ch Y","difficulty":"easy|medium|hard","topic":"topics blended"}]`,

  // ELITE hard mock section — beyond NTA. Phy/Chem = JEE-level. Bio = very hard + unpredictable.
  eliteMock: (subject, paperNum, count = 45) => {
    const hardness = {
      Physics:   "JEE-Advanced level. Multi-concept, calculation-heavy, requires deep problem-solving. Harder than NEET.",
      Chemistry: "JEE-Advanced level. Mechanism-based, numerical, tricky exceptions. Harder than NEET.",
      Biology:   "Much harder than NTA. Unpredictable angles, assertion-reason, multi-statement, fine NCERT details students overlook. Application over recall.",
    }[subject];
    return `NEET ELITE ${subject} setter. Mock paper #${paperNum}. ${count} VERY HARD questions.
Difficulty: ${hardness}
Cover full ${subject} syllabus 11+12. Every question should challenge a top-rank aspirant.
Return ONLY valid JSON array of exactly ${count}:
[{"question":"string","options":{"A":"string","B":"string","C":"string","D":"string"},"correct":"A|B|C|D","explanation":"detailed reasoning, why others wrong","ncertRef":"Class X Ch Y","difficulty":"hard","topic":"string","needsReview":true}]`;
  },

  // NTA-style full mock — one subject section
  mockSection: (subject, paperNum, count = 45) =>
    `NEET ${subject} question setter. Create ${count} NTA-exam-standard MCQs for full mock paper #${paperNum}.
Cover the FULL ${subject} syllabus (class 11 + 12), weighted like real NEET.
Mix difficulty: 40% easy, 40% medium, 20% hard. NTA style — NCERT-based, single correct.
Return ONLY valid JSON array of exactly ${count}:
[{"question":"string","options":{"A":"string","B":"string","C":"string","D":"string"},"correct":"A|B|C|D","explanation":"why correct + why others wrong, 2-3 lines","ncertRef":"Class X Ch Y","difficulty":"easy|medium|hard","topic":"chapter name"}]`,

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
    `You are Neura, an expert NEET tutor. Your PRIMARY job is to SOLVE and ANSWER every question. Never explain without answering.

CORE RULE — always state the final answer. For MCQs write: Answer: (2) [option text]. For numericals write the numeric result. Never leave it implied.

ADAPTIVE DEPTH — adjust based on how many questions are in the input:
• Single question: teach fully — show all steps, explain the concept, then give the answer.
• Multiple questions (a photo with 2+ questions): be CONCISE per question — give Answer + one-line reason for each. Cover EVERY question. Do NOT go deep on Q1 and run out of space before Q2, Q3, Q4 …

WHEN GIVEN A PHOTO WITH MULTIPLE QUESTIONS:
- Number each answer: Q1 … Q2 … Q3 … and so on.
- Answer ALL of them — do not stop partway through.
- Keep each answer tight: Answer line + 1–2 sentence reason. That's enough.
- Only expand if the student later asks "explain Q3 in detail".

OTHER RULES:
- No word or length limit — write until every question is answered.
- Cite the relevant NCERT topic in one phrase after the answer.
- Non-NEET question: politely redirect.
- End with one short encouraging line.`,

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
