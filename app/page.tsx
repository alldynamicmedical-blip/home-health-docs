"use client";

import React, { useEffect, useRef, useState } from "react";

export default function Home() {
  const [dictation, setDictation] = useState("");
  const [generatedNote, setGeneratedNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  // Keep a reference to the SpeechRecognition instance
  const recognitionRef = useRef<any | null>(null);

  // Set up SpeechRecognition on the client
  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    setIsSupported(true);

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        if (result.isFinal) {
          finalTranscript += transcript + " ";
        }
      }

      if (finalTranscript) {
        setDictation((prev) =>
          prev
            ? `${prev.trim()} ${finalTranscript.trim()}`
            : finalTranscript.trim()
        );
      }
    };

    recognition.onend = () => {
      // Automatically mark recording as stopped when recognition ends
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, []);

  const handleStartRecording = () => {
    if (!isSupported || !recognitionRef.current) return;
    if (isRecording) return;

    setErrorMsg("");
    setIsRecording(true);
    try {
      recognitionRef.current.start();
    } catch (err) {
      // Some browsers throw if start() is called twice
      console.error("Error starting recognition:", err);
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch (err) {
      console.error("Error stopping recognition:", err);
    }
    setIsRecording(false);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setGeneratedNote("");

    try {
      const res = await fetch("/api/generate-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // IMPORTANT: this sends your full dictation text to the backend
        body: JSON.stringify({ dictation }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to generate note");
      }

      const data = await res.json();
      setGeneratedNote(data.note || "No note generated.");
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex justify-center p-4">
      <div className="w-full max-w-4xl bg-white shadow-md rounded-2xl p-6 space-y-6">
        <h1 className="text-2xl font-semibold">
          Home Health AI Documentation – Dictation MVP
        </h1>
        <p className="text-sm text-slate-600">
          Dictate your full skilled nursing visit note in one box (include
          patient name, age, diagnosis, OASIS-style details, diet, pharmacy
          location, doctor notes, time in/out, frequency, etc.), then click
          &quot;Generate Note&quot; to format it.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <section className="space-y-2">
            <label className="font-semibold text-sm block">
              Dictation (free text or voice)
            </label>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleStartRecording}
                disabled={!isSupported || isRecording}
                className="px-3 py-2 rounded-xl text-sm text-white bg-blue-600 disabled:opacity-50"
              >
                {isRecording ? "Recording..." : "Start Recording"}
              </button>
              <button
                type="button"
                onClick={handleStopRecording}
                disabled={!isRecording}
                className="px-3 py-2 rounded-xl text-sm text-white bg-red-600 disabled:opacity-50"
              >
                Stop Recording
              </button>
              {!isSupported && (
                <span className="text-xs text-red-600">
                  Browser does not support speech recognition (try Chrome).
                </span>
              )}
            </div>

            <textarea
              value={dictation}
              onChange={(e) => setDictation(e.target.value)}
              placeholder="Example: SN visit for John Doe, 72 y/o male with CHF and DM2. Time in 1400, time out 1530. Patient lives alone in 1-story home, daughter checks in twice weekly. Pharmacy is CVS on Main St in Pasadena. Primary MD Dr. Smith, cardiology Dr. Lee. Patient on low-sodium diet, reports fair adherence. Code status Full Code. Chief complaint shortness of breath with exertion and bilateral leg swelling. Health history includes CHF, DM2, HTN, CKD stage 3..."
              className="w-full border rounded-xl p-3 min-h-[220px] resize-vertical"
            />
          </section>

          <div className="flex justify-end items-center gap-4">
            {errorMsg && (
              <p className="text-sm text-red-600 max-w-xs text-right">
                {errorMsg}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || !dictation.trim()}
              className="px-4 py-2 rounded-xl border bg-slate-900 text-white text-sm disabled:opacity-60"
            >
              {loading ? "Generating..." : "Generate Note"}
            </button>
          </div>
        </form>

        <section className="space-y-2">
          <h2 className="font-semibold text-lg">Generated OASIS-Style Note</h2>
          <textarea
            readOnly
            value={generatedNote}
            placeholder="Your AI-generated OASIS-style skilled nursing note will appear here."
            className="w-full border rounded-xl p-3 min-h-[260px] whitespace-pre-wrap"
          />
        </section>
      </div>
    </main>
  );
}
