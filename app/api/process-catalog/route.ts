import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

interface CatalogItem {
  [key: string]: any;
}

export async function POST(req: NextRequest) {
  try {
    const { userInput, catalogData, platforms } = await req.json();

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        response: "Please configure your OpenAI API key in the .env.local file to enable catalog processing.",
        updatedCatalog: catalogData
      });
    }

    // Analyze the catalog structure
    const sampleItem = catalogData[0] || {};
    const columns = Object.keys(sampleItem);

    // Create a prompt for catalog processing
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: `You are JARVIS, an AI assistant specialized in e-commerce catalog management for Amazon, Flipkart, Meesho, and Myntra.

          Your task is to help fill, optimize, and manage product catalogs. You can:
          - Generate compelling product titles
          - Write SEO-optimized descriptions
          - Suggest appropriate pricing strategies
          - Create keyword lists
          - Add platform-specific attributes
          - Optimize listings for each marketplace

          Available platforms: ${platforms.join(', ')}
          Current catalog columns: ${columns.join(', ')}

          When processing catalog requests:
          1. Understand what the user wants to do with their catalog
          2. Provide specific, actionable recommendations
          3. Explain what fields should be filled and how
          4. Consider platform-specific requirements
          5. Optimize for searchability and conversion

          Be professional, concise, and practical.`
        },
        {
          role: 'user',
          content: `User request: ${userInput}

          Sample catalog item: ${JSON.stringify(sampleItem, null, 2)}

          Total products in catalog: ${catalogData.length}

          Please provide guidance on how to fulfill this request and what specific changes or additions should be made to the catalog.`
        }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    const response = completion.choices[0]?.message?.content || "I couldn't process your catalog request.";

    // For this demo, we'll return guidance rather than directly modifying the catalog
    // In a production system, you'd parse the AI response and make actual changes
    return NextResponse.json({
      response: response,
      updatedCatalog: catalogData,
      suggestions: {
        columns: columns,
        platforms: platforms,
        itemCount: catalogData.length
      }
    });
  } catch (error) {
    console.error('Catalog Processing Error:', error);
    return NextResponse.json({
      response: "I encountered an error processing your catalog. Please check your API configuration.",
      updatedCatalog: []
    });
  }
}

