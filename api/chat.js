// api/chat.js
// Vercel Node.js Serverless Function
// YouthRoad 전용 OpenAI 프록시

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const body = req.body || {};
    const messages = body.messages || [];

    // 1) OpenAI ChatCompletion 호출
    const openaiResponse = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages
        })
      }
    );

    const result = await openaiResponse.json();

    // 2) 에러 응답 처리
    if (!openaiResponse.ok || result?.error) {
      const message = result?.error?.message || "Unknown OpenAI error";

      return res.status(200).json({
        reply: `OpenAI Error: ${message}`,
        meta: {
          model: result?.model || "unknown",
          provider: "vercel-node",
          timestamp: Date.now(),
          error: result?.error || null
        }
      });
    }

    // 3) 정상 content 추출
    const replyText =
      result?.choices?.[0]?.message?.content || "빈 응답입니다.";

    // 4) YouthRoad 표준 JSON 포맷
    return res.status(200).json({
      reply: replyText,
      meta: {
        model: result?.model || "gpt-4o-mini",
        provider: "vercel-node",
        timestamp: Date.now()
      }
    });
  } catch (err) {
    return res.status(500).json({
      reply: "서버 오류가 발생했습니다.",
      meta: {
        model: "error",
        provider: "vercel-node",
        timestamp: Date.now(),
        error: err.toString()
      }
    });
  }
}
