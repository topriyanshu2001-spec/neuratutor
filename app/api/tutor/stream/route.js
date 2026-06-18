/**
 * /api/tutor/stream/route.js
 * Streams AI tutor response to student
 * Always under 10s — safe for Vercel free forever
 */

import { getServerSession } from "next-auth";
import { authOptions }      from "@/lib/auth";
import { streamTutor }      from "@/lib/ai-engine";
import prisma               from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const { question, subject, history, image, imageMime } = body;

  // A request is valid if there's text OR an uploaded image. Image-only doubts
  // (a photo with no typed text) are common, so don't require `question`.
  if (!question?.trim() && !image) {
    return new Response("Question or image is required", { status: 400 });
  }

  // When the student uploads an image without typing anything, give the model
  // a sensible default instruction so the prompt isn't blank.
  const effectiveQuestion = question?.trim()
    ? question
    : "Solve and explain the question(s) in this image, step by step.";

  // Save student message
  await prisma.chatMessage.create({
    data: {
      userId:   session.user.id,
      role:     "user",
      content:  question?.trim() ? question : "[Image uploaded]",
      subject:  subject || null,
    },
  }).catch(() => {});

  try {
    const stream  = await streamTutor(effectiveQuestion, subject || "General", history || [], image || null, imageMime || "image/jpeg");
    const encoder = new TextEncoder();
    let   full    = "";

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.text();
            full += text;
            controller.enqueue(encoder.encode(text));
          }

          // Save AI response (non-blocking)
          prisma.chatMessage.create({
            data: {
              userId:  session.user.id,
              role:    "assistant",
              content: full,
              subject: subject || null,
            },
          }).catch(() => {});

          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type":           "text/plain; charset=utf-8",
        "Transfer-Encoding":      "chunked",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control":          "no-cache",
      },
    });

  } catch (err) {
    console.error("Tutor stream error:", {
      message: err.message,
      status:  err.status  ?? err.statusCode ?? "n/a",
      code:    err.code    ?? "n/a",
      stack:   err.stack?.split("\n").slice(0, 3).join(" | "),
    });
    return new Response(
      "Neura is temporarily unavailable. Please try again in a moment.",
      { status: 503 }
    );
  }
}
