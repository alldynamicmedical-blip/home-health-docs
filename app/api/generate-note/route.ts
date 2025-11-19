import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const dictation: string = body?.dictation || "";

    if (!dictation || !dictation.trim()) {
      return NextResponse.json(
        { error: "No dictation text provided." },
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
You are an experienced home health RN completing a **detailed, OASIS-style skilled nursing visit note**.

You are given the nurse's free-text dictation below. This dictation may include:
- Patient name, age, sex
- Address / living situation
- Diagnosis and health history
- Diet
- Pharmacy location
- Primary MD and specialists
- Emergency contact
- Code status
- Chief complaint
- Time in / time out
- Functional status, mobility, ADLs/IADLs
- Psychosocial concerns and support system
- Head-to-toe assessment (neuro, cardiac, resp, GI/GU, skin, wounds, musculoskeletal, pain, etc.)
- Education provided and skilled interventions performed
- Patient response
- Recommended visit frequency and plan

TASK:
1. Extract and organize ALL clinically relevant information from the dictation.
2. Fill in a **thorough but readable OASIS-style note**, using bullet points and short phrases.
3. If something is not clearly stated in the dictation, write "Not reported" instead of making it up.
4. **Always include emergency contact information** in the Social/Support section:
   - If dictation mentions an emergency contact, restate it clearly.
   - If not mentioned, write "Emergency contact: Not reported."
5. Do NOT leave out important details like diet, pharmacy, MD name, or code status if they appear in the dictation.

FORMAT THE OUTPUT EXACTLY LIKE THIS (use bullet points):

VISIT INFORMATION
- Visit type: Skilled nursing visit
- Date of visit: (if mentioned, otherwise "Not reported")
- Time in: (from dictation or "Not reported")
- Time out: (from dictation or "Not reported")

PATIENT / DEMOGRAPHIC INFO
- Name: ...
- Age / sex: ...
- Address / living situation: ...
- Primary language: (if mentioned, else "Not reported")

PHYSICIANS / PHARMACY
- Primary MD: ...
- Specialists: ...
- Pharmacy: ...
- Diet: ...

EMERGENCY CONTACT / SOCIAL SUPPORT
- Emergency contact: (name, relation, phone OR "Not reported")
- Lives with: ...
- Support system: ...
- Psychosocial / mood / coping: ...

CODE STATUS / ADVANCE DIRECTIVES
- Code status: ...
- Advance directives on file: (if mentioned, else "Not reported")

CHIEF COMPLAINT / REASON FOR VISIT
- ...

HEALTH HISTORY / DIAGNOSES
- Primary diagnosis: ...
- Other significant history: ...

FUNCTIONAL STATUS / MOBILITY / ADLs
- Mobility / gait / assistive devices: ...
- Transfers: ...
- ADLs (bathing, dressing, toileting, feeding): ...
- IADLs (shopping, meds, finances, etc.): ...

HEAD-TO-TOE ASSESSMENT
NEURO
- LOC, orientation, speech, cognition: ...

CARDIOVASCULAR
- HR, rhythm, edema, chest pain, etc.: ...

RESPIRATORY
- Breath sounds, SOB, cough, O2 use, etc.: ...

GI / GU
- Appetite, bowel pattern, bladder function, continence: ...

SKIN / WOUNDS
- Skin condition, wounds, pressure injuries, dressings: ...

MUSCULOSKELETAL / PAIN
- Strength, ROM, fall risk, pain location/score: ...

OTHER SYSTEMS
- Any other notable findings: ...

SKILLED NURSING INTERVENTIONS THIS VISIT
- ...
- ...

PATIENT / CAREGIVER EDUCATION
- Topics taught: ...
- Teach-back / understanding: ...

PATIENT RESPONSE / TOLERANCE
- ...

PLAN / FREQUENCY / COORDINATION
- Recommended SN visit frequency: ...
- Other disciplines (PT/OT/MSW/HH Aide): ...
- MD notified / coordination of care: ...
- Safety plan, red flag symptoms reviewed: ...

Now here is the raw dictation to convert:

"""${dictation}"""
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
          { role: "system", content: "You are an expert home health RN who writes clear, compliant, OASIS-style documentation." },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 900, // allow a longer, more detailed note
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


