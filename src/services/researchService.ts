import axios from 'axios';

const SEMANTIC_SCHOLAR_API = 'https://api.semanticscholar.org/graph/v1';

export interface ScholarlyArticle {
  paperId: string;
  title: string;
  authors: { name: string; authorId: string }[];
  year: number;
  abstract: string;
  url: string;
  citationCount: number;
  venue?: string;
}

export async function searchScholarlyArticles(
  query: string,
  limit: number = 10
): Promise<ScholarlyArticle[]> {
  try {
    const response = await axios.get(`${SEMANTIC_SCHOLAR_API}/paper/search`, {
      params: {
        query,
        limit,
        fields: 'paperId,title,authors,year,abstract,url,citationCount,venue',
      },
    });

    return response.data.data || [];
  } catch (error) {
    console.error('Semantic Scholar search failed:', error);
    throw new Error('Failed to search scholarly articles');
  }
}

export async function getPaperDetails(paperId: string): Promise<ScholarlyArticle | null> {
  try {
    const response = await axios.get(`${SEMANTIC_SCHOLAR_API}/paper/${paperId}`, {
      params: {
        fields: 'paperId,title,authors,year,abstract,url,citationCount,venue,references,citations',
      },
    });

    return response.data;
  } catch (error) {
    console.error('Failed to get paper details:', error);
    return null;
  }
}

export function formatCitation(
  article: ScholarlyArticle,
  style: 'APA' | 'MLA' | 'Chicago' = 'APA'
): string {
  const authors = article.authors.map((a) => a.name);
  const firstAuthor = authors[0] || 'Unknown';
  const year = article.year || 'n.d.';

  switch (style) {
    case 'APA':
      const apaAuthors =
        authors.length > 1
          ? `${firstAuthor.split(' ').pop()}, et al.`
          : firstAuthor.split(' ').pop();
      return `${apaAuthors} (${year}). ${article.title}. ${article.venue || 'Retrieved from'} ${article.url}`;

    case 'MLA':
      return `${firstAuthor}${authors.length > 1 ? ', et al.' : ''}. "${article.title}." ${article.venue || 'Web'}, ${year}.`;

    case 'Chicago':
      return `${firstAuthor}${authors.length > 1 ? ', et al.' : ''}. "${article.title}." ${article.venue || ''} (${year}). ${article.url}`;

    default:
      return `${firstAuthor} (${year}). ${article.title}`;
  }
}
