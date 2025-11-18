import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { rawInput } = body;

    if (!rawInput || typeof rawInput !== "string") {
      return NextResponse.json(
        { error: "No dictation text provided" },
        { status: 400 }
      );
    }

    const prompt = `
You are an expert home health RN creating a detailed, OASIS-style skilled nursing visit note from a nurse's free-text dictation.

NURSE DICTATION (VERBATIM):
""" 
${rawInput}
"""

TASK:
Carefully read the dictation and extract all available details. Do NOT invent or guess anything that is not stated. If something truly is not mentioned, leave that part out rather than writing "not provided."

Produce a structured, user-friendly OASIS-style note with clear headings and bullet points, using only information found in the dictation. Use this general structure:

1. Patient / Background
   - Name / age / gender (only if stated)
   - Address / living situation / support system
   - Primary diagnosis and key comorbidities
   - Code status, diet, pharmacy location

2. Visit Information
   - Visit type (e.g., SN routine visit, SOC, ROC)
   - Time in and time out
   - Physician name and clinic
   - Recent hospitalization or MD follow-up
   - Chief complaint / reason for visit
   - Orders or MD notes referenced in the visit

3. OASIS-Style Assessment (Head-to-Toe)
   - Neuro / cognition / orientation
   - Cardiac / vital signs
   - Respiratory
   - GI / GU (bowel, bladder, appetite)
   - Skin and wounds (location, description, drainage, treatment)
   - Musculoskeletal / mobility / transfers / assistive devices
   - Pain (location, intensity, characteristics, what worsens/relieves)
   - Safety risks (falls, home environment, oxygen, equipment)

4. Psychosocial and Environment
   - Mood, coping, anxiety/depression if mentioned
   - Support system, caregiver involvement
   - Financial, cultural, or spiritual factors if stated
   - Home safety concerns and teaching

5. Skilled Nursing Interventions Performed
   - Assessment tasks completed
   - Wound care performed and supplies used
   - Medication review / reconciliation (include pharmacy if stated)
   - Teaching and education (disease process, meds, diet, safety, equipment)
   - Coordination with MD, office, pharmacy, or other disciplines

6. Patient Response and Understanding
   - How the patient tolerated the visit and interventions
   - Verbalized understanding or need for reinforcement
   - Any barriers to learning or adherence noted

7. Plan and Frequency
   - Planned skilled nursing visit frequency (e.g., SN 2w4)
   - Referrals or recommendations (PT/OT/MSW, pain management, MD follow-up)
   - Specific goals or outcomes being worked toward
   - Any instructions for next nurse visit

Format everything in clean headings and bullet points for easy charting. Keep the language professional and consistent with home health and OASIS documentation standards. Do not include any placeholder phrases like "not provided." Only use information that actually appears in the dictation.
    `;

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY server configuration" },
        { status: 500 }
      );
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are an expert home health nurse who writes detailed OASIS-style documentation." },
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
    const note = data.choices?.[0]?.message?.content || "No note generated.";

    return NextResponse.json({ note });
  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json(
      { error: "Unexpected server error" },
      { status: 500 }
    );
  }
}
