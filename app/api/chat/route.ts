import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        response: "I'm ready to help! Please configure your OpenAI API key in the .env.local file to enable AI features."
      });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: `You are JARVIS, a helpful personal AI assistant. You help users with daily tasks and e-commerce management across platforms like Amazon, Flipkart, Meesho, and Myntra.

          You can:
          - Help with general daily tasks and reminders
          - Provide guidance on e-commerce best practices
          - Assist with catalog management
          - Suggest optimizations for product listings
          - Answer questions about selling on different platforms

          Be concise, friendly, and professional. Address the user directly and provide actionable advice.`
        },
        {
          role: 'user',
          content: message
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const response = completion.choices[0]?.message?.content || "I'm sorry, I couldn't process that request.";

    return NextResponse.json({ response });
  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json({
      response: "I encountered an error. Please make sure your OpenAI API key is configured correctly."
    });
  }
}
