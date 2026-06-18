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

  if (!question?.trim()) {
    return new Response("Question is required", { status: 400 });
  }

  // Save student message
  await prisma.chatMessage.create({
    data: {
      userId:   session.user.id,
      role:     "user",
      content:  question,
      subject:  subject || null,
    },
  }).catch(() => {});

  try {
    const stream  = await streamTutor(question, subject || "General", history || [], image || null, imageMime || "image/jpeg");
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
    console.error("Tutor stream error:", err.message);
    return new Response(
      "Neura is temporarily unavailable. Please try again in a moment.",
      { status: 503 }
    );
  }
}
