import OpenAI from 'openai';

// Simple in-memory vector store for MVP
// In production, use ChromaDB or similar
interface VectorDocument {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    source: string;
    type: 'document' | 'research';
    timestamp: number;
  };
}

class SimpleRAG {
  private documents: VectorDocument[] = [];
  private openaiClient: OpenAI | null = null;

  initialize(apiKey: string) {
    this.openaiClient = new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true,
    });
  }

  async addDocument(content: string, metadata: VectorDocument['metadata']): Promise<void> {
    if (!this.openaiClient) {
      throw new Error('RAG service not initialized');
    }

    // Chunk the content (simple splitting by paragraphs for MVP)
    const chunks = this.chunkText(content, 500);

    for (const chunk of chunks) {
      const embedding = await this.createEmbedding(chunk);
      this.documents.push({
        id: crypto.randomUUID(),
        content: chunk,
        embedding,
        metadata,
      });
    }
  }

  async query(query: string, topK: number = 3): Promise<string[]> {
    if (!this.openaiClient || this.documents.length === 0) {
      return [];
    }

    const queryEmbedding = await this.createEmbedding(query);

    // Calculate cosine similarity
    const similarities = this.documents.map((doc) => ({
      doc,
      similarity: this.cosineSimilarity(queryEmbedding, doc.embedding),
    }));

    // Sort by similarity and return top K
    similarities.sort((a, b) => b.similarity - a.similarity);

    return similarities
      .slice(0, topK)
      .map((s) => s.doc.content);
  }

  private async createEmbedding(text: string): Promise<number[]> {
    if (!this.openaiClient) {
      throw new Error('OpenAI client not initialized');
    }

    const response = await this.openaiClient.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });

    return response.data[0].embedding;
  }

  private chunkText(text: string, maxChunkSize: number): string[] {
    const paragraphs = text.split('\n\n').filter((p) => p.trim());
    const chunks: string[] = [];
    let currentChunk = '';

    for (const para of paragraphs) {
      if ((currentChunk + para).length > maxChunkSize && currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = para;
      } else {
        currentChunk += (currentChunk ? '\n\n' : '') + para;
      }
    }

    if (currentChunk) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }

  clear() {
    this.documents = [];
  }

  getDocumentCount(): number {
    return this.documents.length;
  }
}

// Export singleton instance
export const ragService = new SimpleRAG();
