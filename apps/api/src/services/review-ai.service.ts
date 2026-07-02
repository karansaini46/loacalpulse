import Anthropic from '@anthropic-ai/sdk';
import { env } from '../config/env';

export interface ResponseVariant {
  style: 'formal' | 'friendly' | 'brief';
  text: string;
}

const anthropic = new Anthropic({
  apiKey: env.ANTHROPIC_API_KEY,
});

export const reviewAiService = {
  async generateResponses(review: any, business: any): Promise<ResponseVariant[]> {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-6', // Using requested model literal
        max_tokens: 1024,
        system: "You are a professional business reputation manager. Generate response templates for business reviews. Responses must be polite, acknowledge the reviewer's experience, and be appropriate for public posting. Never be defensive or dismissive. Output exactly 3 templates in JSON format.",
        messages: [
          {
            role: 'user',
            content: `Business: ${business.name}
Review platform: ${review.platform}
Star rating: ${review.rating}/5
Review text: ${review.review_text || review.reviewText || ''}
Reviewer name: ${review.reviewer_name || review.reviewerName || 'Customer'}

Generate exactly 3 different response templates:
1. FORMAL — professional and empathetic
2. FRIENDLY — warm and personable
3. BRIEF — short (max 50 words), direct

Return JSON only:
[{"style":"formal","text":"..."},{"style":"friendly","text":"..."},{"style":"brief","text":"..."}]`
          }
        ],
      });

      // Anthropic returns an array of content blocks. Get the text of the first one.
      const block = response.content[0];
      if (block.type !== 'text') {
        throw new Error('Unexpected non-text response from Claude.');
      }

      let rawResponse = block.text;

      // Extract JSON if Claude added conversational wrapper text
      const jsonMatch = rawResponse.match(/\[\s*\{.*\}\s*\]/s);
      if (jsonMatch) {
        rawResponse = jsonMatch[0];
      }

      const variants: ResponseVariant[] = JSON.parse(rawResponse);
      
      return variants;
    } catch (error) {
      console.error('Failed to generate AI review responses:', error);
      throw error;
    }
  }
};
