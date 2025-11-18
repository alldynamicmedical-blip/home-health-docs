import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const dictation: string = body.dictation || "";

    if (!dictation || !dictation.trim()) {
      return NextResponse.json(
        { error: "No dictation text provided" },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY server configuration" },
        { status: 500 }
      );
    }

    const prompt = `
You are an expert home health RN writing a detailed, OASIS-style skilled nursing visit note from the following raw dictation. Clean up grammar, keep ALL clinical details, and organize clearly.

Raw dictation:
"""${dictation}"""

Format the output like this, using clear section headers and bullet points:

1. PATIENT / VISIT INFO
   - Patient name, age, diagnoses
   - Code status
   - Pharmacy and providers (PCP, specialists)
   - Time in / time out
   - Living situation and support system

2. SUBJECTIVE (S)
   - Chief complaint
   - Relevant history and symptoms
   - Diet and medication adherence
   - Functional status and safety concerns as reported by patient/caregiver

3. OBJECTIVE (O)
   - Vitals (if mentioned)
   - OASIS-style head-to-toe assessment:
     - Neuro
     - Cardiac
     - Respiratory
     - GI/GU
     - Skin and wounds (with measurements if provided)
     - Musculoskeletal and mobility/assistive devices
     - Pain (location, intensity, what worsens/relieves)
     - Psychosocial / mental status
     - Home safety / environment

4. ASSESSMENT (A)
   - Clinical impressions linking findings to diagnoses
   - Risk factors (falls, infection, readmission, nonadherence, etc.)

5. SKILLED INTERVENTIONS / EDUCATION (I)
   - Skilled nursing care performed this visit
   - Wound care, medication management, assessment, coordination with MD/pharmacy
   - Education topics (diagnosis, meds, diet, safety, red-flag symptoms)
   - Patient/caregiver response and teach-back

6. PLAN (P)
   - Planned skilled nursing visit frequency (e.g., SN 2w4)
   - Ongoing goals and expected outcomes
   - Recommended referrals (PT/OT/MSW/HH aide) if appropriate
   - Discharge plan when appropriate

Keep it professional, concise, and directly usable in a home health chart.
`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are an expert home health nurse." },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI error:", errorText);
      return NextResponse.json(
        { error: "Error generating documentation" },
        { status: 500 }
      );
    }

    const data = await response.json();
    const note =
      data.choices?.[0]?.message?.content ||
      "No note generated. Please try again.";

    return NextResponse.json({ note });
  } catch (err) {
    console.error("Server error:", err);
    return NextResponse.json(
      { error: "Unexpected server error" },
      { status: 500 }
    );
  }
}

