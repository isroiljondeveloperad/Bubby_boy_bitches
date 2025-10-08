import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text || typeof text !== "string" || text.trim().length < 3) {
      return NextResponse.json({ error: "Matn kiritilmadi" }, { status: 400 })
    }

    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY topilmadi")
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
            content: `
Siz kontakt ma'lumotlarini aniqlovchi AI yordamchisiz (o‘zbek tilida). 
Matndan quyidagi tuzilgan ma’lumotlarni chiqar:
{
  "ism": "...",
  "raqami": "...",
  "qayerdaTanishilgan": "...",
  "qandayFoydasi": "...",
  "bizningSFoydamiz": "..."
}
Agar ma’lumot topilmasa, "Kiritilmagan" deb yozing.
Faqat JSON javob qaytaring, boshqa matn yo‘q.`,
          },
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error("[parse-contact] API error:", err)
      return NextResponse.json({ error: `OpenRouter xatosi: ${response.status}` }, { status: 401 })
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content
    if (!content) throw new Error("Bo‘sh javob olindi")

    const parsed = JSON.parse(content)
    console.log("[parse-contact] parsed:", parsed)

    return NextResponse.json(parsed)
  } catch (error: any) {
    console.error("Parse-contact xato:", error)
    return NextResponse.json(
      { error: error.message || "Kontaktni tahlil qilishda xatolik" },
      { status: 500 },
    )
  }
}
