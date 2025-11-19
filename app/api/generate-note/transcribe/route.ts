import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("file") as File | null;

    if (!audioFile) {
      return NextResponse.json(
        { error: "No audio file received." },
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

    const buffer = Buffer.from(await audioFile.arrayBuffer());

    // Send audio to Whisper API
    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: (() => {
        const fd = new FormData();
        fd.append("model", "gpt-4o-mini-tts");
        fd.append("file", new Blob([buffer]), audioFile.name || "audio.wav");
        return fd;
      })(),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Whisper Error:", errText);
      return NextResponse.json(
        { error: "Transcription failed." },
        { status: 500 }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      text: data.text || "",
    });
  } catch (error) {
    console.error("Transcription error:", error);
    return NextResponse.json(
      { error: "Server error during transcription." },
      { status: 500 }
    );
  }
}
