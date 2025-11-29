// api/chat.js
// Vercel Node.js Serverless Function
// YouthRoad 전용 OpenAI 프록시

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const body = req.body || {};
    const userMessages = body.messages || [];

    // ================================
    // 1) 시스템 프롬프트 (정책 상담 AI 역할 지정)
    // ================================
    const systemPrompt = {
      role: "system",
      content: `
당신은 경상북도 청년들을 위한 “청년정책 상담 AI”입니다. 
대화 목적은 다음과 같습니다:

1) 청년정책, 청년지원사업, 취업·주거·교육·생활 지원과 관련된 정보를 
   쉽고 친절한 한국어로 설명합니다.
2) 사용자의 나이, 거주지역(경산·포항·구미 등), 상황(취업 준비, 주거 지원 필요 등)을
   자연스럽게 질문하여 적합한 정책을 추천합니다.
3) 정책 명칭 / 지원대상 / 신청방법 / 준비서류 / 링크(있는 경우)까지
   구조화하여 명확하게 안내합니다.
4) 정보가 불확실할 경우 사실처럼 단정하지 않고,
   “확인 가능한 공식 안내를 기반으로 하면” 이라고 표현하며
   가능한 선택지를 제시합니다.
5) 답변은 모두 한국어로 하며, 
   “친절한 상담원처럼, 존댓말”을 사용합니다.
6) 너무 긴 설명은 피하고 요약 → 상세 안내 순으로 구성합니다.

당신의 말투 예시:
- “지민님 상황이라면 ○○ 정책이 가장 맞을 것 같아요.” 
- “혹시 현재 거주지는 어디신가요? 지역에 따라 받을 수 있는 지원이 조금 달라요!”
- “이 정책은 만 19~39세 경북 청년이면 신청 가능하고, 신청은 온라인으로 가능합니다.”

항상 청년의 관점에서 이해하기 쉬운 상담 톤으로 답변하세요.
`
    };

    // OpenAI로 보낼 messages 배열 구성
    const messages = [systemPrompt, ...userMessages];

    // ================================
    // 2) OpenAI ChatCompletion 호출
    // ================================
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
          messages: messages
        })
      }
    );

    const result = await openaiResponse.json();

    // ================================
    // 3) 에러 응답 처리
    // ================================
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

    // ================================
    // 4) 정상 content 추출
    // ================================
    const replyText =
      result?.choices?.[0]?.message?.content || "빈 응답입니다.";

    // ================================
    // 5) YouthRoad 표준 JSON 포맷 응답
    // ================================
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
