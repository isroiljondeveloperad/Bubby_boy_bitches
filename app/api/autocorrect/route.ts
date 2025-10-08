import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 })
    }

    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY not found in environment")
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://tanishim.app",
        "X-Title": "Tanishim Contact Parser",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "Siz kontakt ma'lumotlarini (ism, telefon, email, manzil) matndan aniqlovchi yordamchisiz. Faqat JSON formatida javob qaytaring.",
          },
          {
            role: "user",
            content: text,
          },
        ],
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error("OpenRouter API error:", err)
      return NextResponse.json({ error: `OpenRouter error: ${response.status}` }, { status: response.status })
    }

    const data = await response.json()
    const parsed = data.choices?.[0]?.message?.content || "{}"

    return NextResponse.json(JSON.parse(parsed))
  } catch (error: any) {
    console.error("Parse Contact Error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to parse contact" },
      { status: 500 }
    )
  }
}
