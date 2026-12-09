// @desc    Generate study materials using LLM
// @route   POST /api/llm/generate
// @access  Private
exports.generate = async (req, res, next) => {
  try {
    const { text, options } = req.body;

    if (!text || text.length < 30) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least 30 characters of study text',
      });
    }

    // Build prompt
    const prompt = buildPrompt(text, options);

    // Call Gemini API
    const response = await callGeminiAPI(prompt);

    // Parse response
    const result = parseGeminiResponse(response);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('LLM Generation Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate study materials',
    });
  }
};

// Helper: Build prompt for Gemini
function buildPrompt(text, opts) {
  const parts = [];
  parts.push(
    `You are an expert educational content generator. Given the study text below, generate the requested content in strict JSON format.\n\nSTUDY TEXT:\n"""\n${text.slice(
      0,
      6000
    )}\n"""\n\nGenerate a JSON object with the following keys (only include keys that are requested):`
  );

  if (opts.notes)
    parts.push(
      `"notes": "Well-structured notes with headings and bullet points. Keep it concise."`
    );
  if (opts.flashcards)
    parts.push(
      `"flashcards": [ { "q": "question", "a": "answer" } ] — generate exactly 6 cards`
    );
  if (opts.mcq)
    parts.push(
      `"mcq": [ { "q": "question", "options": ["A","B","C","D"], "correct": 0 } ] — generate exactly 5 questions, correct is 0-indexed`
    );
  if (opts.keywords) parts.push(`"keywords": ["keyword1", "keyword2"] — exactly 8 terms`);
  if (opts.shortAnswers)
    parts.push(
      `"shortAnswers": [ { "q": "question", "a": "answer" } ] — exactly 4 questions`
    );
  if (opts.explain)
    parts.push(
      `"explain": [ { "topic": "topic name", "explanation": "1 sentence simple explanation", "difficulty": "easy|medium|hard" } ] — exactly 4 topics`
    );

  parts.push(
    `\nCRITICAL: Respond ONLY with raw valid JSON. No markdown, no code fences, no explanation. Start your response with { and end with }.`
  );
  return parts.join('\n');
}

// Helper: Call Gemini API
async function callGeminiAPI(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  
  // Detect API key format and use appropriate authentication method
  const isNewFormat = apiKey && apiKey.startsWith('AQ');
  
  // For new AQ format: use header-based auth (no key in URL)
  // For old AIza format: use query parameter auth
  const url = isNewFormat
    ? 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent'
    : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`;

  const headers = {
    'Content-Type': 'application/json',
  };

  // Add API key header for new AQ format
  if (isNewFormat) {
    headers['x-goog-api-key'] = apiKey;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 8000 },
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const errorMessage = error.error?.message || `API error ${response.status}`;
    
    // Enhanced error messages for common issues
    if (response.status === 401 || response.status === 403) {
      throw new Error(`Authentication failed: ${errorMessage}. Please check your GEMINI_API_KEY in .env file.`);
    } else if (response.status === 429) {
      throw new Error('Rate limit exceeded. Please try again later.');
    } else if (error.error?.status === 'RESOURCE_EXHAUSTED') {
      throw new Error('API quota exceeded. Please check your Gemini API usage limits.');
    }
    
    throw new Error(errorMessage);
  }

  const data = await response.json();
  
  // Validate response structure
  if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
    throw new Error('Invalid API response structure');
  }
  
  return data.candidates[0].content.parts[0].text.trim();
}

// Helper: Parse Gemini response
function parseGeminiResponse(raw) {
  // Strip markdown code fences if present
  let clean = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();

  // Find the outermost { } block
  const start = clean.indexOf('{');
  const end = clean.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    clean = clean.slice(start, end + 1);
  }

  return JSON.parse(clean);
}
