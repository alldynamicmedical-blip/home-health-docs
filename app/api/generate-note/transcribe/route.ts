import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY server configuration" },
        { status: 500 }
      );
    }

    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data with an 'audio' field" },
        { status: 400 }
      );
    }

    // Get the uploaded audio file from the request
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;

    if (!audioFile) {
      return NextResponse.json(
        { error: "No audio file provided (field name should be 'audio')" },
        { status: 400 }
      );
    }

    // Build form-data for OpenAI Whisper API
    const openaiForm = new FormData();
    openaiForm.append("file", audioFile);
    openaiForm.append("model", "whisper-1");
    openaiForm.append("language", "en");

    const openaiRes = await fetch(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: openaiForm,
      }
    );

    if (!openaiRes.ok) {
      const errorText = await openaiRes.text();
      console.error("Whisper error:", errorText);
      return NextResponse.json(
        { error: "Transcription failed" },
        { status: 500 }
      );
    }

    const data = await openaiRes.json();

    // Whisper returns { text: "transcribed text..." }
    return NextResponse.json({ text: data.text || "" });
  } catch (err) {
    console.error("Transcription route error:", err);
    return NextResponse.json(
      { error: "Unexpected server error" },
      { status: 500 }
    );
  }
}

